/// <reference types="astro/client" />

// Secretos del Worker (wrangler secret put … / archivo .env local, nunca en el repositorio).
declare namespace Cloudflare {
  interface Env {
    TURNSTILE_SECRET_KEY: string;
    OPINION_TO: string;
    OPINION_FROM: string;
  }
}

interface ImportMetaEnv {
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
}
