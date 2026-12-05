# Design

## Context

El porqué está en proposal.md. Este es el estado actual que condiciona el diseño:

- **Comparación de respuestas.** `public.answers` tiene una fila por respuesta, con `normalized` generada y `unique (question_id, normalized)`. `submit_answer` (última versión en `20261205090000_endurecer_seguridad.sql`) solo compara con esa columna. `submissions` tiene la clave primaria `(attempt_id, answer_id)`, así que una respuesta no puede contar dos veces en un intento.
- **Sugerencia.** `suggest_answer` devuelve como mucho una `label`. Usa Levenshtein ≤1 (3-5 caracteres) o ≤2 (6 o más) y el prefijo con 4 o más caracteres. Exige entre 3 y 50 caracteres, limita a 150 consultas por intento y excluye las respuestas ya dadas.
- **Cliente.** `src/game/AnswerInput.tsx`, en `send()`:
  - comprueba en local si la forma principal ya está entre las aceptadas;
  - si no, llama a `submit_answer`;
  - con `duplicate` muestra "Ya la tienes";
  - con `invalid` pide `suggest_answer` y, si hay sugerencia, rellena el campo con ella y muestra el chip.

  Ese es justo el flujo que se ha decidido para los alias.
- **Carga del contenido.** `content_upsert_day` reescribe un día entero si nadie lo ha jugado y devuelve `unchanged` si su contenido coincide con el que hay guardado (`private.content_snapshot`).
- **Validación del contenido.** `scripts/content/schema.ts` aplica un mínimo de 25 respuestas antes del 29 de noviembre de 2026 (`EXPANDED_FROM`) y de 50 desde entonces.
- **Hora del servidor.** `private.bn_now()` solo se puede fijar en los tests pgTAP. En dev y en prod, el día de juego cambia a las 09:00 de Madrid. Antes de las 09:00 del día 5, dev sirve todavía el reto del día 4, así que el contenido del día 5 no se puede jugar en el navegador contra dev.
- **Plazo.** El día 5 se juega a las 09:00 del 5 de diciembre de 2026 y tiene que estar en prod antes.

## Goals / Non-Goals

**Goals:**

- Alias que puntúan una vez, con el flujo de la sugerencia y sin tocar el frontend.
- Validar el tipo de pregunta, el orden de tipos del día, los alias y los mínimos por tipo desde el 5 de diciembre de 2026, sin cambiar la validación de los días anteriores.
- Rehacer los días 5 a 27 y cargar cada uno antes de las 09:00 de su día.

**Non-Goals:**

- Rareza dinámica según el % de jugadores. La rareza sigue siendo fija (spec `rarity-scoring`).
- Reequilibrar los puntos o el tope de 1850 (ver Risks).
- Cambiar la interfaz: ni mostrar los alias ni explicar por qué se sugiere una forma principal.
- Cambiar el contenido de los días ya jugados.

## Decisions

### 1. Tabla `answer_aliases` aparte

Se crea `public.answer_aliases` con estas columnas:

- `id`;
- `answer_id`, que referencia `answers` con `on delete cascade`;
- `question_id`, que referencia `questions` con `on delete cascade`;
- `label`;
- `normalized`, generada con `bn_normalize(label)`.

Además, `check (normalized <> '')` y `unique (question_id, normalized)`.

La unicidad entre un alias y las formas principales de su pregunta no se puede declarar entre dos tablas, así que la comprueban `content_upsert_day` (con `raise content_invalid`) y `content:check`.

Alternativas descartadas:

- **Una fila de `answers` por forma, con un identificador de grupo.** La clave de `submissions` dejaría de impedir que dos formas puntúen dos veces. Además habría que cambiar el revelado, las estadísticas de % por respuesta y la puntuación.
- **Una tabla `answer_forms` que sustituya a `answers.label`.** Tocaría todas las consultas que leen `answers.label` y `normalized` para el revelado y las estadísticas.

Con la tabla aparte, `answers` no cambia y todo lo que ya se apoya en `answer_id` sigue funcionando.

### 2. `submit_answer` solo acepta formas principales

Si el texto no coincide con ninguna forma principal, la función busca un alias cuya respuesta ya esté en `submissions` para ese intento:

- si lo encuentra, devuelve `{status: 'duplicate', label: <forma principal>}`;
- si no, devuelve `invalid`, como hasta ahora.

No registra nada ni suma puntos al recibir un alias. Así se cumple la decisión de producto: sugerencia y otro Enter, también para el alias de una respuesta ya dada.

### 3. Nuevo orden de búsqueda en `suggest_answer`

Las comprobaciones de dueño, hora y límite de 150 consultas no cambian. Después:

