# ¿Por quién votar? 2027

Sitio informativo y sin fines partidarios sobre las candidaturas a **diputaciones** y **concejos municipales** de las elecciones de El Salvador del 28 de febrero de 2027: fichas por candidato, listas por departamento, temas del país y un cuestionario de afinidad.

> **Estado:** en construcción. Las listas oficiales del TSE todavía no están completas; cada dato indica su fuente y su nivel de confianza. Ver [docs/pendientes-y-discrepancias.md](docs/pendientes-y-discrepancias.md).

## Principios

- **Sin recolección de datos.** No hay cookies, analítica, cuentas ni base de datos. Las fuentes tipográficas se sirven desde el propio sitio.
- **Opiniones sin rastro.** El formulario de opiniones envía el mensaje por correo y no guarda nada. No se registra la IP: para limitar envíos se usa un hash efímero y no se envía la IP a la verificación del captcha. El correo no incluye datos de contacto de quien escribe.
- **Fuentes a la vista.** Cada afirmación remite a [docs/fuentes.md](docs/fuentes.md). El método está en [docs/01-metodologia.md](docs/01-metodologia.md).
- **Código abierto** para que cualquiera pueda auditar lo anterior.

## Cómo está hecho

- [Astro](https://astro.build) genera todas las páginas como HTML estático a partir de los Markdown de [`docs/`](docs/), que son la única fuente de datos.
- Un servidor Node ([`server.mjs`](server.mjs)) sirve esas páginas y añade las cabeceras de seguridad. La política de seguridad de contenido (CSP) es estricta: no hay scripts ni estilos en línea.
- La única ruta dinámica es `POST /api/opinion/`, con estas protecciones:
  - Captcha [Turnstile](https://developers.cloudflare.com/turnstile/) verificado en el servidor (acción y dominio).
  - Comprobación de origen, límite de tamaño y campo trampa (_honeypot_).
  - Límite de envíos de 3 por minuto. Se cuenta en memoria con un hash de la IP.
  - Validación estricta y correo solo en texto plano, enviado con la API de [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/).
- Se despliega como contenedor Docker (por ejemplo, en Dokploy) detrás de un proxy HTTPS.

```
docs/              Investigación (fichas, listas por departamento, temas, fuentes)
src/lib/docs.ts    Lee y convierte los Markdown de docs/ en datos y HTML
src/pages/         Páginas del sitio y la ruta api/opinion.ts
server.mjs         Servidor de producción y cabeceras de seguridad
Dockerfile         Etapas dev (desarrollo), build y runtime (producción)
```

## Desarrollo local (Docker)

Solo hace falta Docker. Ningún runtime se instala en el equipo.

```sh
docker compose build web
docker compose run --rm web npm install
docker compose up web                      # desarrollo en http://localhost:4321
docker compose run --rm web npm run check  # verificación de tipos
docker compose --profile prod up --build prod  # imagen de producción en http://localhost:8080
```

### Variables de entorno

Para probar en local, crea un archivo `.env` en la raíz. Ese archivo nunca se sube al repositorio. En producción, las mismas variables se definen en el panel del servidor (Dokploy).

| Variable | Uso |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Clave secreta de Turnstile. En local sirve la [clave de prueba](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) `1x0000000000000000000000000000000AA`. |
| `OPINION_TO` | Dirección que recibe las opiniones. Tiene que estar verificada en la cuenta de Cloudflare. |
| `OPINION_FROM` | Remitente, de un dominio habilitado en Cloudflare Email Sending. |
| `CF_ACCOUNT_ID` | Cuenta de Cloudflare que envía el correo. |
| `CF_EMAIL_API_TOKEN` | Token de API con el permiso «Email Sending: Edit» y nada más. |
| `OPINION_DRY_RUN` | `true` para no enviar el correo y mostrarlo en la consola. Solo para desarrollo. |

Al compilar la imagen (argumentos de build):

| Argumento | Uso |
| --- | --- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Clave pública del widget. Sin ella se usa la clave de prueba. |
| `SITE_URL` | URL pública del sitio. Solo se confía en las cabeceras del proxy para ese dominio. |

## Correcciones y derecho de respuesta

Si una ficha tiene un error, o si eres candidato o candidata y quieres responder, usa el formulario de **Opiniones** del sitio o abre un _issue_ con la fuente que respalde la corrección.

## Licencia

- **Código:** [MIT](LICENSE).
- **Investigación en `docs/`:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Puedes reutilizarla citando el proyecto.
- Las fotos de candidaturas (`public/fotos/`) no están cubiertas por esas licencias. Son retratos oficiales de fuentes institucionales o fotos con licencia libre (Creative Commons o dominio público); cada una conserva su propia licencia y lleva junto a ella el autor, el enlace a la fuente y la licencia. Los recortes de fotos con licencia «CompartirIgual» (SA) se comparten con esa misma licencia. Criterios en [docs/01-metodologia.md](docs/01-metodologia.md#fotos).
