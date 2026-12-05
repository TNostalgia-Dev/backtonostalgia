# Tasks

## 1. Alias en la base de datos

- [x] 1.1 Crear con `pnpm exec supabase migration new alias_respuestas` una migración con fecha posterior a `20261205090000`. Debe crear `public.answer_aliases` (design, decisión 1): `answer_id` y `question_id` con `on delete cascade`, `normalized` generada con `bn_normalize(label)`, `check (normalized <> '')` y `unique (question_id, normalized)`, más un índice por `answer_id`. Activar la RLS sin políticas y hacer `revoke all ... from anon, authenticated` (decisión 7). Verificar que `pnpm db:reset` aplica todas las migraciones sin errores.
- [x] 1.2 En la misma migración, `create or replace` de `public.submit_answer`, partiendo de la versión de `20261205090000_endurecer_seguridad.sql`. Sin coincidencia con una forma principal, debe devolver `{status: 'duplicate', label: <forma principal>}` si el texto es alias de una respuesta ya dada en ese intento, y `invalid` en cualquier otro caso, sin registrar nada (decisión 2). Repetir los `revoke`/`grant`. Se verifica con 1.5.
- [x] 1.3 En la misma migración, `create or replace` de `public.suggest_answer` con el orden de la decisión 3:
  1. alias exacto de una respuesta no dada → su forma principal, con cualquier longitud hasta 100;
  2. forma principal exacta → `null`;
  3. límites de 3 a 50 caracteres;
  4. Levenshtein o prefijo sobre las formas principales y los alias de las respuestas no dadas → forma principal, ordenando por distancia y después por la forma principal normalizada.

  Repetir los `revoke`/`grant`. Se verifica con 1.5.
- [x] 1.4 En la misma migración, `create or replace` de `private.content_snapshot` y de `public.content_upsert_day` (decisión 6):
  - cada respuesta lleva `aliases`, ordenados por la forma normalizada, o `[]`, tanto si sale de la base de datos como del JSON;
  - los alias se insertan después de las respuestas;
  - si un alias coincide con una forma principal de su pregunta, se lanza `content_invalid`.

  Se verifica con 1.5.
- [x] 1.5 Ampliar los tests pgTAP y verificar que `pnpm db:test` pasa entero:
  - `submit_answer_test.sql`:
    - un alias no registra nada y devuelve `invalid`;
    - el alias de una respuesta ya dada devuelve `duplicate` con la forma principal;
    - la forma principal sigue aceptándose y puntúa una vez.
  - `suggest_answer_test.sql`:
    - un alias exacto de 2 letras ("tv") sugiere "Televisión";
    - el alias exacto gana a una respuesta a distancia 1 ("mino" → "Minino", no "Mina");
    - una errata en un alias sugiere la forma principal;
    - un alias de una respuesta ya dada no se sugiere;
    - la sugerencia nunca devuelve un alias.
  - `content_upsert_test.sql`:
    - carga con alias y devuelve `unchanged` al repetirla;
    - un cambio solo en los alias devuelve `updated`;
    - un alias igual a una forma principal falla con `content_invalid`;
    - un día jugado no se modifica.
  - `rls_test.sql`, `api_surface_test.sql` y `schema_test.sql`: `answer_aliases` existe, tiene la RLS activada y `anon` y `authenticated` no tienen ningún privilegio sobre ella.

## 2. Validación del contenido

- [x] 2.1 En `scripts/content/schema.ts`, añadir `REWORKED_FROM = '2026-12-05'` y un tercer esquema para los días iguales o posteriores (design, decisión 5):
  - `kind` (`categoria` | `cerrada` | `propiedad`) obligatorio, y orden de tipos `categoria`, `cerrada`, `propiedad` en el día;
  - mínimo de 300 respuestas en `propiedad` y sin mínimo en `categoria` y `cerrada`;
  - `aliases` opcional, con las reglas de las etiquetas y como mucho 100 caracteres;
  - formas normalizadas únicas en toda la pregunta (principales y alias), y el error indica las dos respuestas;
  - pareja singular/plural entre formas de respuestas distintas → error que sugiere declarar un alias.

  Los esquemas `legacy` y `expanded` no cambian. Actualizar el comentario de cabecera con el formato nuevo. Se verifica con 2.3.
