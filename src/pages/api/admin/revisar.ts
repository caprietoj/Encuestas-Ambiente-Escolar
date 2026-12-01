import type { APIRoute } from 'astro';
import { query } from '../../../lib/db';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const f = await request.formData();
  const id = Number(f.get('id'));
  const reviewed = f.get('reviewed') ? 1 : 0;
  const notes = String(f.get('notes') ?? '').slice(0, 5000);
  if (!id) return redirect('/admin');
  await query(
    `UPDATE responses SET notes = ?, reviewed = ?,
       reviewed_by = IF(?, ?, NULL), reviewed_at = IF(?, NOW(), NULL) WHERE id = ?`,
    [notes || null, reviewed, reviewed, locals.user!.id, reviewed, id],
  );
  return redirect(`/admin/respuesta/${id}?ok=1`);
};
