// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

const SITE_URL = process.env.SITE_URL || 'https://votar.paulperez.dev';
const siteHost = new URL(SITE_URL).hostname;

// Sitio estático: todas las páginas se generan al compilar.
// Solo /api/opinion se ejecuta bajo demanda en el servidor Node (prerender = false).
export default defineConfig({
  site: SITE_URL,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // Sin sesiones: el sitio no guarda estado de quien lo visita.
  session: false,
  security: {
    checkOrigin: true,
    // Detrás del proxy (Traefik/Cloudflare) se confía en X-Forwarded-Host/Proto solo para este dominio.
    allowedDomains: [{ hostname: siteHost, protocol: 'https' }],
  },
  env: {
    schema: {
      // Secretos del servidor: se leen al ejecutar, nunca se incluyen en el build.
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      OPINION_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      OPINION_FROM: envField.string({ context: 'server', access: 'secret', optional: true }),
      CF_ACCOUNT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      CF_EMAIL_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Modo de prueba: no envía correo, lo escribe en la consola (solo para desarrollo local).
      OPINION_DRY_RUN: envField.boolean({ context: 'server', access: 'secret', default: false }),
    },
  },
  build: {
    // Sin estilos ni scripts en línea: permite una Content-Security-Policy estricta.
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
});