- [x] 2.2 Adaptar `reviewWarnings` (decisión 8): "casi iguales" compara solo formas de respuestas distintas, incluidos los alias, y el aviso de -ces no salta si el singular es alias de esa respuesta. Se verifica con 2.3.
- [x] 2.3 Ampliar `scripts/content/schema.test.ts` con los escenarios de `answer-input` (alias, formas únicas, mínimos por tipo, pareja singular/plural, avisos y alias de 101 caracteres) y de `daily-content` (orden de tipos). Comprobar también que un día del 4 de diciembre con 50 respuestas y sin `kind` sigue siendo válido. Verificar que `pnpm test scripts/content` pasa.
- [x] 2.4 Documentar el formato nuevo (`kind`, `aliases`, mínimos por tipo) en la sección de contenido de `README.md`, y la regla de los alias en "Respuestas" de `PRODUCT.md`. Verificar que `pnpm format:check` pasa.

## 3. Flujo completo en Supabase local

- [x] 3.1 Añadir a `e2e/fixtures/day.json` una respuesta con alias, por ejemplo "Móvil" con el alias "Teléfono móvil", en la pregunta que ya usan los e2e. Añadir a `e2e/day.spec.ts` un caso:
  - enviar el alias → el campo contiene la forma principal y se ve "¿Querías decir …?", sin "No está en la lista";
  - pulsar Enter → la forma principal aparece en la lista;
  - enviar otra vez el alias → se ve "Ya la tienes".

  Verificar que `pnpm test:e2e` pasa con Supabase local (`pnpm db:start` y `pnpm db:reset`).
- [x] 3.2 Verificar que `pnpm test`, `pnpm lint`, `pnpm typecheck` y `pnpm build` pasan, sin cambios en `src/game/` (design, decisión 4).

## 4. Migración en dev

- [x] 4.1 Con el proyecto enlazado a dev (`smoujflatfseziqygvex`), ejecutar `pnpm exec supabase db push`. Después, `pnpm db:types`, y comprobar que `src/api/database.types.ts` incluye `answer_aliases` y que `pnpm typecheck` pasa.

## 5. Contenido del día 5

- [x] 5.1 Escribir en `../backtonostalgia-contenido/days/2026-12-05.json` "Aves" (`categoria`), siguiendo design, decisión 9:
  - especies de la lista de la IOC o de SEO/BirdLife con nombre en castellano, cargadas desde el fichero de la fuente;
  - nombres genéricos y aves domésticas;
  - alias para las variantes;
  - rareza por popularidad estimada y una Reliquia.

  Si no se consigue la fuente, parar y avisar al usuario. Verificar el recuento frente a la fuente.
- [x] 5.2 En el mismo fichero, "Provincias de España" (`cerrada`): las 50 del INE, con alias para los nombres oficiales y tradicionales (Gerona/Girona, Orense/Ourense, Vizcaya/Bizkaia, Guipúzcoa/Gipuzkoa, Álava/Araba, Baleares/Illes Balears, La Coruña/A Coruña, Lérida/Lleida), rareza y Reliquia. Verificar que hay exactamente 50 respuestas.
- [x] 5.3 En el mismo fichero, "Cosas que tienen cremallera" (`propiedad`): al menos 300 respuestas reales, con alias, rareza y Reliquia. Si no llega a 300 sin relleno, sustituirla por "Cosas que tienen asas" y avisar al usuario.
- [x] 5.4 Ejecutar `pnpm content:check` sin errores y revisar todos los avisos del día 5: resolverlos con un alias o una corrección, o dejarlos si las dos respuestas son distintas de verdad. Enseñar al usuario un resumen del día 5 (enunciados, recuentos por rareza, Reliquias y 10 alias de ejemplo) y esperar su visto bueno antes de cargarlo.
- [x] 5.5 Ejecutar `pnpm content:push --env dev` y comprobar que el día 5 sale como `updated` y los días ya jugados como `unchanged`.

