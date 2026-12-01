import { defineMiddleware } from 'astro:middleware';
import { getSessionUser } from './lib/auth';

const ADMIN_ONLY = [/^\/admin\/usuarios/, /^\/api\/admin\/usuarios/, /^\/api\/admin\/encuestas/, /^\/api\/admin\/eliminar/];

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname;
  const isPanel = path.startsWith('/admin') || path.startsWith('/api/admin');
  if (!isPanel) return next();

  const user = await getSessionUser(ctx.cookies).catch(() => null);
  if (!user) {
    if (path.startsWith('/api/')) return new Response('No autorizado', { status: 401 });
    return ctx.redirect('/login?next=' + encodeURIComponent(path + ctx.url.search));
  }
  if (user.role !== 'admin' && ADMIN_ONLY.some((r) => r.test(path))) {
    if (path.startsWith('/api/')) return new Response('Prohibido', { status: 403 });
    return ctx.redirect('/admin');
  }
  ctx.locals.user = user;
  const res = await next();
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  return res;
});
