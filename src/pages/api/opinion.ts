/**
 * POST /api/opinion/
 * Recibe una opinión, verifica el captcha (Turnstile) y la reenvía por correo.
 * No guarda nada: ni base de datos, ni IP, ni registros.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { OPINION_TOPICS } from '../../lib/site';

export const prerender = false;

const MAX_BODY_BYTES = 16_384;
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type Result = { ok: boolean; message: string };

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function respond(request: Request, status: number, result: Result): Response {
  const wantsJson = (request.headers.get('Accept') ?? '').includes('application/json');
  if (wantsJson) {
    return new Response(JSON.stringify(result), {
      status,
      headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  // Envío sin JavaScript: respuesta en texto plano (el captcha requiere JS de todos modos).
  return new Response(result.message, {
    status,
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

/** Quita caracteres de control (salvo saltos de línea) y normaliza espacios. */
function clean(value: FormDataEntryValue | null, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, max);
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function isTestSecret(secret: string): boolean {
  return /^[123]x0+AA$/.test(secret);
}

async function verifyTurnstile(token: string, request: Request): Promise<boolean> {
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET_KEY);
  body.append('response', token);
  body.append('idempotency_key', crypto.randomUUID());
  // No se envía la IP del visitante (campo opcional "remoteip").
  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body });
  if (!res.ok) return false;
  const outcome = (await res.json()) as { success: boolean; action?: string; hostname?: string };
  if (!outcome.success) return false;
  if (isTestSecret(env.TURNSTILE_SECRET_KEY)) return true;
  return outcome.action === 'opinion' && outcome.hostname === new URL(request.url).hostname;
}

export const POST: APIRoute = async ({ request }) => {
  // 1. Solo desde el propio sitio.
  const origin = request.headers.get('Origin');
  if (!origin || origin !== new URL(request.url).origin) {
    return respond(request, 403, { ok: false, message: 'Solicitud no permitida.' });
  }
  // Se exige Content-Length para que el límite de tamaño no se esquive con envíos fragmentados.
  const length = Number(request.headers.get('Content-Length') ?? 'NaN');
  if (!Number.isFinite(length) || length <= 0) {
    return respond(request, 411, { ok: false, message: 'Solicitud no permitida.' });
  }
  if (length > MAX_BODY_BYTES) {
    return respond(request, 413, { ok: false, message: 'El mensaje es demasiado largo.' });
  }
  if (!env.TURNSTILE_SECRET_KEY || !env.OPINION_TO || !env.OPINION_FROM) {
    return respond(request, 503, { ok: false, message: 'El formulario todavía no está configurado. Inténtalo más tarde.' });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return respond(request, 400, { ok: false, message: 'Formulario no válido.' });
  }

  // 2. Campo trampa: si viene lleno, es un bot. Se responde "ok" para no darle pistas.
  if (clean(form.get('sitio_web'), 200) !== '') {
    return respond(request, 200, { ok: true, message: 'Gracias. Tu mensaje llegó al equipo del sitio.' });
  }

  // 3-4. Validación en el servidor.
  const topic = OPINION_TOPICS.find((t) => t.value === form.get('tema'));
  const alias = clean(form.get('alias'), 40).replace(/\n/g, ' ');
  const mensaje = clean(form.get('mensaje'), 2000);
  const token = form.get('cf-turnstile-response');
  if (!topic) return respond(request, 400, { ok: false, message: 'Elige un tema válido.' });
  if (mensaje.length < 10) return respond(request, 400, { ok: false, message: 'Escribe al menos 10 caracteres.' });
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return respond(request, 400, { ok: false, message: 'Completa la verificación anti-bots.' });
  }

  // 5. Límite de envíos (después de validar, antes de lo costoso: captcha y correo). La clave es un hash: ni siquiera el contador ve la IP.
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const { success: allowed } = await env.OPINION_LIMITER.limit({ key: await sha256(`opinion:${ip}`) });
  if (!allowed) {
    return respond(request, 429, { ok: false, message: 'Enviaste varios mensajes seguidos. Espera un minuto e inténtalo de nuevo.' });
  }

  // 6. Captcha.
  if (!(await verifyTurnstile(token, request))) {
    return respond(request, 400, { ok: false, message: 'La verificación anti-bots falló. Recarga la página e inténtalo de nuevo.' });
  }

  // 7. Correo en texto plano (sin HTML: nada del visitante se interpreta).
  const fecha = new Intl.DateTimeFormat('es-SV', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/El_Salvador',
  }).format(new Date());
  const text = [
    'Nueva opinión desde ¿Por quién votar? 2027',
    '',
    `Tema: ${topic.label}`,
    `Alias: ${alias || '(sin alias)'}`,
    `Recibido: ${fecha} (hora de El Salvador)`,
    '',
    'Mensaje:',
    mensaje,
    '',
    '---',
    'Este correo no incluye IP ni datos de contacto de quien escribe. No responder: el remitente es automático.',
  ].join('\n');

  try {
    await env.EMAIL.send({
      from: { name: 'Por quién votar 2027', email: env.OPINION_FROM },
      to: env.OPINION_TO,
      subject: `[porquienvotar] ${topic.label}`,
      text,
    });
  } catch (err) {
    console.error('Fallo al enviar la opinión por correo:', err instanceof Error ? err.message : 'error desconocido');
    return respond(request, 502, { ok: false, message: 'No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.' });
  }

  return respond(request, 200, { ok: true, message: 'Gracias. Tu mensaje llegó al equipo del sitio.' });
};

export const ALL: APIRoute = () =>
  new Response('Método no permitido.', { status: 405, headers: { ...SECURITY_HEADERS, Allow: 'POST' } });
