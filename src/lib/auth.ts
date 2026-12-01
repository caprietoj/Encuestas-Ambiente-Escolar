import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { env, isHttps } from './env';
import { one, query } from './db';

export type Role = 'admin' | 'psicologia';
export type User = { id: number; email: string; name: string | null; picture: string | null; role: Role };

export const SESSION_COOKIE = 'ea_session';
const SESSION_DAYS = 7;

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

export const cookieOpts = (maxAgeSec: number) => ({
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: isHttps(),
  maxAge: maxAgeSec,
});

export async function createSession(cookies: AstroCookies, userId: number) {
  const token = randomToken();
  await query(
    'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))',
    [sha256(token), userId, SESSION_DAYS],
  );
  cookies.set(SESSION_COOKIE, token, cookieOpts(SESSION_DAYS * 86400));
}

export async function getSessionUser(cookies: AstroCookies): Promise<User | null> {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = await one<User>(
    `SELECT u.id, u.email, u.name, u.picture, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > NOW() AND u.active = 1`,
    [sha256(token)],
  );
  return user ?? null;
}

export async function destroySession(cookies: AstroCookies) {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (token) await query('DELETE FROM sessions WHERE id = ?', [sha256(token)]);
  cookies.delete(SESSION_COOKIE, { path: '/' });
  // limpieza ocasional de sesiones vencidas
  await query('DELETE FROM sessions WHERE expires_at < NOW()');
}

// ---------- Google OAuth 2.0 (OpenID Connect) ----------

export const googleConfigured = () => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
export const redirectUri = () => `${env.SITE_URL}/auth/callback`;

export function googleAuthUrl(state: string, codeChallenge: string) {
  const p = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  if (env.ALLOWED_DOMAIN) p.set('hd', env.ALLOWED_DOMAIN);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export const pkceChallenge = (verifier: string) => crypto.createHash('sha256').update(verifier).digest('base64url');

export async function exchangeCode(code: string, verifier: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error(`Google token error ${res.status}: ${await res.text()}`);
  const tok = (await res.json()) as { access_token: string };
  const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  });
  if (!info.ok) throw new Error(`Google userinfo error ${info.status}`);
  return (await info.json()) as { email: string; email_verified: boolean; name?: string; picture?: string; hd?: string };
}

/** Busca (o crea, si es un ADMIN_EMAILS) al usuario autorizado para este correo */
export async function authorizeEmail(profile: { email: string; name?: string; picture?: string; hd?: string }) {
  const email = profile.email.toLowerCase();
  const fromEnv = env.ADMIN_EMAILS.includes(email) || env.PSICOLOGIA_EMAILS.includes(email);
  if (env.ALLOWED_DOMAIN && !email.endsWith('@' + env.ALLOWED_DOMAIN) && !fromEnv) {
    return { error: 'dominio' as const };
  }
  if (env.ADMIN_EMAILS.includes(email)) {
    await query(
      `INSERT INTO users (email, name, picture, role) VALUES (?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE role='admin', active=1`,
      [email, profile.name ?? null, profile.picture ?? null],
    );
  } else if (env.PSICOLOGIA_EMAILS.includes(email)) {
    await query(
      `INSERT INTO users (email, name, picture, role) VALUES (?, ?, ?, 'psicologia')
       ON DUPLICATE KEY UPDATE role='psicologia', active=1`,
      [email, profile.name ?? null, profile.picture ?? null],
    );
  }
  const user = await one<{ id: number; active: number }>('SELECT id, active FROM users WHERE email = ?', [email]);
  if (!user || !user.active) return { error: 'no-autorizado' as const };
  await query('UPDATE users SET name = COALESCE(?, name), picture = COALESCE(?, picture), last_login = NOW() WHERE id = ?', [
    profile.name ?? null,
    profile.picture ?? null,
    user.id,
  ]);
  return { userId: user.id };
}