## 6. Día 5 en prod, antes de las 09:00

- [x] 6.1 Con el visto bueno del usuario, enlazar con prod (`pnpm exec supabase link --project-ref rpgbezszwcavivasyhui`), ejecutar `pnpm exec supabase migration list` y enseñarle qué migraciones se van a aplicar. Con su visto bueno, ejecutar `pnpm exec supabase db push` y volver a enlazar con dev (`--project-ref smoujflatfseziqygvex`). Verificar con `migration list` que prod tiene aplicada la migración de alias. Si a las 08:15 no se ha llegado a este punto, parar y preguntar al usuario si se sigue o se deja el día 5 como está (design, Risks).
- [x] 6.2 Con el visto bueno del usuario, ejecutar `pnpm content:push --env prod --confirm-prod` y comprobar que el día 5 sale como `updated` antes de las 09:00 y que ningún día jugado cambia.

## 7. Comprobación en el navegador del día 5 (después de las 09:00)

- [x] 7.1 A partir de las 09:00 del 5 de diciembre, con `pnpm dev` (Supabase dev), seguir la skill `verificar-en-navegador` como jugador anónimo nuevo:
  - abrir http://localhost:5173/ y pulsar "Jugar" → el enunciado de la pregunta 1 es "Aves";
  - enviar "aguila" → se acepta;
  - pulsar "Terminar" y "Siguiente" → el enunciado de la pregunta 2 es "Provincias de España";
  - enviar un alias del fichero (por ejemplo, "Girona" si la forma principal es "Gerona") → el campo pasa a la forma principal y se ve "¿Querías decir …?";
  - pulsar Enter → la forma principal aparece en "Tus respuestas";
  - enviar otra vez el mismo alias → se ve "Ya la tienes";
  - enviar "xyz" → se ve "No está en la lista";
  - pulsar "Terminar" → el revelado muestra la forma principal, no el alias.

  Guardar una captura del revelado. El cambio de día a las 09:00 no se puede provocar en el navegador: lo cubre `challenge_date_test.sql`.

## 8. Contenido de los días 6 a 27

- [x] 8.1 Escribir `days/2026-12-06.json` a `days/2026-12-12.json` con las preguntas de la tabla aprobada, siguiendo design, decisión 9. Las de `categoria` y `cerrada` se comprueban con su fuente. Verificar que `pnpm content:check` pasa y revisar los avisos. Enseñar al usuario el resumen de cada día y cargar en dev con `pnpm content:push --env dev`. El día 6 tiene que estar listo antes de las 09:00 del 6 de diciembre.
- [x] 8.2 Con el visto bueno del usuario, cargar los días 6 a 12 en prod con `pnpm content:push --env prod --confirm-prod`, antes de las 09:00 del día 6. Comprobar que salen como `updated`.
- [x] 8.3 Lo mismo que en 8.1 para `days/2026-12-13.json` a `days/2026-12-19.json`: escribirlos, validarlos, enseñar el resumen y cargarlos en dev.
- [x] 8.4 Con el visto bueno del usuario, cargarlos en prod antes de las 09:00 del día 13.
- [x] 8.5 Lo mismo que en 8.1 para `days/2026-12-20.json` a `days/2026-12-27.json`.
- [x] 8.6 Con el visto bueno del usuario, cargarlos en prod antes de las 09:00 del día 20.
- [x] 8.7 Comprobar que ningún enunciado del 5 al 27 de diciembre está en la lista de enunciados de One in a Moon ni repite uno de un día ya jugado, y que ninguno habla del pasado (spec `daily-content`). Enseñar al usuario el listado de los 69 enunciados con su tipo.

## Workflow follow-up

- Cuando el usuario lo pida, hacer commit del contenido en `backtonostalgia-contenido` y del código en una rama de este repositorio, con su PR, sin la línea de coautoría de Claude.
- Archivar el cambio cuando estén cargados todos los días y se cumplan los requisitos de revisión del proyecto.
