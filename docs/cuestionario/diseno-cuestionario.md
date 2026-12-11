# Diseño del cuestionario "¿Por quién votar?" (borrador v1)

## 1. Modelo

Se propone el modelo de las *Voting Advice Applications* (Wahl-O-Mat en Alemania, StemWijzer en Países Bajos, Smartvote en Suiza):

1. El votante responde **20-25 afirmaciones** con una escala de 5 puntos: Muy de acuerdo, De acuerdo, Neutral, En desacuerdo, Muy en desacuerdo. También puede elegir "Omitir".
2. El votante puede marcar algunos temas como **"importantes para mí"**, que pesan el doble.
3. Primero elige su **departamento** (para diputados) y su **municipio** (para el concejo). La comparación solo incluye a los candidatos de su papeleta.
4. El resultado muestra el porcentaje de afinidad con cada **partido** y con cada **candidato**, y permite ver tema por tema en qué coinciden y en qué no, con la evidencia citada.

## 2. ¿De dónde salen las posturas de los candidatos?

Hay tres fuentes, que se muestran siempre etiquetadas:

| Prioridad | Fuente | Etiqueta en la web |
|---|---|---|
| 1 | El candidato responde el mismo cuestionario | "Respuesta del candidato" |
| 2 | Voto nominal en la Asamblea o declaración pública verificable | "Según su voto o sus declaraciones" + enlace |
| 3 | Plataforma del partido (si no hay datos individuales) | "Postura del partido" |

Si no hay ninguna de las tres, la pregunta **no cuenta** para ese candidato y se muestra "Sin información".

## 3. Fórmula de afinidad (propuesta)

Las respuestas se codifican de −2 a +2. Para cada afirmación *i* respondida por el votante (v) y con postura conocida del candidato (c):

```
acuerdo_i = 1 − |v_i − c_i| / 4          (va de 0 a 1)
peso_i    = 2 si el votante marcó el tema como importante; 1 en caso contrario
afinidad  = Σ(peso_i · acuerdo_i) / Σ(peso_i) × 100
cobertura = afirmaciones con postura conocida / afirmaciones respondidas
```

La **cobertura** se muestra junto a la afinidad, para que un 90 % calculado con solo 3 respuestas no parezca igual de sólido que uno calculado con 20.

## 4. Banco de afirmaciones (borrador)

Cada afirmación se redacta en forma neutral y cubre un tema (T01…). Para evitar sesgo, la mitad está formulada a favor de algo y la otra mitad en contra.

### Nacional (diputados)
| # | Afirmación | Tema |
|---|---|---|
| 1 | El régimen de excepción debe mantenerse mientras exista riesgo de que regresen las pandillas. | T01 |
| 2 | Las garantías constitucionales suspendidas por el régimen de excepción deben restablecerse de forma gradual. | T01 |
| 3 | Un presidente debería poder reelegirse sin límite si el pueblo lo vota. | T02 |
| 4 | La minería metálica debería volver a prohibirse en El Salvador. | T03/T16 |
| 5 | Las ONG que reciben fondos del exterior deben pagar un impuesto especial y registrarse ante el Gobierno. | T04 |
| 6 | Hace falta una ley específica para proteger a periodistas. | T05 |
| 7 | El Estado debería dejar de comprar bitcoin. | T06 |
| 8 | La canasta básica debería estar exenta de IVA, aunque el Estado recaude menos. | T07 |
| 9 | Las alcaldías deben recibir un porcentaje fijo del presupuesto nacional, como el antiguo FODES. | T08 |
| 10 | El aborto debería permitirse al menos cuando la vida de la mujer está en riesgo. | T10 |
| 11 | Las parejas del mismo sexo deberían tener derechos legales, como heredar o acceder a la seguridad social de su pareja. | T11 |
| 12 | La Asamblea debería elegir a magistrados y fiscal con mayorías calificadas que obliguen a negociar con la oposición. | T12 |
| 13 | Reducir los diputados a 60 y los municipios a 44 fue una buena decisión. | T13 |
| 14 | El salario mínimo debería subir de forma importante, aunque algunas empresas contraten menos. | T14 |
| 15 | La tecnología (tabletas, IA) debe ser una prioridad en la educación pública. | T15 |
| 16 | Los despidos en el sector público se justifican si reducen el gasto del Estado. | T17 |
| 17 | La cadena perpetua es una pena adecuada para delitos graves. | T18 |
| 18 | Los salvadoreños en el exterior deben tener sus propios diputados. | T19 |
| 19 | Todos los contratos y gastos del Gobierno deberían publicarse y estar disponibles para consulta pública. | T20 |
| 20 | El país necesita más contrapesos entre los órganos del Estado, aunque eso haga más lentas las decisiones. | T12 |

### Municipal (alcaldías) — por desarrollar
Ideas: priorizar los distritos alejados de la cabecera; ordenar el comercio informal; endeudar a la alcaldía para hacer obras; mantener o reforzar el CAM; cobrar tasas para mejorar la recolección de basura.

## 5. Salvaguardas

- **Prueba de sesgo:** antes de publicar, simular perfiles de votante extremos y de centro y verificar que ningún partido salga favorecido de forma sistemática con respuestas neutrales.
- **Revisión externa:** que académicos de distinta orientación revisen la redacción de las afirmaciones.
- **Transparencia:** publicar la metodología, la fórmula y la codificación de cada candidato con sus fuentes.
- **Privacidad:** no guardar las respuestas asociadas a la identidad del usuario; como mucho, estadísticas agregadas y anónimas.
- **Marco legal:** revisar si el Código Electoral considera el cuestionario propaganda o encuesta. Las encuestas se prohíben desde el 12-feb-2027 [F04]; la herramienta **no debe publicar resultados agregados como si fueran intención de voto**.
- **Consulta a candidatos:** enviar el cuestionario a todos los partidos y candidatos con el mismo plazo y registrar quién respondió.
