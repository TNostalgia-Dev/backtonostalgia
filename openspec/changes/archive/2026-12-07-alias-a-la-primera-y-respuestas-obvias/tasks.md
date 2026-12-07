# Tasks

Plazo: la migración y el día 8 en prod antes de las 09:00 del 8 de diciembre de 2026 (grupos 1 a 6). Los días 9 a 27 (grupo 7), cada uno antes de las 09:00 de su día.

## 1. Rama y worktree

- [x] 1.1 `git fetch` y `git worktree add ../backtonostalgia-alias -b fix/alias-a-la-primera`, sobre `origin/chore/archivar-contenido-amplio-con-alias` (PR #28, que trae a `openspec/specs/` la spec `daily-content` que este cambio modifica). Mover la carpeta `openspec/changes/alias-a-la-primera-y-respuestas-obvias/`, hoy sin seguimiento en el árbol de `feat/hechos-historicos-con-foto`, al worktree nuevo. Copiar `.env.local` y `supabase/.env.local` y ejecutar `pnpm install`. Verificar:
  - en el worktree, `openspec status --change alias-a-la-primera-y-respuestas-obvias` da 4/4 artefactos;
  - en el árbol de los hechos, `git status` ya no lista la carpeta.

## 2. Alias a la primera en el servidor

- [x] 2.1 Crear `supabase/migrations/20261207HHMMSS_alias_a_la_primera.sql` (design, decisión 1). Redefine `submit_answer`: la forma principal o, si no, el alias, lleva al mismo `insert … on conflict` y devuelve `accepted` o `duplicate` con la forma principal. Redefine también `suggest_answer`: un alias exacto da `null`. Repetir los `revoke`/`grant`. Verificar con 2.2.
- [x] 2.2 Actualizar `supabase/tests/answer_aliases_test.sql` y su `plan()`:
  - `submit_answer(:a1, 'celular')` da `accepted` con `label` 'Móvil' y registra 1 envío;
  - después, 'MOVIL' y 'celular' dan `duplicate` con 'Móvil';
  - `suggest_answer` con un alias exacto ('celular', 'tv') da `null`;
  - la errata y el prefijo de un alias ('billetra', 'billet') siguen sugiriendo 'Cartera';
  - 'Móvil' puntúa 1 al cerrar.

  Revisar con `grep -n alias supabase/tests/*.sql` si `submit_answer_test.sql` o `suggest_answer_test.sql` dependen del flujo anterior y ajustarlos. Verificar que `pnpm db:start && pnpm db:test` pasa entero.
- [x] 2.3 Cambiar el e2e de `e2e/day.spec.ts` a "un alias se acepta a la primera y luego es repetida":
  - escribir 'telefono movil' y pulsar Enter → la lista "Respuestas aceptadas" contiene 'Móvil', se ve "¡Dentro! Móvil" y no hay botón "¿Querías decir Móvil?";
  - repetir 'telefono movil' → se ve "Ya la tienes";
  - pulsar "Terminar" → se ve "+1 punto".

  Verificar que `pnpm test:e2e` pasa contra Supabase local.
- [x] 2.4 Actualizar la regla de los alias en `PRODUCT.md` ("Respuestas": un alias puntúa como su forma principal al enviarlo) y en `README.md` (sección del contenido, punto **Alias**). Verificar que `pnpm format:check` pasa.
- [x] 2.5 Aplicar la migración a dev (design, decisión 5):
  - copiar el fichero de la migración, idéntico, a `supabase/migrations/` del árbol de `feat/hechos-historicos-con-foto`;
  - ejecutar allí `pnpm exec supabase db push`, enlazado con dev (`smoujflatfseziqygvex`);
  - verificar con `pnpm exec supabase migration list --remote` que dev la tiene aplicada.

  `db:types` no cambia porque las firmas de las funciones son las mismas.
- [x] 2.6 Comprobación en el navegador (skill verificar-en-navegador, playwright-cli) contra `pnpm dev` del worktree (http://localhost:5173, Supabase dev), como jugador anónimo nuevo:
  - abrir `/` y pulsar "Jugar";
  - en la pregunta 1 del reto actual de dev, enviar un alias de su contenido: 'burgos' si es el día 6 ("Tipos de queso", → "Queso de Burgos") o 'soja' si es el día 7 ("Salsas", → "Salsa de soja");
  - esperado: se ve "¡Dentro! <forma principal>", la lista "Respuestas aceptadas" la contiene y no aparece "¿Querías decir…?";
  - enviar la forma principal → se ve "Ya la tienes".

  Informar de la ruta, los textos encontrados y una captura.

## 3. Formas de singular y plural en el generador (repositorio `backtonostalgia-contenido`)

- [x] 3.1 En `generador/lib.js`, generar para cada forma (principal y alias) de las preguntas `categoria` y `propiedad` de los días `>= 2026-12-08` su pareja de singular o plural, como alias (design, decisión 2):
  - palabras hasta la primera preposición;
  - reglas `+s`, `+es`, `z`/`ces` y su inversa;
  - descartar las que choquen con una forma de la pregunta o formen una pareja singular/plural con otra respuesta;
  - respetar el campo `sinFormas`.

  Añadir `generador/lib.test.js` (`node:test`) con estos casos: Rosa → Rosas, Gradas → Grada, Escalera mecánica → Escaleras mecánicas, Puerta de embarque → Puertas de embarque, Pez → Peces, Avión → aviones, Gafas → Gafa, Paraguas sin plural, un plural que choca con otra respuesta descartado, `sinFormas` respetado y una pregunta `cerrada` sin formas nuevas. Verificar que `node --test generador/` pasa.
- [x] 3.2 Añadir a `writeDay` la comprobación de `obvias` (design, decisión 3): tras generar las formas, cada entrada debe coincidir (normalizada) con una forma de la pregunta. Si no, falla nombrando las que faltan. `obvias` no se escribe en el JSON. Cubrirlo en `lib.test.js` (una entrada que falta hace fallar; un plural generado cuenta como presente). Verificar que `node --test generador/` pasa.
- [x] 3.3 Mover el script de diagnóstico a `generador/sonda.js`: recibe un día y da, por pregunta, las entradas de `obvias` que puntúan a la primera, las que solo sugieren y las que fallan, con la lógica de `submit_answer` y `suggest_answer` de la migración nueva. Documentar en `generador/README.md` `obvias`, `sinFormas`, las formas de singular y plural automáticas, cómo se escribe la lista a ciegas y la orientación de rareza de 9 a 20 respuestas "Lo de siempre". Verificar que `node generador/sonda.js 2026-12-08` se ejecuta.

## 4. Aviso de palabras generales en `content:check`

- [x] 4.1 En `scripts/content/schema.ts`, añadir la constante `OBVIOUS_FROM = '2026-12-08'` y, en `reviewWarnings`, el aviso de palabras generales para las preguntas `propiedad` que empiezan por "Cosas que hay en" (design, decisión 4, tabla de formas). Tests en `scripts/content/schema.test.ts`:
  - "Cosas que hay en un tren" sin "personas" ni "trabajadores" da dos avisos y el día sigue siendo válido;
  - "Gente" como alias cuenta como "personas";
  - "Cosas que tienen motor" no avisa;
  - un día anterior al 2026-12-08 no avisa.

  Verificar que `pnpm test`, `pnpm lint` y `pnpm typecheck` pasan.
- [x] 4.2 Documentar el aviso en la sección del contenido de `README.md`, junto a los avisos actuales. Verificar que `pnpm format:check` pasa.

## 5. Día 8 (antes de las 09:00 del 8 de diciembre de 2026)

- [x] 5.1 Escribir `obvias` en "Flores" y "Cosas que hay en un camping" de `generador/2026-12-08.js`:
  - antes de leer las respuestas del script;
  - desde varios puntos de vista: un niño, una persona mayor, alguien que acaba de estar allí;
  - al menos 30 entradas en Flores y 60 en el camping;
  - con las palabras generales que encajen.

  Regenerar y resolver lo que falte (design, decisión 3): respuestas nuevas en "Lo de siempre" o "De ayer", o alias de una existente; y subir de rareza lo obvio que esté en "Retro" o "Vintage". Verificar:
  - `node generador/2026-12-08.js` termina sin entradas que falten;
  - `bash generador/check-day.sh 2026-12-08` da ✓ sin ✗, con los avisos revisados;
  - `node generador/sonda.js 2026-12-08` da todas las entradas de `obvias` como aceptadas a la primera.
- [x] 5.2 Desde el worktree, `pnpm content:check` (todo válido) y `pnpm content:push --env dev --from 2026-12-08`. Verificar que el día 8 sale como `updated`. Hacer commit en `backtonostalgia-contenido` de `generador/` y `days/2026-12-08.json`.

## 6. Producción para el día 8

- [x] 6.1 Con el visto bueno del usuario:
  - enlazar con prod (`pnpm exec supabase link --project-ref rpgbezszwcavivasyhui`), ejecutar `pnpm exec supabase migration list` y enseñarle qué se va a aplicar;
  - si prod no tiene `20261206122548`, ejecutar `db push` desde el worktree; si la tiene, desde el árbol de los hechos (design, decisión 5);
  - volver a enlazar con dev (`smoujflatfseziqygvex`);
  - verificar con `migration list` que prod tiene la migración nueva.

  Si a las 08:15 del 8 de diciembre no se ha llegado a este punto, parar y preguntar al usuario.
- [x] 6.2 Con el visto bueno del usuario, `pnpm content:push --env prod --confirm-prod --from 2026-12-08`. Verificar que el día 8 sale como `updated`, antes de las 09:00, y que ningún día jugado cambia.

## 7. Días 9 a 27

- [x] 7.1 Días 9 a 12: para cada pregunta `categoria` y `propiedad`, el mismo procedimiento que en 5.1. Después, `content:push --env dev --from 2026-12-09` y commit en el repositorio de contenido. Verificar con `check-day.sh` (✓ sin ✗) y `sonda.js` (todas las `obvias` aceptadas) para cada día. Con el visto bueno del usuario, cargar en prod antes de las 09:00 del 9 de diciembre de 2026 y verificar que salen como `updated`.
- [x] 7.2 Días 13 a 19, igual que 7.1. En prod, antes de las 09:00 del 13 de diciembre de 2026.
- [x] 7.3 Días 20 a 27, igual que 7.1. En prod, antes de las 09:00 del 20 de diciembre de 2026.

## 8. Pull request

- [x] 8.1 En el worktree, verificar que `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` y `pnpm build` pasan. Hacer commit, sin línea `Co-Authored-By`, empujar `fix/alias-a-la-primera` y abrir el PR contra `main`. Verificar que la CI (pgTAP, e2e, SonarQube) pasa. El merge lo hace el usuario.

## Workflow follow-up

- Archivar el cambio cuando el PR esté fusionado y los días 8 a 27 cargados en prod.
- Al integrar `main` en `feat/hechos-historicos-con-foto`, comprobar que la migración nueva entra sin conflicto (mismo fichero en las dos ramas).
- Cambio aparte: endurecer la búsqueda aproximada para evitar sugerencias como "comida" → "Cómic".
