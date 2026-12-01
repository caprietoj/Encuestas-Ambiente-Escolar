import { query } from './db';
import { flatQuestions, getSurvey, isFavorable, mood, type Question, type Survey } from './surveys';

export type Filters = { course?: string; from?: string; to?: string };

const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function whereFor(slug: string, f: Filters, alias = 'r') {
  const w = [`${alias}.survey_slug = ?`];
  const p: any[] = [slug];
  if (f.course) { w.push(`${alias}.course = ?`); p.push(f.course); }
  if (isDate(f.from)) { w.push(`${alias}.created_at >= ?`); p.push(`${f.from} 00:00:00`); }
  if (isDate(f.to)) { w.push(`${alias}.created_at <= ?`); p.push(`${f.to} 23:59:59`); }
  return { sql: w.join(' AND '), params: p };
}

export type ScaleStat = {
  q: Question;
  n: number;
  counts: Record<number, number>;
  favorablePct: number;
  avgMood: number;
  byCourse: Record<string, { n: number; favorablePct: number }>;
};

export async function surveyStats(slug: string, f: Filters = {}) {
  const survey = getSurvey(slug)!;
  const W = whereFor(slug, f);

  const [totals] = await query<{ total: number; alerts: number; pending: number; first: string | null; last: string | null }>(
    `SELECT COUNT(*) total, COALESCE(SUM(has_alert),0) alerts, COALESCE(SUM(has_alert AND NOT reviewed),0) pending,
            MIN(created_at) first, MAX(created_at) last
       FROM responses r WHERE ${W.sql}`,
    W.params,
  );
  const byCourseRows = await query<{ course: string; n: number }>(
    `SELECT course, COUNT(*) n FROM responses r WHERE ${W.sql} GROUP BY course`, W.params);
  const perDay = await query<{ d: string; n: number }>(
    `SELECT DATE(created_at) d, COUNT(*) n FROM responses r WHERE ${W.sql} GROUP BY DATE(created_at) ORDER BY d`, W.params);

  const numRows = await query<{ question_id: string; value_num: number; course: string; n: number }>(
    `SELECT a.question_id, a.value_num, r.course, COUNT(*) n
       FROM answers a JOIN responses r ON r.id = a.response_id
      WHERE ${W.sql} AND a.value_num IS NOT NULL
      GROUP BY a.question_id, a.value_num, r.course`,
    W.params,
  );

  const scale: ScaleStat[] = survey.questions.filter((q) => q.type === 'scale').map((q) => {
    const rows = numRows.filter((r) => r.question_id === q.id);
    const counts: Record<number, number> = Object.fromEntries(survey.scale.map((o) => [o.value, 0]));
    const courseAgg: Record<string, { n: number; fav: number }> = {};
    let n = 0, fav = 0, moodSum = 0;
    for (const r of rows) {
      const c = Number(r.n);
      counts[r.value_num] = (counts[r.value_num] ?? 0) + c;
      n += c;
      moodSum += mood(survey, q, r.value_num) * c;
      const isFav = isFavorable(survey, q, r.value_num);
      if (isFav) fav += c;
      courseAgg[r.course] ??= { n: 0, fav: 0 };
      courseAgg[r.course].n += c;
      if (isFav) courseAgg[r.course].fav += c;
    }
    const byCourse = Object.fromEntries(Object.entries(courseAgg).map(([k, v]) => [k, { n: v.n, favorablePct: v.n ? (v.fav / v.n) * 100 : 0 }]));
    return { q, n, counts, favorablePct: n ? (fav / n) * 100 : 0, avgMood: n ? moodSum / n : 0, byCourse };
  });

  // Selección múltiple (ej. razones para cambiarse de colegio)
  const multi = flatQuestions(survey).filter((q) => q.type === 'multi').map((q) => {
    const rows = numRows.filter((r) => r.question_id === q.id);
    const counts = q.options!.map((o) => ({ label: o.label, n: rows.filter((r) => r.value_num === o.value).reduce((s, r) => s + Number(r.n), 0) }));
    return { q, counts };
  });

  // Textos
  const textRows = await query<{ response_id: number; question_id: string; value_text: string; student_name: string; course: string; created_at: string }>(
    `SELECT a.response_id, a.question_id, a.value_text, r.student_name, r.course, r.created_at
       FROM answers a JOIN responses r ON r.id = a.response_id
      WHERE ${W.sql} AND a.value_text IS NOT NULL
      ORDER BY r.created_at DESC`,
    W.params,
  );
  const texts = flatQuestions(survey)
    .filter((q) => ['text', 'textarea', 'names3'].includes(q.type))
    .map((q) => ({ q, items: textRows.filter((t) => t.question_id === q.id) }));

  // Ranking de nombres para "adultos de confianza"
  const trustQ = flatQuestions(survey).find((q) => /adultos de confianza/i.test(q.text));
  const ranking = trustQ ? nameRanking(textRows.filter((t) => t.question_id === trustQ.id).map((t) => t.value_text)) : [];

  // Índice favorable por curso (promedio de todas las preguntas de escala)
  const courses = survey.courses.map((c) => {
    const vals = scale.map((s) => s.byCourse[c]).filter(Boolean);
    const n = byCourseRows.find((r) => r.course === c)?.n ?? 0;
    return { course: c, responses: Number(n), favorablePct: vals.length ? vals.reduce((s, v) => s + v.favorablePct, 0) / vals.length : null };
  });

  const overallFav = scale.filter((s) => s.n).length ? scale.filter((s) => s.n).reduce((s, x) => s + x.favorablePct, 0) / scale.filter((s) => s.n).length : null;

  return {
    survey,
    totals: { total: Number(totals.total), alerts: Number(totals.alerts), pending: Number(totals.pending), first: totals.first, last: totals.last },
    overallFav,
    scale,
    multi,
    texts,
    ranking,
    trustQ,
    courses,
    perDay: perDay.map((r) => ({ d: r.d, n: Number(r.n) })),
  };
}

/** Agrupa nombres escritos a mano (sin tildes, minúsculas) y cuenta menciones */
export function nameRanking(list: string[]) {
  const norm = (s: string) => s.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^((el|la|los|las|profe|profesor|profesora|miss|mister|mr|ms|teacher|seño|señor|señora|senor|senora)\.?\s+)+/, '').replace(/[^a-z0-9ñ ]/g, '').replace(/\s+/g, ' ').trim();
  const map = new Map<string, { label: string; n: number }>();
  for (const raw of list) {
    for (const part of raw.split(/,|;|\sy\s|\n/)) {
      const k = norm(part);
      if (k.length < 2) continue;
      const e = map.get(k);
      if (e) e.n++;
      else map.set(k, { label: part.trim(), n: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.n - a.n).slice(0, 15);
}

export async function overview() {
  const rows = await query<{ survey_slug: string; total: number; alerts: number; pending: number; last: string | null }>(
    `SELECT survey_slug, COUNT(*) total, SUM(has_alert) alerts, SUM(has_alert AND NOT reviewed) pending, MAX(created_at) last
       FROM responses GROUP BY survey_slug`,
  );
  const settings = await query<{ slug: string; is_open: number }>('SELECT slug, is_open FROM survey_settings');
  return { rows, settings };
}

export type SurveyT = Survey;
