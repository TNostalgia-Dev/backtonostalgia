# Design

## Context

- **Hoy un alias no puntúa.** `public.submit_answer` (migración `20261205100000_alias_respuestas.sql`) solo registra formas principales. Con un alias de una respuesta no dada devuelve `invalid`. Entonces el cliente pide `suggest_answer`, cuyo primer paso es el alias exacto, rellena el campo con la forma principal y muestra el chip. `AnswerInput` muestra "¡Dentro! <label>" con la etiqueta que devuelve `submit_answer`, así que no necesita saber si el texto era un alias.
- **Tests que fijan el comportamiento actual:**
  - `supabase/tests/answer_aliases_test.sql` (22 pruebas): "un alias no se acepta directamente", "el alias sugiere su forma principal", "un alias exacto de 2 letras también sugiere".
  - `e2e/day.spec.ts`: "un alias sugiere su forma principal, se acepta al enviarla y luego es repetida".
  - El fake de `src/test/fakeGameApi.ts` no conoce los alias.
- **Contenido.** Los días se generan en el repositorio privado `backtonostalgia-contenido` con `generador/AAAA-MM-DD.js`, que llama a `writeDay` de `generador/lib.js`. Las respuestas van en bloques por rareza, con el formato `"Etiqueta|alias|alias; …"`. `content:check` (`scripts/content/schema.ts`) valida y da avisos que no bloquean (`reviewWarnings`). `content_upsert_day` reescribe un día mientras nadie lo haya jugado.
- **Migraciones y ramas.** Supabase dev tiene aplicada `20261206122548_hechos_del_ano`, que solo existe, sin commitear, en `feat/hechos-historicos-con-foto`. `main` (`bf95a64`) acaba en `20261205100000`. Un `supabase db push` hecho desde una rama basada en `main` contra dev falla, porque el historial remoto tiene una versión que no está en local. No se sabe si prod tiene ya esa migración.
- **Plazo.** Migración y día 8 en prod antes de las 09:00 del 8 de diciembre de 2026. Los días 9 a 27, cada uno antes de que se juegue. El día 7 se juega con su contenido actual.

## Goals / Non-Goals

**Goals:**

- Que un alias puntúe al primer envío, sin cambiar el frontend ni el esquema.
- Que el singular y el plural de cada respuesta los genere el generador, no una persona.
- Que cada pregunta abierta de los días 8 a 27 lleve una lista de respuestas obvias, escrita a ciegas, que el generador compruebe automáticamente.
- Avisar en `content:check` de las preguntas de lugar sin palabras generales.

**Non-Goals:**

- Cambiar los umbrales de la búsqueda aproximada (sugerencias como "comida" → "Cómic"). Irá en otro cambio.
- Guardar las respuestas rechazadas.
- Tocar los días ya jugados (5, 6 y 7) o las preguntas `cerrada`.
- Plurales en el servidor (reglas de `-s`/`-es` en SQL).

## Decisions

### 1. `submit_answer` resuelve el alias a su respuesta

Nueva migración, `supabase/migrations/20261207HHMMSS_alias_a_la_primera.sql`, posterior a `20261206122548`. Redefine con `create or replace` las dos funciones; los permisos se repiten como en la anterior.

- **`submit_answer`:**
  - busca primero la forma principal, como hoy;
  - si no la encuentra, busca el alias (`answer_aliases.normalized`) y toma su `answer_id` y la `label` de la respuesta;
  - con cualquiera de las dos, sigue el camino de siempre: `insert … on conflict do nothing` en `submissions`, y después `accepted` con la etiqueta principal y `accepted_count`, o `duplicate` con la etiqueta principal si ya estaba.
  - El caso "alias de una respuesta ya dada" desaparece como rama aparte: cae en el `on conflict`.
- **`suggest_answer`:**
  - el paso 1 ("alias exacto → su forma principal") pasa a devolver `null` en cuanto el texto es un alias exacto, como ya hace con una forma principal exacta. Así nunca sugiere algo que el envío ya acepta;
  - la búsqueda aproximada sobre formas principales y alias no cambia.

Alternativas descartadas:

