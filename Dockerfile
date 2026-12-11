# syntax=docker/dockerfile:1

# --- Desarrollo local (docker compose) -------------------------------------
FROM node:24-bookworm-slim AS dev
WORKDIR /app

# --- Compilación -----------------------------------------------------------
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Clave pública del widget de Turnstile (se incrusta en el HTML). Sin ella se usa la de prueba.
ARG PUBLIC_TURNSTILE_SITE_KEY=""
ARG SITE_URL="https://votar.paulperez.dev"
ENV PUBLIC_TURNSTILE_SITE_KEY=$PUBLIC_TURNSTILE_SITE_KEY SITE_URL=$SITE_URL
RUN npm run build && npm prune --omit=dev

# --- Producción ------------------------------------------------------------
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json /app/server.mjs ./
USER node
EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
