# Design

## Context

Ver proposal.md (Why). Lo que condiciona el enfoque:

- `content/days/` tiene 30 días (del 2026-11-28 al 2026-12-27) con 3 preguntas cada uno y 26 respuestas por pregunta. Ninguna pregunta tiene hoy parejas singular/plural (comprobado con un barrido de los 90 ficheros/preguntas).
- `scripts/content/schema.ts` valida todos los ficheros con la misma regla (`MIN_ANSWERS = 25`). `content:check` y `content:push` fallan al primer problema y, si fallan, no cargan nada.
- `content_upsert_day` rechaza con `day_already_played` cualquier cambio en un día que ya tiene intentos, y `content:push` aborta la ejecución entera ante ese error. Los ficheros de los días jugados en dev o en prod tienen que seguir idénticos a lo cargado.
- `suggest_answer` sugiere la respuesta más cercana no dada por Levenshtein (≤1 hasta 5 letras, ≤2 a partir de ahí) o por prefijo (texto de 4 letras o más al que le faltan de 1 a 3). Con eso ya cubre "moneda" → "Monedas" y "camion" → "Camiones", pero no "pez" → "Peces" ni "lapiz" → "Lápices".
- El fixture de los E2E (`e2e/fixtures/day.json`) se carga directamente con la RPC sin pasar por el validador, así que este cambio no le afecta.

## Goals / Non-Goals

**Goals:**
- Que el validador haga cumplir el nuevo mínimo y la regla de una sola forma, sin romper los días congelados.
- Un proceso repetible para ampliar cada día y revisarlo, con criterios explícitos para asignar tiers.

**Non-Goals:**
- Cambios en las RPC, en la base de datos o en la interfaz.
- Contenido nuevo para días posteriores al 2026-12-27.
- Rebalancear la puntuación o las estadísticas.

## Decisions

### 1. Fecha de ampliación en el validador

`schema.ts` tendrá una constante `EXPANDED_FROM` (fecha `AAAA-MM-DD`). Los días con fecha igual o posterior a ella exigen 50 respuestas por pregunta; los anteriores siguen exigiendo 25. Se fija al implementar el cambio: será el primer día que no tenga intentos ni en dev ni en prod (consulta sobre `question_attempts` unido con `questions` por `challenge_date`).

- *Alternativa: borrar del repositorio los ficheros de los días jugados.* Se descarta porque se pierde el registro de lo publicado y `content:push --env local` dejaría de reproducir los días pasados.
- *Alternativa: un campo por día en el JSON.* Se descarta porque el esquema es estricto, habría que tocar los ficheros congelados y la regla quedaría repartida en 30 sitios.

La regla de una sola forma y los avisos se aplican a todos los días, no solo a los ampliados, porque los días actuales ya la cumplen.

### 2. Detección de parejas singular/plural (error)

La detección se hace en TypeScript, sobre `normalize(label)`. Dos entradas forman pareja si tienen el mismo número de palabras, todas iguales salvo al menos una que sea plural de la otra. Una palabra es plural de otra si es `s + "s"`, `s + "es"`, o `s` acaba en `z` y la palabra es `s` sin la z final más `"ces"`. Ejemplos: "Moneda"/"Monedas", "Gafa de sol"/"Gafas de sol", "Lápiz"/"Lápices". Se reporta como issue de la pregunta con las dos etiquetas, igual que los duplicados.

No se replica en SQL. `content_upsert_day` solo lo llama `content:push` (y el setup de los E2E), que ya valida antes. Duplicar la regla en SQL añadiría una segunda implementación que mantener alineada, como ya ocurre con `bn_normalize`.

### 3. Avisos (no bloquean)

`validateContent` devolverá, además de `issues`, una lista `warnings` con la misma forma (`file`, `path`, `message`). `content:check` los muestra después del resumen, y `content:push` también, pero los avisos no impiden cargar. Hay dos tipos:

- **Casi iguales:** dos respuestas cuya distancia de edición tras normalizar es 1 si la más corta tiene hasta 5 caracteres, o 1 o 2 si tiene más, salvo que ya sean pareja singular/plural (eso es un error). Es el mismo umbral que usa `suggest_answer`, así que el aviso señala justo los pares en que la sugerencia podría apuntar a la otra respuesta. Sirven para confirmar a mano que son cosas distintas ("Gato"/"Pato") y no una errata o una variante. Si son distintas, las dos se quedan.
  - *Alternativa descartada: distancia 1 o 2 para cualquier longitud.* Con las listas ampliadas producía 578 avisos, 422 de ellos entre palabras cortas claramente distintas (Vaca/Oca, Sol/Col), que la sugerencia nunca confundiría.
