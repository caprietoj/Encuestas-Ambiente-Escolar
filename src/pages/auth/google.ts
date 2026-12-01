import type { APIRoute } from 'astro';
import { cookieOpts, googleAuthUrl, googleConfigured, pkceChallenge, randomToken } from '../../lib/auth';

export const GET: APIRoute = ({ cookies, redirect, url }) => {
  if (!googleConfigured()) return redirect('/login?error=config');
  const state = randomToken(16);
  const verifier = randomToken(48);
  const next = url.searchParams.get('next') || '/admin';
  cookies.set('ea_oauth', JSON.stringify({ state, verifier, next: next.startsWith('/admin') ? next : '/admin' }), cookieOpts(600));
  return redirect(googleAuthUrl(state, pkceChallenge(verifier)));
};
