import type { APIRoute } from 'astro';
import { one, query } from '../../../lib/db';
import { env } from '../../../lib/env';

// Gestión de usuarios (solo administrador, ver middleware)
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const f = await request.formData();
  const action = String(f.get('action'));
  const me = locals.user!;
  const back = (q: string) => redirect(`/admin/usuarios?${q}`);
  const role = f.get('role') === 'admin' ? 'admin' : 'psicologia';

  if (action === 'add') {
    const email = String(f.get('email') ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return back('err=correo');
    if (env.ALLOWED_DOMAIN && !email.endsWith('@' + env.ALLOWED_DOMAIN)) return back('err=dominio');
    const name = String(f.get('name') ?? '').trim().slice(0, 190) || null;
    await query(
      `INSERT INTO users (email, name, role, active) VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE role = VALUES(role), active = 1, name = COALESCE(VALUES(name), name)`,
      [email, name, role],
    );
    return back('msg=agregado');
  }

  const id = Number(f.get('id'));
  const target = await one<{ id: number; email: string }>('SELECT id, email FROM users WHERE id = ?', [id]);
  if (!target) return back('');
  if (env.ADMIN_EMAILS.includes(target.email) || env.PSICOLOGIA_EMAILS.includes(target.email)) return back('err=env');
  if (target.id === me.id) return back('err=propio');

  if (action === 'update') {
    const active = f.get('active') === '1' ? 1 : 0;
    await query('UPDATE users SET role = ?, active = ? WHERE id = ?', [role, active, id]);
    if (!active) await query('DELETE FROM sessions WHERE user_id = ?', [id]);
    return back('msg=actualizado');
  }
  if (action === 'delete') {
    await query('DELETE FROM users WHERE id = ?', [id]);
    return back('msg=eliminado');
  }
  return back('');
};
