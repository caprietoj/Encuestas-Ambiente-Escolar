// Caritas en SVG (sin imágenes externas) para poder animarlas con CSS.
// mood: 1 = triste … size = muy feliz.  size: 3 o 4 niveles.

type Kind = 'grin' | 'smile' | 'flat' | 'frown';

const PALETTE: Record<number, { fill: string; shade: string; kind: Kind }[]> = {
  3: [
    { fill: '#E2403A', shade: '#B82E2A', kind: 'frown' },
    { fill: '#F4C430', shade: '#C99A12', kind: 'flat' },
    { fill: '#8DCB3B', shade: '#5E9A1E', kind: 'grin' },
  ],
  4: [
    { fill: '#E2403A', shade: '#B82E2A', kind: 'frown' },
    { fill: '#F5A524', shade: '#C77F0E', kind: 'flat' },
    { fill: '#B5D334', shade: '#7FA01A', kind: 'smile' },
    { fill: '#4CC26B', shade: '#2E8E4A', kind: 'grin' },
  ],
};

export function faceStyle(mood: number, size: number) {
  const p = PALETTE[size] ?? PALETTE[4];
  return p[Math.max(0, Math.min(p.length - 1, mood - 1))];
}

/** Colores para gráficos (paleta institucional, ordenada de favorable a desfavorable), indexados por ánimo */
export function chartColor(mood: number, size: number) {
  const c3 = ['#CB211A', '#9D9D9C', '#233E6C'];
  const c4 = ['#CB211A', '#EE9A93', '#8DAEDD', '#233E6C'];
  const arr = size === 3 ? c3 : c4;
  return arr[Math.max(0, Math.min(arr.length - 1, mood - 1))];
}

let uid = 0;

export function faceSVG(mood: number, size: number, extraClass = '') {
  const { fill, shade, kind } = faceStyle(mood, size);
  const id = `fg${++uid}${Math.random().toString(36).slice(2, 6)}`;
  const dark = '#1E2433';

  const mouths: Record<Kind, string> = {
    grin: `<g class="mouth"><path d="M28 58 Q50 88 72 58 Z" fill="${shade}"/><path d="M30 58.5 H70 Q68 64 64 65 H36 Q32 64 30 58.5Z" fill="#fff"/><path d="M38 74 Q50 82 62 74 Q50 70 38 74Z" fill="#F07C7C" opacity=".85"/></g>`,
    smile: `<g class="mouth"><path d="M33 62 Q50 77 67 62" stroke="${shade}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
    flat: `<g class="mouth"><path d="M35 68 H65" stroke="${shade}" stroke-width="5.5" stroke-linecap="round"/></g>`,
    frown: `<g class="mouth"><path d="M33 74 Q50 58 67 74" stroke="${shade}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
  };

  const brows =
    kind === 'frown'
      ? `<g class="brows"><path d="M22 27 L44 31" stroke="${shade}" stroke-width="5" stroke-linecap="round"/><path d="M78 27 L56 31" stroke="${shade}" stroke-width="5" stroke-linecap="round"/></g>`
      : '';
  const cheeks =
    kind === 'grin' || kind === 'smile'
      ? `<g class="cheeks" opacity=".35"><ellipse cx="22" cy="58" rx="7" ry="4.5" fill="#FF7A7A"/><ellipse cx="78" cy="58" rx="7" ry="4.5" fill="#FF7A7A"/></g>`
      : '';

  const eye = (cx: number) =>
    `<ellipse cx="${cx}" cy="42" rx="11" ry="11.5" fill="#fff"/><g class="pupil"><circle cx="${cx}" cy="43" r="6" fill="${dark}"/><circle cx="${cx + 2.2}" cy="40.6" r="2" fill="#fff"/></g>`;

  return `<svg class="face face--${kind} ${extraClass}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <g class="face-body">
    <circle cx="50" cy="50" r="46" fill="${fill}"/>
    <circle cx="50" cy="50" r="46" fill="url(#${id})"/>
    ${cheeks}
    <g class="eyes">${eye(34)}${eye(66)}</g>
    ${brows}
    ${mouths[kind]}
  </g>
</svg>`;
}

/** Estrella SVG (dorada si está llena) */
export function starSVG(on: boolean, i = 0) {
  return `<svg class="star ${on ? 'on' : ''}" style="--i:${i}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.85 5.95 6.55.8-4.83 4.5 1.24 6.5L12 17.2l-5.81 3.15 1.24-6.5-4.83-4.5 6.55-.8z" stroke-linejoin="round"/></svg>`;
}

export function starsHTML(n: number, max = 4) {
  let s = '';
  for (let i = 1; i <= max; i++) s += starSVG(i <= n, i);
  return `<span class="stars" aria-label="${n} de ${max} estrellas">${s}</span>`;
}
