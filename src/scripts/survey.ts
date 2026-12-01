import confetti from 'canvas-confetti';
import { faceSVG, starsHTML } from '../lib/faces';
import type { Question, Survey } from '../lib/surveys';

type Step =
  | { kind: 'intro' }
  | { kind: 'scale'; q: Question }
  | { kind: 'input'; q: Question }
  | { kind: 'follow'; parent: Question; qs: Question[] }
  | { kind: 'submit' }
  | { kind: 'done' };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function startSurvey(survey: Survey) {
  const root = document.getElementById('survey')!;
  const stage = root.querySelector<HTMLElement>('.stage')!;
  const bar = root.querySelector<HTMLElement>('.progress .bar')!;
  const barText = root.querySelector<HTMLElement>('.progress-text')!;
  const progressEl = root.querySelector<HTMLElement>('.progress')!;
  const size = survey.scale.length;

  let state = { name: '', course: '', answers: {} as Record<string, any> };
  let idx = 0;
  let current: HTMLElement | null = null;
  let autoTimer: number | undefined;
  let sending = false;

  const moodOf = (q: Question, v: number) => (q.negative ? size + 1 - v : v);

  function steps(): Step[] {
    const list: Step[] = [{ kind: 'intro' }];
    for (const q of survey.questions) {
      if (q.type === 'scale') {
        list.push({ kind: 'scale', q });
        const v = state.answers[q.id];
        if (q.followUps && q.followUps.when.includes(v)) list.push({ kind: 'follow', parent: q, qs: q.followUps.questions });
      } else list.push({ kind: 'input', q });
    }
    list.push({ kind: 'submit' });
    return list;
  }

  // ---------- Lectura en voz alta ----------
  let voice: SpeechSynthesisVoice | undefined;
  const pickVoice = () => {
    const vs = speechSynthesis?.getVoices?.() ?? [];
    const en = vs.filter((v) => v.lang.toLowerCase().startsWith('en'));
    voice = en.find((v) => v.lang === 'en-US' && /natural|online|google/i.test(v.name)) || en.find((v) => v.lang === 'en-US') || en.find((v) => v.lang === 'en-GB') || en[0];
  };
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text: string, btn?: HTMLElement) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang || 'en-US';
    if (voice) u.voice = voice;
    u.rate = 0.92;
    btn?.classList.add('on');
    u.onend = u.onerror = () => btn?.classList.remove('on');
    speechSynthesis.speak(u);
  }
  const en = (q: Question) => q.textEn ?? q.text;
  const enOpt = (o: (typeof survey.scale)[number]) => o.labelEn ?? o.label;
  const speakBtn = (text: string) =>
    survey.readAloud && 'speechSynthesis' in window
      ? `<button type="button" class="speak" data-say="${esc(text)}" aria-label="Listen to the question in English" title="Escuchar en inglés"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-right:4px" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>Listen</button>`
      : '';

  // ---------- Construcción de cada paso ----------
  function fieldHTML(q: Question, withLabel = true) {
    const v = state.answers[q.id];
    const label = !withLabel ? '' : `<label for="f_${q.id}"><span class="fnum">${q.number}</span>${esc(q.text)}</label>`;
    if (q.type === 'text')
      return `<div class="field">${label}<input id="f_${q.id}" data-q="${q.id}" type="text" maxlength="300" autocomplete="off" value="${esc(v ?? '')}" placeholder="Escribe aquí…"></div>`;
    if (q.type === 'textarea')
      return `<div class="field">${label}<textarea id="f_${q.id}" data-q="${q.id}" maxlength="2000" placeholder="Escribe aquí…">${esc(v ?? '')}</textarea></div>`;
    if (q.type === 'names3') {
      const vals: string[] = Array.isArray(v) ? v : [];
      return `<div class="field">${label}${[0, 1, 2]
        .map((i) => `<input ${i === 0 ? `id="f_${q.id}"` : ''} data-q="${q.id}" data-i="${i}" type="text" maxlength="150" autocomplete="off" value="${esc(vals[i] ?? '')}" placeholder="Nombre ${i + 1}${i ? ' (opcional)' : ''}">`)
        .join('')}</div>`;
    }
    if (q.type === 'multi') {
      const vals: number[] = Array.isArray(v) ? v : [];
      return `<div class="field">${label.replace(/ for="[^"]*"/, '')}<div class="checks">${q.options!
        .map((o) => `<label class="check"><input type="checkbox" data-q="${q.id}" value="${o.value}" ${vals.includes(o.value) ? 'checked' : ''}>${esc(o.label)}</label>`)
        .join('')}</div></div>`;
    }
    return '';
  }

  function render(step: Step): HTMLElement {
    const el = document.createElement('section');
    el.className = 'step';
    const nav = (nextLabel = 'Siguiente →', showBack = true) =>
      `<p class="error" role="alert"></p><div class="nav">${showBack ? '<button type="button" class="btn ghost" data-back>← Atrás</button>' : '<span></span>'}<button type="button" class="btn primary" data-next>${nextLabel}</button></div>`;

    const icons = survey.icons;
    if (step.kind === 'intro') {
      const courseInput =
        survey.slug === 'preescolar'
          ? `<div class="chips" role="radiogroup" aria-label="${survey.courseLabel}">${survey.courses
              .map((c) => `<button type="button" class="chip ${state.course === c ? 'selected' : ''}" role="radio" aria-checked="${state.course === c}" data-course="${esc(c)}">${esc(c)}</button>`)
              .join('')}</div>`
          : `<select id="f_course"><option value="">Selecciona tu ${survey.courseLabel.toLowerCase()}…</option>${survey.courses
              .map((c) => `<option ${state.course === c ? 'selected' : ''}>${esc(c)}</option>`)
              .join('')}</select>`;
      const deco = icons === 'faces' ? `<div class="mascot">${faceSVG(size, size, 'track float')}</div>` : icons === 'stars' ? `<div class="deco-stars">${starsHTML(4, 4)}</div>` : '';
      el.innerHTML = `<div class="intro">
          ${deco}
          <span class="level">${esc(survey.shortTitle)} · ${esc(survey.audience)}</span>
          <h1>Encuesta de Ambiente Escolar</h1>
          ${survey.intro.map((p) => `<p>${esc(p)}</p>`).join('')}
          ${speakBtn((survey.introEn ?? survey.intro).join(' '))}
        </div>
        <div class="intro-sep"></div>
        <div class="field"><label for="f_name">Nombre completo</label><input id="f_name" type="text" maxlength="190" autocomplete="off" value="${esc(state.name)}" placeholder="Nombre y apellidos"></div>
        <div class="field"><label ${survey.slug === 'preescolar' ? '' : 'for="f_course"'}>${survey.courseLabel}</label>${courseInput}</div>
        ${nav('Comenzar →', false)}`;
    }

    if (step.kind === 'scale') {
      const q = step.q;
      const v = state.answers[q.id];
      const optHTML = (o: (typeof survey.scale)[number]) => {
        const m = moodOf(q, o.value);
        const common = `type="button" role="radio" aria-checked="${v === o.value}" data-v="${o.value}" data-mood="${m}"`;
        if (icons === 'faces')
          return `<button ${common} class="opt opt-faces ${v === o.value ? 'selected' : ''}"><span class="face-wrap">${faceSVG(m, size, 'float')}</span><span class="label">${esc(o.label)}</span></button>`;
        if (icons === 'stars')
          return `<button ${common} class="opt opt-stars ${v === o.value ? 'selected' : ''}">${starsHTML(o.stars ?? o.value, 4)}<span class="label">${esc(o.label)}</span></button>`;
        return `<button ${common} class="opt opt-text ${v === o.value ? 'selected' : ''}"><span class="radio"></span><span class="label">${esc(o.label)}</span></button>`;
      };
      el.innerHTML = `<span class="qnum">Pregunta ${q.number} de ${survey.questions.length}</span>
        <p class="qtext">${esc(q.text)} ${speakBtn(en(q) + ' ' + survey.scale.map(enOpt).join(', ') + '.')}</p>
        <div class="options cols-${size} ${icons === 'none' ? 'text-scale' : ''} ${v ? 'has-choice' : ''}" style="--cols:${size}" role="radiogroup" aria-label="${esc(q.text)}">
          ${survey.scale.map(optHTML).join('')}
        </div>
        ${nav('Siguiente →')}`;
      el.querySelectorAll<HTMLElement>('.opt .face').forEach((f, i) => f.style.setProperty('--d', `${i * 0.25}s`));
    }

    if (step.kind === 'input') {
      el.innerHTML = `<span class="qnum">Pregunta ${step.q.number} de ${survey.questions.length}</span>
        <p class="qtext">${esc(step.q.text)} ${speakBtn(en(step.q))}</p>
        ${fieldHTML(step.q, false)}
        ${nav()}`;
    }

    if (step.kind === 'follow') {
      el.innerHTML = `<span class="qnum">Pregunta ${step.parent.number} · ampliación</span>
        <p class="qtext" style="font-size:1.15rem;color:var(--ink-2);font-weight:600">“${esc(step.parent.text)}” ${speakBtn(step.qs.map(en).join(' '))}</p>
        ${step.qs.map((q) => fieldHTML(q)).join('')}
        ${nav()}`;
    }

    if (step.kind === 'submit') {
      const scaleQs = survey.questions.filter((q) => q.type === 'scale');
      const summary =
        icons === 'faces'
          ? `<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:20px 0 0">${scaleQs
              .map((q) => `<div style="width:52px" title="${esc(q.number)}">${faceSVG(moodOf(q, state.answers[q.id]), size)}</div>`)
              .join('')}</div>`
          : `<ul class="review">${scaleQs
              .map((q) => {
                const o = survey.scale.find((x) => x.value === state.answers[q.id])!;
                const right = icons === 'stars' ? starsHTML(o.stars ?? o.value, 4) : esc(o.label);
                return `<li><span>${esc(q.number)}. ${esc(q.text.length > 70 ? q.text.slice(0, 68) + '…' : q.text)}</span><span>${right}</span></li>`;
              })
              .join('')}</ul>`;
      el.innerHTML = `<div class="${icons === 'faces' ? 'done' : ''}">
          <span class="qnum">Revisión final</span>
          <h2 style="font-size:1.7rem">${icons === 'faces' ? '¡Ya casi terminas!' : 'Revisa tus respuestas'}</h2>
          <p style="color:var(--ink-2);margin:8px 0 0">${icons === 'faces' ? 'Estas son las caritas que elegiste.' : 'Si quieres cambiar algo, usa el botón Atrás. Cuando estés listo, envía la encuesta.'}</p>
          ${summary}
        </div>
        ${nav('Enviar respuestas')}`;
    }

    if (step.kind === 'done') {
      const top = icons === 'faces' ? `<div class="big">${faceSVG(size, size)}</div>` : icons === 'stars' ? `<div class="big-stars">${starsHTML(4, 4)}</div>` : '';
      el.innerHTML = `<div class="done">
          ${top}
          <h2>¡Gracias, ${esc(state.name.trim().split(' ')[0])}!</h2>
          <div class="rule"></div>
          <p>Tus respuestas quedaron registradas. Tu opinión nos ayuda a construir un mejor ambiente escolar para todos.</p>
          <div class="nav">
            <button type="button" class="btn primary" data-restart>Nueva encuesta (otro estudiante)</button>
            <a class="btn ghost" href="/">Ir al inicio</a>
          </div>
        </div>`;
    }

    wire(el, step);
    return el;
  }

  // ---------- Eventos ----------
  function wire(el: HTMLElement, step: Step) {
    const err = el.querySelector<HTMLElement>('.error');
    const setErr = (m: string) => { if (err) { err.textContent = ''; void err.offsetWidth; err.textContent = m; } };

    el.querySelectorAll<HTMLElement>('[data-say]').forEach((b) => b.addEventListener('click', () => speak(b.dataset.say!, b)));
    el.querySelector('[data-back]')?.addEventListener('click', () => go(idx - 1, -1));
    el.querySelector('[data-restart]')?.addEventListener('click', () => {
      state = { name: '', course: '', answers: {} };
      go(0, -1);
    });

    // Guardar mientras escribe
    el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type=text][data-q], textarea[data-q]').forEach((inp) =>
      inp.addEventListener('input', () => {
        const id = inp.dataset.q!;
        if (inp.dataset.i !== undefined) {
          const arr: string[] = Array.isArray(state.answers[id]) ? [...state.answers[id]] : ['', '', ''];
          arr[Number(inp.dataset.i)] = inp.value;
          state.answers[id] = arr;
        } else state.answers[id] = inp.value;
      }),
    );
    el.querySelectorAll<HTMLInputElement>('input[type=checkbox][data-q]').forEach((cb) =>
      cb.addEventListener('change', () => {
        const id = cb.dataset.q!;
        state.answers[id] = [...el.querySelectorAll<HTMLInputElement>(`input[type=checkbox][data-q="${id}"]:checked`)].map((c) => Number(c.value));
      }),
    );
    el.querySelectorAll<HTMLInputElement>('input[type=text]').forEach((inp) =>
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.querySelector<HTMLElement>('[data-next]')?.click(); } }),
    );

    if (step.kind === 'intro') {
      const name = el.querySelector<HTMLInputElement>('#f_name')!;
      name.addEventListener('input', () => (state.name = name.value));
      el.querySelector<HTMLSelectElement>('#f_course')?.addEventListener('change', (e) => (state.course = (e.target as HTMLSelectElement).value));
      el.querySelectorAll<HTMLElement>('[data-course]').forEach((c) =>
        c.addEventListener('click', () => {
          state.course = c.dataset.course!;
          el.querySelectorAll('[data-course]').forEach((x) => { x.classList.toggle('selected', x === c); x.setAttribute('aria-checked', String(x === c)); });
        }),
      );
    }

    if (step.kind === 'scale') {
      const opts = el.querySelector<HTMLElement>('.options')!;
      el.querySelectorAll<HTMLButtonElement>('.opt').forEach((b) =>
        b.addEventListener('click', () => {
          const v = Number(b.dataset.v);
          state.answers[step.q.id] = v;
          opts.classList.add('has-choice');
          el.querySelectorAll('.opt').forEach((x) => { x.classList.toggle('selected', x === b); x.setAttribute('aria-checked', String(x === b)); });
          sparkle(b, Number(b.dataset.mood));
          setErr('');
          clearTimeout(autoTimer);
          autoTimer = window.setTimeout(() => { if (current === el) go(idx + 1, 1); }, survey.icons === 'none' ? 650 : 1000);
        }),
      );
    }

    el.querySelector('[data-next]')?.addEventListener('click', async () => {
      clearTimeout(autoTimer);
      const problem = check(step);
      if (problem) return setErr(problem);
      if (step.kind === 'submit') return submit(el, setErr);
      go(idx + 1, 1);
    });
  }

  function check(step: Step): string {
    const a = state.answers;
    const empty = (q: Question) => {
      const v = a[q.id];
      if (q.type === 'multi') return !Array.isArray(v) || !v.length;
      if (q.type === 'names3') return !Array.isArray(v) || !v.some((x) => String(x).trim());
      return !String(v ?? '').trim();
    };
    if (step.kind === 'intro') {
      if (state.name.trim().length < 3) return 'Escribe tu nombre completo 🙂';
      if (!state.course) return `Elige tu ${survey.courseLabel.toLowerCase()} 🙂`;
    }
    if (step.kind === 'scale' && !a[step.q.id]) return 'Toca una carita para responder 🙂';
    if (step.kind === 'input' && empty(step.q)) return step.q.type === 'names3' ? 'Escribe al menos un nombre 🙂' : 'Por favor escribe tu respuesta 🙂';
    if (step.kind === 'follow') {
      const q = step.qs.find(empty);
      if (q) return q.type === 'multi' ? 'Marca al menos una opción 🙂' : `Por favor responde la pregunta ${q.number} 🙂`;
    }
    return '';
  }

  async function submit(el: HTMLElement, setErr: (m: string) => void) {
    if (sending) return;
    sending = true;
    const btn = el.querySelector<HTMLButtonElement>('[data-next]')!;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    try {
      const res = await fetch('/api/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: survey.slug, name: state.name, course: state.course, answers: state.answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error((data.errors || ['No se pudo enviar']).join(' · '));
      showDone();
    } catch (e: any) {
      setErr(e.message || 'No se pudo enviar. Intenta otra vez.');
      btn.disabled = false;
      btn.textContent = 'Enviar respuestas ✓';
    } finally {
      sending = false;
    }
  }

  function showDone() {
    swap(render({ kind: 'done' }), 1);
    setProgress(1);
    if (survey.icons === 'none') return;
    const end = Date.now() + 1400;
    const css = getComputedStyle(document.body);
    const colors = [css.getPropertyValue('--brand').trim() || '#233E6C', css.getPropertyValue('--brand-red').trim() || '#CB211A', '#1461B9', '#C6D3EC'];
    (function frame() {
      confetti({ particleCount: 5, angle: 60, spread: 70, origin: { x: 0 }, colors });
      confetti({ particleCount: 5, angle: 120, spread: 70, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }

  function sparkle(target: HTMLElement, m: number) {
    if (survey.icons === 'none' || m <= Math.ceil(size / 2)) return;
    const r = target.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      s.style.left = `${r.left + r.width / 2 + scrollX - 4}px`;
      s.style.top = `${r.top + r.height / 3 + scrollY - 4}px`;
      const ang = (Math.PI * 2 * i) / 10;
      s.style.setProperty('--dx', `${Math.cos(ang) * 70}px`);
      s.style.setProperty('--dy', `${Math.sin(ang) * 70}px`);
      if (i % 2) s.style.background = getComputedStyle(document.body).getPropertyValue('--brand-red');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 750);
    }
  }

  function setProgress(p: number) {
    const pct = Math.round(p * 100);
    bar.style.width = `${pct}%`;
    barText.textContent = `${pct}%`;
    progressEl.setAttribute('aria-valuenow', String(pct));
  }

  function swap(next: HTMLElement, dir: number) {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (current) {
      const old = current;
      old.classList.remove('enter', 'back');
      old.classList.add('leave');
      if (dir < 0) old.classList.add('back');
      setTimeout(() => old.remove(), 300);
    }
    next.classList.add('enter');
    if (dir < 0) next.classList.add('back');
    stage.appendChild(next);
    current = next;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const focusable = next.querySelector<HTMLElement>('input, textarea, select');
    if (focusable && !matchMedia('(pointer: coarse)').matches) setTimeout(() => focusable.focus({ preventScroll: true }), 350);
  }

  function go(to: number, dir: number) {
    const list = steps();
    idx = Math.max(0, Math.min(list.length - 1, to));
    swap(render(list[idx]), dir);
    setProgress(idx / (list.length - 1));
  }

  // Teclas 1–4 para elegir carita
  document.addEventListener('keydown', (e) => {
    if (!current || (e.target as HTMLElement).matches('input, textarea, select')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= size) current.querySelectorAll<HTMLButtonElement>('.opt')[n - 1]?.click();
  });

  // pupilas que siguen el puntero
  window.addEventListener('pointermove', (e) => {
    document.querySelectorAll<SVGSVGElement>('svg.face.track').forEach((svg) => {
      const r = svg.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.42);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(4.5, d / 40);
      svg.querySelectorAll<SVGGElement>('.pupil').forEach((p) => (p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`));
    });
  });

  go(0, 1);
}