- **Plural en -ces:** respuestas cuya última palabra acaba en "ces". Si el jugador escribe el singular ("pez"), la sugerencia no le ayuda. El revisor decide qué forma se escribiría antes.

La distancia de edición se implementa en una función pequeña en `scripts/content/`, sin dependencias nuevas. Con unas 150 respuestas son unas 11 000 comparaciones por pregunta, una cantidad trivial.

### 4. Criterio de tiers (editorial, sin cuotas)

El reparto depende de cada pregunta. El tier de cada respuesta se asigna con este criterio, que también se usa en la revisión:

| Tier | Criterio |
|---|---|
| Lo de siempre | Lo que diría casi todo el mundo en los primeros segundos |
| De ayer | Muy conocida, pero no sale lo primero |
| Retro | Correcta y reconocible; la dice una minoría |
| Vintage | Correcta pero rebuscada; hace falta conocer bien el tema o tener memoria |
| Reliquia | La más rara de la lista que siga siendo indiscutible (exactamente una) |

Las respuestas que ya existen conservan su tier salvo que la revisión encuentre un error claro. La Reliquia se reconsidera en cada pregunta ampliada, porque con más respuestas puede aparecer otra más rara. Ya no aplica el "reparto orientativo" del diseño del MVP (~35/25/20/20 %).

### 5. Objetivo de tamaño por pregunta

- **Abiertas:** 100–150 respuestas. Son categorías con muchas respuestas posibles ("Cosas redondas", "Profesiones", "Cosas que hacen ruido").
- **Acotadas:** 50–80 respuestas. Son categorías con un universo pequeño o muy reconocible ("Consolas de videojuegos", "Colores", "Países de Europa", "Grupos y cantantes españoles de los 80").

Cada pregunta se clasifica como abierta o acotada al ampliarla. Se prefiere quedarse corto con respuestas indiscutibles que llegar al objetivo con respuestas dudosas.

### 6. Revisión en dos fases por día

1. **Automática:** `pnpm content:check` sin errores, y cada aviso revisado y resuelto, ya sea cambiando la respuesta o aceptándola.
2. **Manual, pregunta a pregunta:** cada respuesta se comprueba con esta lista:
   - responde de verdad a la pregunta, sin forzarla;
   - está en español de España y bien escrita: tildes, mayúsculas y nombres propios y marcas con su grafía oficial;
   - la forma singular o plural es la que tiene más sentido en la pregunta;
   - no es una variante de otra respuesta ya incluida, como "Móvil" y "Teléfono móvil". Los sinónimos que son palabras distintas sí se permiten, según el requisito "Sinónimos como respuestas independientes";
   - el tier cumple el criterio de la decisión 4;
   - la Reliquia es indiscutible y es la más rara;
   - no es ofensiva ni ambigua, y en las preguntas nostálgicas encaja con la época.

Se trabaja día a día en orden cronológico, porque los días más cercanos son los primeros que se juegan.

## Risks / Trade-offs

- **[Un día se juega antes de cargar su ampliación]** → `content:push` fallaría en ese día y abortaría la carga entera. Mitigación: justo antes de cargar se vuelve a consultar qué días tienen intentos. Los ficheros de esos días se dejan como en el último commit cargado y `EXPANDED_FROM` se mueve al día siguiente. Se carga primero en dev y después en prod.
- **[Respuestas incorrectas o dudosas en listas largas]** → Revisión manual de todas las preguntas, y se prefiere quedarse corto a meter relleno.
- **[Puntuaciones no comparables entre días antiguos y ampliados]** → Aceptado. La rareza sigue siendo editorial y las estadísticas no se recalculan.
- **[Plurales en -z/-ces que la sugerencia no cubre]** → El aviso obliga a decidir la forma a mano. Si el problema aparece a menudo en la práctica, se planteará en un cambio aparte (alias o una sugerencia más tolerante).
- **[Más filas en `answers`]** → Unas 30 000 filas en el peor caso (60 preguntas × ~150, más las congeladas), muy por debajo del plan gratuito de Supabase. `suggest_answer` recorre como mucho ~150 filas por consulta.

## Migration Plan

1. Validador nuevo, con `EXPANDED_FROM` fijado según los días jugados en dev y prod, y sus tests.
2. Ampliación y revisión de cada día no jugado, en orden cronológico, con un commit por día o por bloque de días.
3. Comprobación de los días jugados y después `pnpm content:push --env dev`, seguido de una partida de prueba en dev.
4. `pnpm content:push --env prod --confirm-prod`.

Rollback: volver a los ficheros de la versión anterior y repetir `content:push`. Solo funciona en los días que todavía no se han jugado; los jugados se quedan como estén, por la regla de rareza fija.
