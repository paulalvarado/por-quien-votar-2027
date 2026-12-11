/// <reference types="astro/client" />

// Los secretos del servidor se declaran en astro.config.mjs (env.schema) y se leen de
// variables de entorno al ejecutar (.env local o variables de Dokploy, nunca en el repositorio).

interface ImportMetaEnv {
  /** Clave pública del widget de Turnstile; se fija al compilar. */
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
}
