# Proposal

## Why

Las listas de respuestas se quedan cortas: entre 50 y 150 por pregunta. Por eso el juego rechaza muchas respuestas correctas y la rareza pierde sentido. One in a Moon, el referente en español del mismo formato, acepta de mediana unas 500 respuestas en sus preguntas abiertas y el conjunto completo en las objetivas. Además, una de cada tres de nuestras preguntas habla del pasado ("de los 80", "de tu infancia", "pedías", "se hacían"), y eso deja fuera a quien no lo vivió. Rehacemos todo el contenido que aún no se ha jugado, desde el día 5 de diciembre de 2026 (que se juega a las 09:00 de ese día), con un formato que soporte listas grandes sin regalar puntos.

## What Changes

- **Alias de respuestas.** Cada respuesta puede tener varias formas de escribirse (sinónimos, plurales, nombres en otras lenguas, abreviaturas) y puntúa una sola vez. Escribir un alias no acepta la respuesta directamente: el campo pasa a la forma principal con la sugerencia "¿Querías decir X?" y el jugador la envía con un Enter o con un toque. El alias de una respuesta que el jugador ya tiene muestra "Ya la tienes". Los alias nunca llegan al cliente.
- **BREAKING (reglas):** se retira el requisito "Sinónimos como respuestas independientes". Desde el 5 de diciembre, dos sinónimos son una sola respuesta con alias.
- **BREAKING (contenido):** la misma respuesta en singular y en plural ya no se rechaza sin más: el plural se declara como alias de la respuesta.
- **Tipos de pregunta y mínimos.** Cada pregunta del 5 de diciembre en adelante declara su tipo:
  - `categoria` ("Postres"): lleva todos los miembros que existen, sin mínimo.
  - `cerrada` ("Provincias de España"): lleva el 100 % del conjunto, sin mínimo.
  - `propiedad` ("Cosas que tienen cremallera" o "Cosas que hay en un gimnasio"): lleva al menos 300 respuestas.

  Los días anteriores conservan sus reglas.
- **Reglas editoriales del contenido:**
  - cada día sigue el patrón categoría, objetiva cerrada y propiedad o lugar;
  - ninguna pregunta habla del pasado;
  - las objetivas llevan el conjunto completo, con el enunciado acotado y una fuente;
  - la rareza se asigna por popularidad estimada;
  - ningún enunciado copia uno de One in a Moon.
- **Contenido nuevo del 5 al 27 de diciembre:** 69 preguntas nuevas (23 días × 3) que sustituyen todas las actuales, con sus listas, sus alias y su rareza. Los días ya jugados (hasta el 4 de diciembre) no cambian.
- **Despliegue escalonado:** cada día tiene que estar cargado en prod antes de las 09:00 de ese día. El día 5 va primero, con los alias ya activos.

## Capabilities

### New Capabilities

- `daily-content`: reglas editoriales del contenido diario. Cubre el patrón de tipos de cada día, la temática sin referencias al pasado, la completitud y las fuentes de las preguntas objetivas, el reparto de la rareza por popularidad estimada y la originalidad de los enunciados.

### Modified Capabilities

- `answer-input`:
  - se acepta una respuesta por cualquiera de sus alias, a través de la sugerencia;
  - el alias de una respuesta ya dada cuenta como repetida;
  - la sugerencia prioriza la coincidencia exacta con un alias, sin mínimo de letras;
  - el secreto de la lista se extiende a los alias;
  - el mínimo de respuestas depende del tipo de pregunta;
  - la regla de singular y plural pasa a exigir alias;
  - los avisos de revisión tienen en cuenta los alias;
  - el límite de 100 caracteres se aplica también a los alias;
  - se elimina "Sinónimos como respuestas independientes".

## Impact

- **Base de datos (Supabase):**
  - migración nueva con la tabla `answer_aliases` (secreta, con RLS y sin permisos para el cliente);
  - `submit_answer` devuelve `duplicate` para el alias de una respuesta ya dada;
  - `suggest_answer` busca primero un alias exacto y después aplica la búsqueda aproximada sobre las respuestas y sus alias;
  - `content_upsert_day` y `private.content_snapshot` cargan y comparan los alias;
  - nuevos tests pgTAP en `supabase/tests/`;
  - se regenera `src/api/database.types.ts`.
- **Scripts de contenido:**
  - `scripts/content/schema.ts` añade el campo `kind`, el campo `aliases` y las reglas del día de corte `2026-12-05`;
  - `similarity.ts` y los avisos tienen en cuenta los alias;
  - se actualizan los tests y el comentario del formato.
- **Frontend:** sin cambios previstos. El flujo de `AnswerInput` ya pide la sugerencia cuando `submit_answer` devuelve `invalid` y muestra "Ya la tienes" con `duplicate`.
- **Contenido** (repositorio privado `backtonostalgia-contenido`): se reescriben `days/2026-12-05.json` a `days/2026-12-27.json`.
- **Tests E2E:** el fixture `e2e/fixtures/day.json` añade un alias, para probar el flujo en Supabase local.
- **Operación:**
  - la migración se aplica en dev y en prod;
  - `content:push` en dev y en prod (prod con `--confirm-prod` y el visto bueno del usuario en cada paso);
  - plazo duro: las 09:00 de cada día, empezando por el 5 de diciembre.
- **Riesgo conocido:** con más respuestas aceptadas suben las puntuaciones y se llegará más a menudo al tope de 1850. Se vigila y queda fuera de este cambio.