1. **Alias exacto.** Si `v_normalized` coincide con un alias de una respuesta que el jugador no ha dado, devuelve la forma principal de esa respuesta, sin el mínimo de 3 caracteres. Mantiene el máximo de 100, el de `submit_answer`.
2. **Forma principal exacta.** Si `v_normalized` coincide con una forma principal, devuelve `null`, como hoy.
3. **Mínimo y máximo de longitud.** Se aplican los límites actuales de 3 a 50 caracteres.
4. **Búsqueda aproximada sobre todas las formas.** Usa las formas principales y los alias de las respuestas que el jugador no ha dado, con los mismos umbrales que hoy, y devuelve la forma principal. Ordena por distancia y, si empatan, por la forma principal normalizada.

La respuesta sigue siendo una sola `label` y nunca incluye un alias.

### 4. El frontend no cambia

El flujo de `AnswerInput` ya hace lo que piden las specs:

- con `duplicate` muestra "Ya la tienes";
- con `invalid` pide la sugerencia, sustituye el texto del campo y muestra "¿Querías decir X?".

La comprobación local de repetidas solo mira las formas principales aceptadas. Para un alias, decide el servidor.

Se cubre con pgTAP en el servidor y con un e2e en Supabase local, con un alias en el fixture.

### 5. Formato del contenido

Cambios en `days/AAAA-MM-DD.json`:

- cada pregunta gana `kind: 'categoria' | 'cerrada' | 'propiedad'`;
- cada respuesta gana `aliases?: string[]`.

`schema.ts` añade la constante `REWORKED_FROM = '2026-12-05'` y un tercer esquema, que se aplica a los días iguales o posteriores. En ese esquema:

- `kind` es obligatorio y el día sigue el orden `categoria`, `cerrada`, `propiedad` (spec `daily-content`);
- `propiedad` exige al menos 300 respuestas; `categoria` y `cerrada` no tienen mínimo, salvo la Reliquia obligatoria;
- los alias siguen las reglas de las etiquetas: patrón de caracteres, sin espacios en los extremos, no vacíos y como mucho 100 caracteres;
- cada forma normalizada es única en la pregunta, contando las principales y los alias;
- no puede haber una pareja singular/plural entre formas de respuestas distintas. El mensaje sugiere declarar una como alias de la otra.

Los esquemas `legacy` (antes de `EXPANDED_FROM`) y `expanded` (hasta el 4 de diciembre) no cambian y siguen sin admitir `aliases` ni `kind`.

`push.ts` envía el día tal cual. `content_upsert_day` ignora `kind`, que solo se usa para validar y no se guarda.

### 6. `content_upsert_day` y `content_snapshot`

- La instantánea añade a cada respuesta `aliases`: un array de etiquetas ordenado por su forma normalizada, o `[]` si no tiene. La construye igual a partir de la base de datos y a partir del JSON recibido, así que los días ya cargados sin alias siguen devolviendo `unchanged`.
- Al insertar, primero van las respuestas y después los alias, enlazados por la forma normalizada de su respuesta.
- Antes de terminar, comprueba que ningún alias coincide con una forma principal de la pregunta y, si coincide, lanza `content_invalid`. La regla "un día ya jugado no se modifica" no cambia.

### 7. Seguridad

`answer_aliases` es tan secreta como `answers`:

- RLS activada y sin políticas;
- `revoke all ... from anon, authenticated`, aunque los privilegios por defecto ya lo hacen;
- solo la leen las RPC `security definer`.

Se amplían `rls_test.sql`, `api_surface_test.sql` y `schema_test.sql`. El revelado y las estadísticas no leen alias.

### 8. Avisos de revisión

- **Formas casi iguales:** se comparan las formas de respuestas distintas, no las de una misma respuesta. Son unas 1.500 formas por pregunta, alrededor de 1,1 millones de distancias de edición sobre textos cortos, y tardan segundos. Es aceptable para un script local.
- **Plural en -ces:** el aviso no salta si la respuesta tiene entre sus alias el singular ("Peces" con "Pez").

Los avisos se siguen imprimiendo uno a uno. Al generar el contenido se revisan y se resuelven, con un alias o descartando una respuesta, o se aceptan.

### 9. Proceso de generación del contenido

Para cada pregunta de la tabla aprobada:

1. **Fijar el enunciado, el tipo y la fuente.** En `cerrada` y `categoria`, el conjunto de referencia se consulta en una fuente pública cuando existe: INE, IUPAC, IAU, ONU, FCI, ISO 4217, FIFA o la Pokédex oficial. Así se comprueba el recuento antes de escribir la lista.
2. **Escribir la lista** con el nombre habitual en español como forma principal, y como alias las variantes: plurales, nombres oficiales en otras lenguas, abreviaturas y sinónimos.
3. **Asignar la rareza por popularidad estimada** (spec `daily-content`). En una cerrada pequeña se usan las mismas proporciones a escala: ~20 % "Lo de siempre", ~25 % "De ayer", ~25 % "Retro" y el resto "Vintage". Se elige una Reliquia con gracia.
4. **Ejecutar `pnpm content:check`** y resolver los errores y los avisos.