- **Que el cliente, con un `invalid`, pida la sugerencia y la envíe sola.** Son dos llamadas y cambiaría el frontend. Además, una sugerencia aproximada se enviaría sin que el jugador la confirmara.
- **Devolver el alias como etiqueta.** Rompería que cada respuesta se muestra y se revela por su forma principal (spec `answer-input`, secreto).

### 2. Formas de singular y plural en el generador

`generador/lib.js` añade, para cada forma (principal y alias) de las preguntas `categoria` y `propiedad`, su pareja de singular o plural, y la declara como alias de la misma respuesta.

- **Palabras que cambian:**
  - en "Sustantivo adjetivo…", todas las palabras hasta la primera preposición (`de`, `del`, `a`, `al`, `con`, `para`, `en`, `sin`, `por`): "Escalera mecánica" → "Escaleras mecánicas";
  - en "Sustantivo de …", solo la primera: "Puerta de embarque" → "Puertas de embarque".
- **Plural:**
  - si acaba en vocal, `+s`;
  - si acaba en `z`, `-z` → `ces`;
  - si acaba en cualquier otra consonante, `+es`;
  - si acaba en `s` o `x`, no se genera plural.
  - La normalización ignora las tildes, así que "Aviónes" y "Aviones" son la misma forma y no hace falta quitarlas.
- **Singular** (forma que acaba en `s`):
  - `-ces` → `z`;
  - `-es` tras consonante → sin `es`;
  - si no, sin la `s`.
- **Choques:** se descarta la forma generada si, tras normalizar, coincide con cualquier forma de la pregunta, o si forma una pareja singular/plural con una forma de otra respuesta. Esto replica `isSingularPluralPair`, para que `content:check` no falle.
- **Excepciones:** el campo opcional `sinFormas: "A; B"` de la pregunta excluye respuestas concretas.
- **Por qué en el generador:** el JSON queda explícito y revisable, y el servidor no cambia. Una forma generada mal ("Paraguas" → nada, "Gafas" → "Gafa") no hace daño: los alias son secretos, solo sirven para coincidir exactamente, y las colisiones se descartan.

Alternativa descartada: **plurales en `bn_normalize` o en `submit_answer`.** Haría falta lógica de español en SQL que fallaría con "pez/peces", "gafas" o "lunes", y cambiaría la spec de normalización para todos los días, también los ya jugados.

### 3. Lista de respuestas obvias en cada pregunta

Cada pregunta `categoria` y `propiedad` de los días 8 a 27 lleva en su script un campo `obvias: "…; …"`:

- se escribe **antes de mirar las respuestas que ya tiene**;
- al menos 60 entradas en las de propiedad y 30 en las de categoría;
- desde varios puntos de vista: un niño, una persona mayor, alguien que acaba de estar allí;
- en singular y en plural, como las escribe la gente;
- con las palabras generales que encajan y las formas coloquiales.

`writeDay` comprueba, después de generar las formas de singular y plural, que cada entrada de `obvias` coincide (normalizada) con una forma principal o un alias de esa pregunta. Si falta alguna, **falla**, nombrando las que faltan. `obvias` no se escribe en el JSON: el esquema estricto lo rechazaría.

Al resolver los fallos:

- lo que falta se añade como respuesta nueva en "Lo de siempre" o "De ayer";
- o como alias, si es otra forma de una respuesta que ya existe. Por ejemplo, "Gente" como alias de "Personas", o "Tienda" como alias de "Tienda de campaña" en el camping;
- las respuestas obvias que hoy están en "Retro" o "Vintage" suben de rareza;
- la orientación de "Lo de siempre" pasa a 9–20 (spec `daily-content`).

El script de prueba usado para el diagnóstico pasa a `generador/sonda.js`. Con la misma lógica que el servidor, da cuántas formas puntúan a la primera, cuántas solo sugieren y cuántas fallan, y sirve para revisar.

Alternativa descartada: **revisar a ojo sin dejar la lista.** Fue lo que falló. La lista queda en el script, se puede ampliar y protege ante una regeneración futura.

### 4. Aviso de palabras generales en `content:check`

