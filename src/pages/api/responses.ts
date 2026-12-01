import type { APIRoute } from 'astro';
import { saveResponse, surveyIsOpen } from '../../lib/responses';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try { body = await request.json(); } catch { return json({ ok: false, errors: ['Datos inválidos'] }, 400); }
  const slug = String(body?.slug ?? '');
  try {
    if (!(await surveyIsOpen(slug))) return json({ ok: false, errors: ['Esta encuesta está cerrada en este momento.'] }, 403);
    const r = await saveResponse(slug, String(body?.name ?? ''), String(body?.course ?? ''), body?.answers ?? {});
    return json(r.ok ? { ok: true } : r, r.ok ? 200 : 422);
  } catch (e) {
    console.error('[encuesta] Error guardando respuesta:', e);
    return json({ ok: false, errors: ['No pudimos guardar tus respuestas. Avísale a tu profesor.'] }, 500);
  }
};
