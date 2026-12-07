import type { APIRoute } from 'astro';
import { query } from '../../../lib/db';
import { flatQuestions, getSurvey, labelFor } from '../../../lib/surveys';
import { whereFor } from '../../../lib/stats';

// CSV (separado por ";" y con BOM para que Excel en español lo abra con tildes correctas)
export const GET: APIRoute = async ({ url }) => {
  const survey = getSurvey(url.searchParams.get('slug') ?? '');
  if (!survey) return new Response('Encuesta no encontrada', { status: 404 });
  const W = whereFor(survey.slug, {
    course: url.searchParams.get('curso') || '',
    from: url.searchParams.get('desde') || '',
    to: url.searchParams.get('hasta') || '',
  });
  const responses = await query<any>(
    `SELECT r.*, u.name AS reviewer_name, u.email AS reviewer_email
       FROM responses r LEFT JOIN users u ON u.id = r.reviewed_by
      WHERE ${W.sql} ORDER BY r.created_at`,
    W.params,
  );
  const ids = responses.map((r) => r.id);
  const answers = ids.length
    ? await query<{ response_id: number; question_id: string; value_num: number | null; value_text: string | null }>(
        'SELECT response_id, question_id, value_num, value_text FROM answers WHERE response_id IN (?) ORDER BY id', [ids])
    : [];
  const qs = flatQuestions(survey);
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // evita inyección de fórmulas en Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = [
    'ID', 'Fecha', 'Nombre', survey.courseLabel, 'Alerta',
    'Seguimiento de Psicología', 'Revisado', 'Revisado por', 'Fecha de revisión',
    ...qs.map((q) => `${q.number}. ${q.text}`),
  ];
  const lines = [header.map(cell).join(';')];
  for (const r of responses) {
    const mine = answers.filter((a) => a.response_id === r.id);
    const vals = qs.map((q) => {
      const a = mine.filter((x) => x.question_id === q.id);
      if (!a.length) return '';
      if (q.type === 'scale' || q.type === 'multi') return a.map((x) => labelFor(survey, q, x.value_num!)).join(' | ');
      return a.map((x) => x.value_text).join(' | ');
    });
    lines.push([
      r.id, r.created_at, r.student_name, r.course, r.has_alert ? 'Sí' : 'No',
      r.notes ?? '', r.reviewed ? 'Sí' : 'No', r.reviewer_name || r.reviewer_email || '', r.reviewed_at ?? '',
      ...vals,
    ].map(cell).join(';'));
  }
  const date = new Date().toISOString().slice(0, 10);
  return new Response('﻿' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="encuesta-${survey.slug}-${date}.csv"`,
    },
  });
};
