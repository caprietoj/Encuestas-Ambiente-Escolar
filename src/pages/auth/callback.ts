import type { APIRoute } from 'astro';
import { authorizeEmail, createSession, exchangeCode } from '../../lib/auth';

export const GET: APIRoute = async ({ cookies, redirect, url }) => {
  const raw = cookies.get('ea_oauth')?.value;
  cookies.delete('ea_oauth', { path: '/' });
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!raw || !code || !state) return redirect('/login?error=estado');

  let saved: { state: string; verifier: string; next: string };
  try { saved = JSON.parse(raw); } catch { return redirect('/login?error=estado'); }
  if (saved.state !== state) return redirect('/login?error=estado');

  try {
    const profile = await exchangeCode(code, saved.verifier);
    if (!profile.email || !profile.email_verified) return redirect('/login?error=correo');
    const result = await authorizeEmail(profile);
    if ('error' in result) return redirect(`/login?error=${result.error}&email=${encodeURIComponent(profile.email)}`);
    await createSession(cookies, result.userId);
    return redirect(saved.next || '/admin');
  } catch (e) {
    console.error('[auth] Error en login con Google:', e);
    return redirect('/login?error=google');
  }
};
