# Proposal

## Why

Cada pregunta tiene hoy exactamente 26 respuestas válidas (90 preguntas en `content/days/`), y en preguntas abiertas como "Cosas redondas", "Profesiones" o "Cosas que hacen ruido" eso deja fuera muchas respuestas correctas: el jugador escribe algo que vale, el juego se lo rechaza y lo vive como una trampa. Juegos del mismo género, como One in a Moon, aceptan muchas más respuestas por pregunta. Queremos ampliar las listas manteniendo la rareza editorial y fija, y revisar a fondo todo lo que se añada.

## What Changes

- Ampliar las listas de respuestas de todos los días aún no jugados de `content/days/`:
  - preguntas abiertas: 100–150 respuestas;
  - preguntas acotadas (p. ej. "Consolas de videojuegos", "Colores", "Países de Europa"): 50–80.
- El tier de cada respuesta lo marca lo común que es dentro de su pregunta. No hay cuotas ni proporciones fijas por tier. Se mantiene exactamente una Reliquia por pregunta.
- Cada respuesta aparece en una sola forma, singular o plural: la que tenga más sentido en la pregunta. El validador rechaza las parejas singular/plural.
- El validador de contenido (`pnpm content:check`) pasa a:
  - exigir al menos 50 respuestas por pregunta a partir de una fecha de corte. Los días anteriores, ya jugados y congelados, conservan el mínimo de 25;
  - rechazar las parejas singular/plural dentro de una pregunta;
  - avisar, sin fallar, de las respuestas casi iguales y de los plurales en -z/-ces, para revisarlos a mano.
- Revisión doble de todo el contenido añadido: primero los checks automáticos y después una revisión manual de cada pregunta (que encaje con la pregunta, español de España, tier correcto, nada ofensivo).
- Fuera de alcance: alias o sinónimos, registro de respuestas rechazadas, rareza dinámica según el porcentaje de jugadores y validación con IA.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `answer-input`: se añaden requisitos sobre la lista de respuestas válidas. Habrá un tamaño mínimo de 50 respuestas por pregunta y cada respuesta tendrá una sola forma, singular o plural. La carga del contenido falla si no se cumplen.

## Impact

- **Contenido**: `content/days/*.json` de los días no jugados.
- **Validación**: `scripts/content/schema.ts` (mínimo con fecha de corte, parejas singular/plural, avisos), `scripts/content/check.ts` (mostrar los avisos) y `scripts/content/schema.test.ts`.
- **Carga**: `pnpm content:push` en dev y prod. `content_upsert_day` ya rechaza los días jugados (`day_already_played`), así que sus ficheros deben quedar intactos.
- **Juego**: no cambian el código ni las RPC. `submit_answer` y `suggest_answer` trabajan sobre la lista que haya, y la sugerencia por Levenshtein o prefijo cubre la mayoría de las formas singular/plural no listadas.
- **Puntuación**: con más respuestas raras, la puntuación media variará más entre días. Es coherente con la rareza editorial. Las estadísticas mezclarán días de 26 respuestas y días ampliados.
