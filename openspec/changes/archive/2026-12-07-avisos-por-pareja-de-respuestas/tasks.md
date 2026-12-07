# Tasks

Se aplica después de `sugerencias-mas-precisas`: las cifras esperadas usan su umbral.

## 1. Agrupar por pareja de respuestas

- [x] 1.1 En `reviewWarnings` (`scripts/content/schema.ts`), agrupar los avisos de formas casi iguales por pareja de respuestas, citar la pareja más parecida y añadir ", y N parejas de formas más" (design, decisión 1). Verificar con 1.2.
- [x] 1.2 Tests en `scripts/content/schema.test.ts`. Verificar que `pnpm test` pasa:
  - "Pato"/"Patos" y "Plato"/"Platos" dan 1 aviso con "y 1 pareja de formas más" ("Temor"/"Terror" ya no avisa con el umbral de sugerencias-mas-precisas);
  - "Pato"/"Plato" dan 1 aviso sin esa coletilla;
  - "Pato", "Plato" y "Palto" dan un aviso por pareja casi igual, sin repetir;
  - los avisos de plural en -ces y de palabras generales no cambian.

## 2. Solo los días que aún se pueden cambiar

- [x] 2.1 Añadir en `scripts/content/load.ts` una función que da el día de juego en curso (`Europe/Madrid`, menos 9 horas). Tests para 08:59 y 09:00 de un día de invierno y uno de verano, y para el cambio de hora. Verificar que `pnpm test` pasa.
- [x] 2.2 `printWarnings(warnings, { since })`: muestra solo los avisos de días posteriores a `since`, con una línea de resumen por día delante y, al final, cuántos avisos de días anteriores se omiten. Con `since` nulo, todos. Tests con avisos de tres fechas. Verificar que `pnpm test` pasa.
- [x] 2.3 Opción `--todos` en `scripts/content/check.ts` y `scripts/content/push.ts`: sin ella, `since` es el día de juego en curso; con ella, nulo. Los errores no se filtran. Verificar:
  - `pnpm content:check` solo muestra días posteriores a hoy y termina con "✓ N días válidos";
  - `pnpm content:check --todos` muestra también los anteriores;
  - un error introducido en una copia de un día ya pasado (con `--dir` hacia una carpeta temporal) hace fallar el comando sin `--todos`.
- [x] 2.4 Anotar en el PR el número de avisos antes y después: `content:check --todos` con el código de `main` frente a `content:check` y `content:check --todos` con el nuevo. Verificar que las parejas agrupadas coinciden con la medida del design, de unas 1710 parejas con el umbral nuevo.

## 3. Documentación y entrega

- [x] 3.1 Actualizar `README.md` en las secciones de `content:check` y `content:push`: avisos agrupados, días posteriores al día en curso y `--todos`. Verificar que `pnpm format:check` pasa.
- [x] 3.2 Verificar que `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` y `pnpm build` pasan. Commit sin Co-Authored-By, push y PR contra `main`. Verificar que la CI pasa en verde. El usuario fusiona.
