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
- Se despliega en Cloudflare Workers (recursos estáticos). La única ruta dinámica es `POST /api/opinion/`, con estas protecciones:
  - Captcha [Turnstile](https://developers.cloudflare.com/turnstile/) verificado en el servidor (acción y dominio).
  - Comprobación de origen, límite de tamaño y campo trampa (_honeypot_).
  - Límite de envíos: 3 por minuto.
  - Validación estricta y correo solo en texto plano.
- La política de seguridad de contenido (CSP) está en [`public/_headers`](public/_headers). No hay scripts ni estilos en línea.

```
docs/            Investigación (fichas, listas por departamento, temas, fuentes)
src/lib/docs.ts  Lee y convierte los Markdown de docs/ en datos y HTML
src/pages/       Páginas del sitio y la ruta api/opinion.ts
public/          Archivos estáticos y cabeceras de seguridad
```

## Desarrollo local (Docker)

Solo hace falta Docker. Ningún runtime se instala en el equipo.

```sh
docker compose build
docker compose run --rm web npm install
docker compose up                         # servidor de desarrollo en http://localhost:4321
docker compose run --rm web npm run check # verificación de tipos
docker compose run --rm web npm run build # compilación en dist/
docker compose run --rm --service-ports web npm run preview  # Worker local en http://localhost:8787
```

### Variables de entorno

Para probar el formulario en local, crea un archivo `.env` en la raíz. Ese archivo nunca se sube al repositorio.

| Variable | Uso |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Clave secreta de Turnstile. En local sirve la [clave de prueba](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) `1x0000000000000000000000000000000AA`. |
| `OPINION_TO` | Dirección que recibe las opiniones. Tiene que estar verificada en Cloudflare Email Routing. |
| `OPINION_FROM` | Remitente, de un dominio habilitado en Cloudflare Email Sending. |
| `PUBLIC_TURNSTILE_SITE_KEY` | Opcional, solo al compilar: clave pública del widget. Sin ella se usa la clave de prueba. |

En local, `wrangler dev` simula el envío del correo: lo muestra en la consola y no lo manda.

En producción, las tres primeras variables se guardan como secretos del Worker:

```sh
docker compose run --rm web npx wrangler secret put TURNSTILE_SECRET_KEY
docker compose run --rm web npx wrangler secret put OPINION_TO
docker compose run --rm web npx wrangler secret put OPINION_FROM
```

## Correcciones y derecho de respuesta

Si una ficha tiene un error, o si eres candidato o candidata y quieres responder, usa el formulario de **Opiniones** del sitio o abre un _issue_ con la fuente que respalde la corrección.

## Licencia

- **Código:** [MIT](LICENSE).
- **Investigación en `docs/`:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Puedes reutilizarla citando el proyecto.
- Las fotos de candidaturas, cuando se publiquen, conservan la licencia o el crédito que se indica junto a cada una.
