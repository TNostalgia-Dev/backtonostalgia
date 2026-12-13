# Tasks

## 1. Base de datos: ranking solo con nombre

- [x] 1.1 Migración nueva `supabase/migrations/<fecha>_ranking_solo_con_nombre.sql` que redefine `public.get_ranking` para que, si quien llama no tiene nombre, devuelva `{ period, from, to, total: 0, has_name: false, rows: [], me: null }` sin calcular la clasificación (design.md, decisión 1). Verificación: casos nuevos en `supabase/tests/leaderboard_test.sql`:
  - un jugador sin nombre, con partidas terminadas y otros jugadores con nombre clasificados, recibe `rows` vacío, `total` 0 y `me` null en los cuatro periodos;
  - un jugador que se quitó el nombre recibe lo mismo;
  - un jugador con nombre sigue recibiendo la clasificación completa;
  - los casos que ya había siguen pasando.
  - `pnpm db:test` en verde.
- [x] 1.2 Comprobar que el ranking de los grupos no cambia. Verificación: `supabase/tests/group_ranking_test.sql` pasa sin modificarlo, con un caso nuevo en el que un miembro sin nombre global recibe las filas de su grupo.

## 2. Base de datos: nombres bloqueados

- [x] 2.1 En la misma migración, la tabla `private.blocked_usernames` (design.md, decisión 3) y la consulta en `public.set_username`, que devuelve `{ status: 'reserved' }` si la clave del nombre está bloqueada (decisión 4). Verificación: casos nuevos en `supabase/tests/username_test.sql`:
  - con "Insulto99" bloqueado, `set_username` con "insulto99", "Ínsulto.99" e "insulto_99" devuelve `reserved` y no cambia el nombre;
  - un nombre no bloqueado se guarda igual que antes.
  - `pnpm db:test` en verde.
- [x] 2.2 En la misma migración, `public.admin_block_username(p_username text)` (decisión 5), con `revoke … from public, anon, authenticated` y `grant … to service_role`. Verificación: test pgTAP nuevo `supabase/tests/admin_block_username_test.sql` con `service_role`:
  - un nombre en uso queda bloqueado, el perfil pasa a `username` null y devuelve `cleared: 1`;
  - también quita el nombre a una variante ("Insulto.99");
  - un nombre que nadie usa queda bloqueado con `cleared: 0`;
  - dos llamadas seguidas dejan lo mismo;
  - un texto no válido devuelve `invalid` sin bloquear nada;
  - el jugador afectado conserva sus partidas y sus grupos;
  - la fila bloqueada no tiene ningún dato del jugador y sigue ahí tras borrar su cuenta;
  - tras el bloqueo, el jugador no aparece en `get_ranking`.
- [x] 2.3 Actualizar `supabase/tests/api_surface_test.sql`: `admin_block_username` no la puede ejecutar ni `anon` ni `authenticated`, y `authenticated` no puede leer `private.blocked_usernames`. La lista de funciones de `authenticated` no cambia. Verificación: `pnpm db:test` en verde.
- [x] 2.4 Aplicar la migración en Supabase dev con `pnpm exec supabase db push --remote` (antes con `--dry-run`) y regenerar los tipos con `pnpm db:types`. Verificación: `admin_block_username` aparece en `src/api/database.types.ts` y `pnpm typecheck` en verde.

## 3. Comando de administración

- [x] 3.1 `scripts/admin/block-name.ts` y el comando `admin:block-name` en `package.json` (decisión 6): `--env local|dev|prod`, `--confirm-prod` obligatorio en prod y el nombre como argumento. La lógica de argumentos y del mensaje del resultado va en una función pura. Verificación: test de Vitest `scripts/admin/blockName.test.ts` (la lógica pura está en `scripts/admin/blockName.ts`):
  - falta el nombre o `--env`, con error de uso;
  - `prod` sin `--confirm-prod`, con error antes de pedir credenciales;
  - el mensaje con `cleared` 0 y 1;
  - el resultado `invalid`.
