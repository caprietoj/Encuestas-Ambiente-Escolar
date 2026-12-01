import type { APIRoute } from 'astro';
import { one, query } from '../../../lib/db';

// Solo administrador (ver middleware)
export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const id = Number(f.get('id'));
  const r = await one<{ survey_slug: string }>('SELECT survey_slug FROM responses WHERE id = ?', [id]);
  if (!r) return redirect('/admin');
  await query('DELETE FROM responses WHERE id = ?', [id]);
  return redirect(`/admin/encuesta/${r.survey_slug}`);
};
