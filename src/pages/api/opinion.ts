/**
 * POST /api/opinion/
 * Recibe una opinión, verifica el captcha (Turnstile) y la reenvía por correo.
 * No guarda nada: ni base de datos, ni IP, ni registros.
 */
import type { APIRoute } from 'astro';
import {
  TURNSTILE_SECRET_KEY,
  OPINION_TO,
  OPINION_FROM,
  CF_ACCOUNT_ID,
  CF_EMAIL_API_TOKEN,
  OPINION_DRY_RUN,
} from 'astro:env/server';
import { OPINION_TOPICS } from '../../lib/site';
import { allowRequest } from '../../lib/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 16_384;
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const RATE_LIMIT = { limit: 3, windowMs: 60_000 };
const FETCH_TIMEOUT_MS = 10_000;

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

/**
 * IP del visitante, solo para el límite de envíos (se convierte en hash y no se guarda).
 * Detrás de Cloudflare se usa CF-Connecting-IP; si no, el último salto de X-Forwarded-For,
 * que añade el proxy (Traefik) y el cliente no puede falsear.
 */
function visitorIp(request: Request, clientAddress: string | undefined): string {
  const cf = request.headers.get('CF-Connecting-IP');
  if (cf) return cf.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',').at(-1)!.trim();
  return clientAddress ?? 'desconocida';
}

async function verifyTurnstile(secret: string, token: string, request: Request): Promise<boolean> {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  body.append('idempotency_key', crypto.randomUUID());
  // No se envía la IP del visitante (campo opcional "remoteip").
  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) return false;
  const outcome = (await res.json()) as { success: boolean; action?: string; hostname?: string };
  if (!outcome.success) return false;
  if (isTestSecret(secret)) return true;
  return outcome.action === 'opinion' && outcome.hostname === new URL(request.url).hostname;
}

type Mail = { subject: string; text: string };

/** Envía el correo con la API REST de Cloudflare Email Sending. */
async function sendMail({ subject, text }: Mail): Promise<void> {
  if (OPINION_DRY_RUN) {
    console.info(`[opinion:dry-run] Para: ${OPINION_TO}\nAsunto: ${subject}\n\n${text}`);
    return;
  }
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/email/sending/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CF_EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: { address: OPINION_FROM, name: 'Por quién votar 2027' },
      to: OPINION_TO,
      subject,
      text,
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null)) as { errors?: { code: number; message: string }[] } | null;
    throw new Error(`Email Sending respondió ${res.status}: ${detail?.errors?.map((e) => `${e.code} ${e.message}`).join('; ') ?? 'sin detalle'}`);
  }
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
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
  const mailReady = OPINION_DRY_RUN || (CF_ACCOUNT_ID && CF_EMAIL_API_TOKEN);
  if (!TURNSTILE_SECRET_KEY || !OPINION_TO || !OPINION_FROM || !mailReady) {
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
  let ip: string | undefined;
  try {
    ip = clientAddress;
  } catch {
    ip = undefined;
  }
  const key = await sha256(`opinion:${visitorIp(request, ip)}`);
  if (!allowRequest(key, RATE_LIMIT.limit, RATE_LIMIT.windowMs)) {
    return respond(request, 429, { ok: false, message: 'Enviaste varios mensajes seguidos. Espera un minuto e inténtalo de nuevo.' });
  }

  // 6. Captcha.
  let human = false;
  try {
    human = await verifyTurnstile(TURNSTILE_SECRET_KEY, token, request);
  } catch (err) {
    console.error('Fallo al verificar Turnstile:', err instanceof Error ? err.message : 'error desconocido');
  }
  if (!human) {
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
    await sendMail({ subject: `[porquienvotar] ${topic.label}`, text });
  } catch (err) {
    console.error('Fallo al enviar la opinión por correo:', err instanceof Error ? err.message : 'error desconocido');
    return respond(request, 502, { ok: false, message: 'No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.' });
  }

  return respond(request, 200, { ok: true, message: 'Gracias. Tu mensaje llegó al equipo del sitio.' });
};

export const ALL: APIRoute = () =>
  new Response('Método no permitido.', { status: 405, headers: { ...SECURITY_HEADERS, Allow: 'POST' } });
