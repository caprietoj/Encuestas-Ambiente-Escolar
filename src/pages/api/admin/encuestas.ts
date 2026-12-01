import type { APIRoute } from 'astro';
import { query } from '../../../lib/db';
import { getSurvey } from '../../../lib/surveys';

// Abrir / cerrar una encuesta (solo administrador, ver middleware)
export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const slug = String(f.get('slug') ?? '');
  if (!getSurvey(slug)) return redirect('/admin');
  const open = f.get('open') ? 1 : 0;
  await query('INSERT INTO survey_settings (slug, is_open) VALUES (?, ?) ON DUPLICATE KEY UPDATE is_open = VALUES(is_open)', [slug, open]);
  return redirect('/admin');
};
