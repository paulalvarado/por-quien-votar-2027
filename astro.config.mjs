// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Sitio estático: todas las páginas se generan al compilar.
// Solo /api/opinion se ejecuta bajo demanda en el Worker (prerender = false).
export default defineConfig({
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // Sin sesiones: el sitio no guarda estado de quien lo visita (evita el KV que el adaptador crea por defecto).
  session: false,
  security: { checkOrigin: true },
  build: {
    // Sin estilos ni scripts en línea: permite una Content-Security-Policy estricta.
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
});
