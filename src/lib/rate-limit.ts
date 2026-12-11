/**
 * Límite de envíos en memoria (ventana fija por clave).
 * Solo vive en el proceso: no se escribe en disco ni en ninguna base de datos,
 * y cada clave desaparece al terminar su ventana. Las claves son hashes, no IP.
 */
type Bucket = { count: number; resetAt: number };

const MAX_KEYS = 10_000;
const buckets = new Map<string, Bucket>();

function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/** Devuelve true si la clave todavía puede hacer otra solicitud en la ventana actual. */
export function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) sweep(now);
    // Si aun así está lleno (ataque con muchas IP), se rechaza en lugar de crecer sin control.
    if (buckets.size >= MAX_KEYS) return false;
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

// Limpieza periódica para que la memoria no crezca con claves vencidas.
setInterval(() => sweep(Date.now()), 60_000).unref();