El día 5 queda así:

- **"Aves"** (`categoria`): las especies vivas y extintas recientes de la lista mundial de la IOC, con su nombre en castellano (o el de SEO/BirdLife), en total unas 11.000. Se suman los nombres genéricos que escribe la gente ("Águila", "Búho", "Gaviota") y las aves domésticas ("Gallina", "Pavo"). Las especies se cargan desde el fichero de la fuente, no se escriben de memoria. Si no se puede descargar una lista con nombres en castellano, se para y se avisa al usuario.
- **"Provincias de España"** (`cerrada`): las 50 provincias del INE, con alias para sus nombres oficiales y tradicionales.
- **"Cosas que tienen cremallera"** (`propiedad`): si no llega a 300 respuestas reales, se sustituye por "Cosas que tienen asas" y se avisa al usuario.

### 10. Verificación antes de las 09:00

Antes de las 09:00 no se puede jugar el día 5 contra dev (ver Context). Por eso:

- **Flujo de los alias, en el navegador:** e2e de Playwright contra Supabase local (Docker), con un fixture que tiene alias.
- **Lógica del servidor:** pgTAP.
- **Contenido real del día 5:** `content:check` y la carga en dev (`created` o `updated`).
- **Después de las 09:00:** comprobación en el navegador contra dev con el reto real del día 5. Es una comprobación de humo, y prod ya estará cargado.

## Risks / Trade-offs

- **[Plazo de las 09:00 del día 5]** → Se trabaja en este orden: migración y tests, scripts, contenido del día 5, dev y prod. Si a las 08:15 la migración no está aplicada en prod con los tests en verde, se para y el usuario decide entre seguir o dejar el día 5 como está hoy (ya cargado en prod) y empezar en el día 6. Cargar sin alias no sirve, porque el contenido nuevo depende de ellos.
- **[Puntuaciones más altas]** Con más respuestas aceptadas, y casi todas las nuevas en "Vintage", el tope de 1850 se alcanzará más a menudo → Fuera de este cambio. Se revisarán las puntuaciones reales de los primeros días.
- **[Calidad de listas generadas a gran escala]** Hay unas 25.000 respuestas en total: con rarezas mal asignadas, respuestas dudosas o huecos → Las preguntas objetivas siguen una fuente. Los avisos de `content:check` se revisan. Los días que aún no se han jugado se pueden corregir y volver a cargar.
- **[El jugador no sabe por qué un alias le sugiere otra palabra]** Por ejemplo, "frigo" sugiere "Nevera" → Es el comportamiento elegido. El chip "¿Querías decir Nevera?" lo explica bastante.
- **[Alias exacto de longitud 1 o 2]** Una letra suelta podría sugerir una respuesta → Al generar el contenido solo se usan alias de 1 o 2 caracteres cuando son abreviaturas reconocibles ("TV", símbolos químicos en "Elementos de la tabla periódica").
- **[Migración pendiente en prod]** Si `20261205090000_endurecer_seguridad` no estuviera aplicada en prod, `db push` la aplicaría a la vez → Antes de aplicar, se consulta `supabase migration list` contra prod y se informa al usuario.

## Migration Plan

1. Migración `2026120510xxxx_alias_respuestas.sql`, con:
   - la tabla, la RLS y los permisos de `answer_aliases`;
   - nuevas versiones de `submit_answer` y `suggest_answer`;
   - `content_snapshot` y `content_upsert_day` con alias.

   Se aplica en local (`db:reset` y `db:test`) y después en dev (`supabase db push`, con el proyecto enlazado a dev). Se regenera `database.types.ts`.
2. En prod, ejecutado por Claude con el visto bueno del usuario en cada paso:
   1. `supabase link --project-ref rpgbezszwcavivasyhui`;
   2. `supabase migration list`;
   3. `supabase db push`;
   4. `supabase link --project-ref smoujflatfseziqygvex`, para volver a dev.
3. `pnpm content:push --env dev`, y después `pnpm content:push --env prod --confirm-prod`, con el visto bueno del usuario. El día 5 va antes de las 09:00 del día 5. Los demás días, por tandas, cada uno antes de las 09:00 de su día.
4. **Rollback.** La migración solo añade cosas. Si `submit_answer` o `suggest_answer` fallan en prod, una migración de reversión vuelve a crear sus versiones de `20261205090000_endurecer_seguridad.sql` y el contenido cargado sigue funcionando, aunque sin alias. Los días aún no jugados se pueden volver a cargar en cualquier momento.