- [x] 3.2 Probar el comando contra Supabase local (`pnpm db:start`): `pnpm admin:block-name --env local "Insulto99"` con un jugador de prueba que se llama así. Verificación: el comando imprime que ha quitado el nombre a 1 jugador, y una consulta a `public.profiles` lo confirma.
- [x] 3.3 Documentar el comando en la tabla de comandos del README y explicar en una sección corta cuándo usarlo y que en producción lo lanza una persona con `--confirm-prod`. Verificación: el README incluye el comando con sus opciones y el ejemplo funciona tal como está escrito.

## 4. Pantalla del ranking

- [x] 4.1 `src/pages/RankingPage.tsx` según design.md (decisión 2): hasta la primera respuesta, solo un skeleton de filas sin pestañas; con `has_name: false`, solo la tarjeta "Ponte un nombre para ver el ranking." con "Elegir nombre"; con `has_name: true`, `<Leaderboard>` como hasta ahora; si la primera carga falla, el error con "Reintentar" sin pestañas. Verificación: tests de `src/pages/RankingPage.test.tsx` con el doble:
  - sin nombre no hay pestañas, filas ni total, aunque el doble devuelva filas;
  - "Elegir nombre" lleva a `/cuenta`;
  - mientras carga no hay pestañas;
  - con nombre se ven las pestañas con "Hoy";
  - el error de la primera carga reintenta;
  - sin identidad no se llama a la API, como antes.
- [x] 4.2 Comprobar en el navegador contra la app de desarrollo (`pnpm dev`, Supabase dev) como jugador anónimo:
  - jugar el reto de hoy desde "Jugar" y abrir `/ranking`: se ve el texto "Ponte un nombre para ver el ranking." y el botón "Elegir nombre", y no se ven las pestañas "Hoy", "Semana", "Mes" ni "Histórico";
  - pulsar "Elegir nombre": la ruta es `/cuenta`;
  - guardar un nombre de prueba libre y volver a `/ranking`: se ven las pestañas con "Hoy" seleccionada;
  - quitar el nombre en `/cuenta` y volver a `/ranking`: solo se ve la tarjeta.
  - Verificación: captura de cada paso, sin errores en la consola.

## 5. Textos de "Tu cuenta" y de la política

- [x] 5.1 `src/pages/AccountUsername.tsx`: sin nombre, "Elige un nombre para aparecer en el ranking y poder verlo. Sin nombre juegas igual." Verificación: test de `src/pages/AccountPage.test.tsx` que busca ese texto.
- [x] 5.2 `src/pages/PrivacyPage.tsx`: el nombre del ranking "lo ven los jugadores que también tienen nombre", y un nombre retirado por ofensivo se guarda sin relación con ninguna cuenta, solo para que nadie lo vuelva a usar. Actualizar `PRIVACY_UPDATED` en `src/content/privacy.ts`. Verificación: tests de `src/pages/PrivacyPage.test.tsx` para los dos escenarios de la spec `privacy-compliance`.
- [x] 5.3 `PRODUCT.md`: el ranking global solo lo ven y lo forman quienes tienen nombre, y los nombres ofensivos se retiran con un comando de administración. Verificación: la sección "Capabilities and Constraints" lo dice y ya no habla de nombres ofensivos como riesgo asumido.

## 6. E2E e integración

- [x] 6.1 Actualizar `e2e/ranking.spec.ts`: sin nombre se ve "Ponte un nombre para ver el ranking." y no hay pestañas; tras ponerse nombre se ven las pestañas y el propio jugador con sus puntos. Verificación: `pnpm test:e2e` en verde contra Supabase local.
- [x] 6.2 Comprobaciones finales. Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test:coverage` (cobertura ≥ 80 %), `pnpm db:test` y `pnpm build` en verde.

## Workflow follow-up

- Con el visto bueno del usuario, aplicar la migración en prod con `supabase db push` desde un worktree limpio en `main`.
- Archivar el cambio con `/opsx:archive` cuando el PR esté fusionado.
