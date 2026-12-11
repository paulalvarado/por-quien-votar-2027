# Plan de investigación por etapas

## Alcance

- **Cargos:** 60 diputaciones a la Asamblea Legislativa (14 departamentos y la circunscripción del exterior) y 44 alcaldías (con sus concejos municipales).
- **Universo estimado:** unos 9 partidos con hasta 60 candidatos propietarios cada uno a diputado. Nuevas Ideas, ARENA y Vamos presentaron 60; el resto, menos. A eso se suman los candidatos a alcalde: NI en 44 municipios, ARENA en unos 33, PCN en unos 30, Vamos en 15 y otros partidos en menos. **En total, unas 350 a 450 personas candidatas** si se cuentan solo propietarios a diputado y cabezas de planilla municipal.
- **Fuera de alcance por ahora:** suplentes, síndicos y regidores. Se pueden agregar después si el sitio los necesita.

## Etapas

### Etapa 1 — Marco electoral ✅
Sistema de votación, calendario, reformas 2023-2025, circunscripciones, papeletas, estadísticas de inscripción.
→ [02-marco-electoral.md](02-marco-electoral.md), [03-circunscripciones-y-municipios.md](03-circunscripciones-y-municipios.md)

### Etapa 2 — Padrón de candidaturas 🟡
Lista nominal por partido, circunscripción y municipio, con nivel de confianza por dato.
→ [diputados/](diputados/), [alcaldias/](alcaldias/), [04-partidos.md](04-partidos.md)

**Pendiente:**
1. Obtener la **lista oficial del TSE** (resoluciones de inscripción por planilla; el TSE publicó resoluciones por grupos, ver [F62]) y conciliarla.
2. Completar: FMLN (59 de 60 diputados y 41 alcaldías sin nombre), PCN (la mayoría de departamentos), PDC, GANA, FS, FPS, Vamos (Ahuachapán, Cabañas, Morazán y exterior), ARENA (alcaldías fuera de San Salvador y La Libertad).
3. Identificar cuáles de las **15 planillas legislativas y 13 municipales denegadas** quedan fuera.

### Etapa 3 — Fichas individuales 🟡
Una ficha por candidato con la estructura de [fichas/00-plantilla.md](fichas/00-plantilla.md): datos básicos, trayectoria desde el inicio de su carrera política, ideas declaradas, posturas ante temas país, votaciones (si fue diputado), noticias relevantes y fuentes.

**Orden de prioridad sugerido:**
1. Cabezas de lista de cada partido en cada circunscripción (unas 100 personas).
2. Diputados en funciones que buscan reelección (unos 35 de NI y los de oposición).
3. Candidatos a alcalde en los 44 municipios: primero los alcaldes en funciones y los de cabeceras departamentales.
4. Resto de candidatos (fichas cortas: datos básicos y lo que se encuentre).

### Etapa 4 — Temas y posturas 🟡
Definir los 15-20 temas país, documentar las votaciones legislativas clave de 2024-2027 (voto nominal) y construir la matriz de posturas por partido y candidato.
→ [temas/](temas/)

### Etapa 5 — Cuestionario de afinidad 🟡
Metodología (tipo *Voting Advice Application*), banco de preguntas, codificación de posturas y fórmula de afinidad.
→ [cuestionario/](cuestionario/)

### Etapa 6 — Verificación y mantenimiento ⏳
- Conciliación con la lista oficial del TSE y con las sustituciones de candidatos (hay plazo hasta el 27-feb-2027).
- Envío del cuestionario a candidatos y partidos (autodeclaración) y **derecho de réplica**.
- Monitoreo de noticias hasta el día de la elección; cierre por veda (prohibición de encuestas desde el 12-feb-2027).
- Generación de datos estructurados (JSON/CSV) a partir de estos documentos para alimentar la web.

## Riesgos identificados

- **Información incompleta de partidos pequeños:** los medios cubren poco a PDC, GANA, FS y FPS; habrá que acudir a sus redes oficiales.
- **Cambios tardíos:** internas extraordinarias (ARENA, 10-nov-2026), planillas denegadas, recursos pendientes y sustituciones.
- **Conflicto interno en Vamos:** la candidatura de Claudia Ortiz está en disputa dentro del partido.
- **Neutralidad:** el sitio debe aplicar los mismos campos y criterios a todos los candidatos (ver [01-metodologia.md](01-metodologia.md)).
- **Normativa electoral:** revisar el Código Electoral (propaganda, veda y encuestas) antes de lanzar el cuestionario públicamente.
