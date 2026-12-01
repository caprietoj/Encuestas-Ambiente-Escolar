import { pool, query } from './db';
import { getSurvey, type Question, type Survey } from './surveys';

export type AnswerInput = Record<string, unknown>;

const clean = (v: unknown, max = 2000) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Valida las respuestas contra la definición y devuelve las filas a guardar */
export function validate(survey: Survey, answers: AnswerInput) {
  const rows: { question_id: string; value_num: number | null; value_text: string | null }[] = [];
  const errors: string[] = [];
  let alert = false;

  const scaleValues = survey.scale.map((o) => o.value);

  const handle = (q: Question) => {
    const raw = answers[q.id];
    switch (q.type) {
      case 'scale': {
        const v = Number(raw);
        if (!scaleValues.includes(v)) { errors.push(`Falta responder la pregunta ${q.number}`); return; }
        rows.push({ question_id: q.id, value_num: v, value_text: null });
        if (q.alertOn?.includes(v)) alert = true;
        if (q.followUps && q.followUps.when.includes(v)) {
          alert = true;
          q.followUps.questions.forEach(handle);
        }
        return;
      }
      case 'text':
      case 'textarea': {
        const t = clean(raw, q.type === 'text' ? 300 : 2000);
        if (!t) { errors.push(`Falta responder la pregunta ${q.number}`); return; }
        rows.push({ question_id: q.id, value_num: null, value_text: t });
        return;
      }
      case 'names3': {
        const list = (Array.isArray(raw) ? raw : [raw]).map((x) => clean(x, 150)).filter(Boolean).slice(0, 3);
        if (!list.length) { errors.push(`Escribe al menos un nombre en la pregunta ${q.number}`); return; }
        list.forEach((t) => rows.push({ question_id: q.id, value_num: null, value_text: t }));
        return;
      }
      case 'multi': {
        const allowed = q.options!.map((o) => o.value);
        const list = [...new Set((Array.isArray(raw) ? raw : []).map(Number))].filter((n) => allowed.includes(n));
        if (!list.length) { errors.push(`Marca al menos una opción en la pregunta ${q.number}`); return; }
        list.forEach((n) => rows.push({ question_id: q.id, value_num: n, value_text: null }));
        return;
      }
    }
  };
  survey.questions.forEach(handle);
  return { rows, errors, alert };
}

export async function saveResponse(slug: string, name: string, course: string, answers: AnswerInput) {
  const survey = getSurvey(slug);
  if (!survey) return { ok: false, errors: ['Encuesta no encontrada'] };
  const studentName = clean(name, 190);
  const errors: string[] = [];
  if (studentName.length < 3) errors.push('Escribe tu nombre completo');
  if (!survey.courses.includes(course)) errors.push(`Elige tu ${survey.courseLabel.toLowerCase()}`);
  const v = validate(survey, answers || {});
  errors.push(...v.errors);
  if (errors.length) return { ok: false, errors };

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [res]: any = await conn.query(
      'INSERT INTO responses (survey_slug, student_name, course, has_alert) VALUES (?, ?, ?, ?)',
      [slug, studentName, course, v.alert ? 1 : 0],
    );
    const id = res.insertId as number;
    if (v.rows.length) {
      await conn.query(
        'INSERT INTO answers (response_id, question_id, value_num, value_text) VALUES ?',
        [v.rows.map((r) => [id, r.question_id, r.value_num, r.value_text])],
      );
    }
    await conn.commit();
    return { ok: true, id };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function surveyIsOpen(slug: string) {
  const rows = await query<{ is_open: number }>('SELECT is_open FROM survey_settings WHERE slug = ?', [slug]);
  return rows.length ? rows[0].is_open === 1 : true;
}