En `scripts/content/schema.ts`, `reviewWarnings` añade un aviso para los días `>= 2026-12-08` (nueva constante `OBVIOUS_FROM`), en las preguntas `propiedad` cuyo enunciado empieza por "Cosas que hay en". Cada palabra general cuenta como presente si alguna forma normalizada de la pregunta está en su grupo:

| Palabra general | Formas que cuentan |
|---|---|
| personas | persona, personas, gente |
| trabajadores | trabajador, trabajadores, empleado, empleados, personal |
| tienda | tienda, tiendas |
| comida | comida, comidas |
| bebida | bebida, bebidas |
| seguridad | seguridad |
| baño | baño, baños, aseo, aseos, servicios, lavabo, lavabos |
| luz | luz, luces |

Es un aviso y no un error, porque no todas encajan en todos los lugares: en un jardín no hay tiendas. Lleva tests en `scripts/content/schema.test.ts`.

### 5. Rama, migraciones y orden de despliegue

- **Rama:** `fix/alias-a-la-primera`, sobre `origin/chore/archivar-contenido-amplio-con-alias` (PR #28, todavía abierto: sin él, `openspec/specs/daily-content` no existe y el delta no se podría archivar), en un worktree aparte (`../backtonostalgia-alias`), para no tocar la rama de los hechos ni su trabajo sin commitear. La carpeta del cambio, que hoy está sin seguimiento en el árbol de `feat/hechos-historicos-con-foto`, se mueve a ese worktree.
- **Pruebas:** pgTAP y e2e en Supabase local (Docker), y los corre la CI del PR.
- **Dev:** como dev tiene `20261206122548`, la migración nueva se copia también, idéntica y con el mismo nombre, en el árbol de `feat/hechos-historicos-con-foto`, y `db push` se ejecuta desde allí. Cuando esa rama incorpore `main`, git verá el mismo fichero añadido en las dos ramas y no habrá conflicto.
- **Prod:** con el visto bueno del usuario, se enlaza con prod y se mira `migration list`:
  - si prod no tiene `20261206122548`, se hace `db push` desde el worktree nuevo;
  - si la tiene, desde el árbol de los hechos, como en dev;
  - después se vuelve a enlazar con dev.
- **Contenido:** `content:push --env dev --from 2026-12-08` y luego `--env prod --confirm-prod`, con visto bueno. El día 8 va antes de las 09:00 del 8 de diciembre de 2026.
- **Merge del PR:** el frontend no cambia, así que el despliegue de Vercel no condiciona el plazo. El PR se fusiona cuando la CI pasa.

## Risks / Trade-offs

- **[Más avisos de "formas casi iguales" al duplicar las formas]** → se revisan como hasta ahora. Las parejas singular/plural de una misma respuesta no avisan.
- **[Una forma generada mal coincide con algo que el jugador escribe con otra intención]** → los alias son de la propia respuesta y solo coinciden exactamente; el riesgo práctico es nulo, y `sinFormas` permite excluir casos.
- **[Las palabras generales dan puntos fáciles]** → van en "Lo de siempre" (1 punto). Es lo que se busca: no castigar lo obvio.
- **[No llegar a tiempo con los 20 días]** → el orden es por fecha. Antes de las 09:00 del día 8 solo son imprescindibles la migración y el día 8. Cada día siguiente se carga antes de jugarse.
- **[`db push` a prod con un historial distinto del previsto]** → `migration list` antes de empujar, y empujar desde el árbol cuyo historial coincide con el de prod. Nada de `migration repair`.
- **[Volver atrás]** → una migración nueva que restaure las funciones de `20261205100000`; el contenido de un día aún no jugado se recarga desde el commit anterior del repositorio de contenido.

## Migration Plan

1. Worktree y rama `fix/alias-a-la-primera` desde `origin/main`.
2. Migración y tests (pgTAP, e2e) en local.
3. `db push` a dev desde el árbol de los hechos; comprobación en el navegador.
4. Generador (formas de singular y plural, `obvias`), aviso en `content:check`, y días 8 a 27 a dev.
5. Con visto bueno: migración a prod y luego contenido a prod, antes de las 09:00 del 8 de diciembre de 2026.
6. PR, CI y merge.

Para volver atrás, ver Risks.
