# Tasks

## 1. Base de datos: nombre del ranking

- [x] 1.1 Migración nueva `supabase/migrations/<fecha>_ranking_global.sql` con la tabla `public.profiles` (design.md, decisión 1): `username`, `username_key` generada con `bn_normalize`, `username_changed_at`, `check` de longitud, índice único parcial y RLS activado sin políticas. Verificación: test pgTAP nuevo `supabase/tests/profiles_test.sql` que comprueba que dos perfiles con "Dávid" y "david" chocan, que "Pena" y "Peña" no chocan, que varios perfiles sin nombre conviven y que borrar el usuario de `auth.users` borra su perfil. `pnpm db:test` en verde.
- [x] 1.2 En la misma migración, `private.reserved_usernames` y las RPC `get_my_profile`, `set_username` y `clear_username` (design.md, decisión 2), con `revoke ... from public, anon` y `grant ... to authenticated`. Verificación: test pgTAP nuevo `supabase/tests/username_test.sql` con un caso por `status` (`ok`, `invalid_length` con "Al" y con 101 caracteres, `invalid_chars` con "Lucía<3" y con "...", `reserved` con "Back.To.Nostalgia" y "ad min", `taken`, `too_many` fijando la hora con `bn.now`), la limpieza de espacios ("  Lucía   Pérez " → "Lucía Pérez"), guardar el mismo nombre sin gastar el límite, que `clear_username` deja el nombre libre para otro jugador y que sin sesión fallan. `pnpm db:test` en verde.
- [x] 1.3 Comprobar en el mismo test que las clases POSIX de la decisión 2 aceptan "Peña", "Ñandú", "Müller" y "José_9" en Supabase local. Si no las aceptan, sustituirlas por la lista explícita de letras y anotarlo en design.md (decisión 2). Verificación: los casos pasan en `pnpm db:test`.
- [x] 1.4 Actualizar `supabase/tests/api_surface_test.sql` con `clear_username`, `get_my_profile` y `set_username` en la lista de `authenticated`. Verificación: `pnpm db:test` en verde y `anon` sigue sin poder ejecutar ninguna función.

## 2. Base de datos: ranking y cierre de partidas

- [x] 2.1 En la migración, `private.close_stale_plays()` y el trabajo de `pg_cron` `close-stale-plays` cada 15 minutos (design.md, decisión 4). Verificación: test pgTAP nuevo `supabase/tests/close_stale_plays_test.sql` que, fijando la hora con `bn.now`, comprueba que una partida con dos preguntas cerradas y la tercera sin empezar no se cierra durante su día y sí después de las 09:15 del día siguiente, que una partida con la tercera pregunta caducada se cierra en el momento, que una partida en curso no se toca y que el trabajo está programado con esa cadencia. Es un estado de reloj del servidor, así que solo se verifica con pgTAP.
- [x] 2.2 En la migración, el índice parcial `plays_completed_by_date`, `private.period_bounds` y `private.leaderboard` (design.md, decisión 3). Verificación: test pgTAP nuevo `supabase/tests/leaderboard_test.sql` con la hora fijada con `bn.now`. Debe cubrir:
  - los límites de "day", "week" (un miércoles da de lunes a miércoles; un lunes a las 08:59 sigue en la semana anterior), "month" (el día 1 a las 08:59 sigue en el mes anterior) y "all";
  - `invalid_period`;
  - la suma por periodo;
  - que una partida sin terminar no cuenta;
  - los empates 1, 1, 3 con orden alfabético;
  - el corte en 100 filas con 102 jugadores;
  - `me` fuera del top 100;
  - `total`.
  - Los cambios de día, semana y mes dependen del reloj del servidor y solo se verifican con pgTAP.
- [x] 2.3 En la migración, `public.get_ranking(p_period text)` para el global: solo participan los perfiles con nombre, con su historial anterior al nombre. Devuelve `has_name` y `me`, con permisos solo para `authenticated`. Añadirla a `api_surface_test.sql`. Verificación: casos en `leaderboard_test.sql`:
  - un jugador sin nombre no aparece ni cuenta en `total`;
  - al ponerse nombre aparece con partidas de antes;
  - al quitárselo desaparece;
  - la respuesta no contiene textos de respuestas.
  - `pnpm db:test` en verde.
- [x] 2.4 Comprobar con `explain analyze` en Supabase local, con datos de prueba (5000 jugadores con nombre y 90 días de partidas), que `get_ranking('all')` usa el índice y responde en menos de 200 ms. Verificación: anotar el plan y el tiempo en design.md (Risks). Si no lo cumple, aplicar ahí la tabla de totales antes de seguir.

## 3. Cliente: API y reglas del nombre

- [x] 3.1 `src/domain/username.ts`: limpiar espacios, comprobar longitud y caracteres, y dar los mensajes de la spec `player-account` por `status`. Verificación: tests de Vitest con los mismos casos que `username_test.sql` (válidos, cortos, largos, caracteres no admitidos, solo signos, espacios sobrantes, ñ y tildes).
- [x] 3.2 Tipos y llamadas en `src/game/types.ts` y `src/game/gameApi.ts` (`getMyProfile`, `setUsername`, `clearUsername` y `getRanking`) y en el doble `src/test/fakeGameApi.ts`. Regenerar `src/api/database.types.ts` a partir de Supabase local (`supabase gen types typescript --local`). Verificación: tests de `gameApi.test.ts` que comprueban el nombre de cada RPC y sus parámetros. `pnpm typecheck` y `pnpm test` en verde.

## 4. Pantalla del ranking

- [x] 4.1 `src/pages/RankingPage.tsx`, ruta `ranking` en `src/App.tsx` y enlace "Ranking" en el pie (`src/layout/Layout.tsx`), según design.md (decisión 5). Verificación: tests de `RankingPage.test.tsx` con el doble para cada escenario de la spec `leaderboard` que se puede probar en el cliente:
  - sin identidad, sin llamar a la API;
  - con identidad y sin nombre;
  - pestañas con "Hoy" por defecto;
  - empates;
  - fila propia dentro y fuera del top 100;
  - vacío con "Aún no hay nadie en el ranking de hoy.";
  - skeleton;
  - error con "Reintentar".
  - Además, un test de `Layout` que comprueba el enlace del pie y el botón "Inicio" en `/ranking`.
- [x] 4.2 Revisar que la pantalla sigue `DESIGN.md` (tarjetas `CrtFrame`, título en su tarjeta, botones y pestañas existentes, `prefers-reduced-motion`) y documentar en `DESIGN.md` la tabla del ranking y la fila destacada si introducen un patrón nuevo. Verificación: `DESIGN.md` describe la tabla y la fila destacada, o la pantalla solo usa componentes ya documentados.

## 5. Nombre en "Tu cuenta"

- [x] 5.1 Sección "Tu nombre en el ranking" en `src/pages/AccountPage.tsx`: campo con el nombre actual, "Guardar nombre", "Quitar mi nombre" con confirmación, aviso sin código y mensajes de la spec. Verificación: tests de `AccountPage.test.tsx` para cada escenario de la spec `player-account` sobre el nombre:
  - sin identidad no se ve;
  - elegir;
  - los formatos no válidos dan su mensaje sin llamar a la API;
  - ocupado;
  - reservado;
  - cambiar;
  - quitar con confirmación;
  - demasiados intentos;
  - aviso con y sin código.

## 6. Privacidad y documentación de producto

- [x] 6.1 `src/pages/PrivacyPage.tsx`: el nombre del ranking en "Qué datos tratamos" (opcional, público junto a puntos y posición, se cambia o quita desde "Tu cuenta") y en el plazo de conservación (se borra con la cuenta o con el borrado por inactividad). Actualizar la fecha de la política. Verificación: test de `PrivacyPage.test.tsx` que busca esos textos.
- [x] 6.2 `PRODUCT.md`: quitar "ranking global" de "Fuera de alcance" (los grupos siguen fuera hasta el cambio `grupos`) y describir el ranking y el nombre en "Capabilities and Constraints". Verificación: `PRODUCT.md` describe el ranking y ya no lo lista como fuera de alcance.

## 7. Integración

- [x] 7.1 Test E2E nuevo `e2e/ranking.spec.ts` contra Supabase local:
  - un jugador termina el reto del día de la fixture;
  - en `/ranking` ve la invitación "Ponte un nombre para aparecer en el ranking.";
  - pulsa "Elegir nombre", llega a `/cuenta` y guarda un nombre;
  - vuelve a `/ranking` y se ve en "Hoy" y en "Histórico" con sus puntos;
  - un segundo contexto con otra identidad que intenta el mismo nombre en mayúsculas ve "Ese nombre ya está cogido. Elige otro.".
  - Verificación: `pnpm test:e2e` en verde.
- [x] 7.2 Comprobaciones generales. Verificación: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm db:test` y `pnpm test:e2e` en verde.
- [x] 7.3 Con la confirmación del usuario, aplicar la migración en Supabase dev con `supabase db push`. Verificación: `get_ranking('day')` responde desde la app de desarrollo sin error. La migración en prod queda para cuando el usuario lo pida.
- [x] 7.4 Comprobar en el navegador con playwright-cli (skill verificar-en-navegador), contra `pnpm dev` y Supabase dev, jugando solo como jugador anónimo por la interfaz. Verificación, con evidencia (ruta, texto y captura):
  - en un contexto nuevo, abrir `/ranking` sin haber jugado → se ve "Juega tu primer reto para ver el ranking." y el botón "Ir al reto de hoy", que lleva a `/`;
  - jugar el reto de hoy y abrir `/ranking` → se ven las pestañas "Hoy", "Semana", "Mes" e "Histórico" con "Hoy" seleccionada y la tarjeta "Ponte un nombre para aparecer en el ranking.";
  - pulsar "Elegir nombre" → la ruta es `/cuenta` y se ve "Tu nombre en el ranking";
  - guardar un nombre de prueba único → se ve "Tu nombre en el ranking es <nombre>.";
  - volver a `/ranking` → la fila propia aparece destacada con ese nombre;
  - pulsar "Quitar mi nombre" y confirmarlo → en `/ranking` vuelve la tarjeta de invitación;
  - en una pantalla de 360 px, `/ranking` muestra el botón "Inicio" y las pestañas sin desbordar.

## Workflow follow-up

- Con la confirmación del usuario, aplicar la migración en prod con `supabase db push` y desplegar el frontend después.
- Archivar el cambio cuando esté revisado y desplegado. Después, proponer el cambio `grupos`, que reutiliza `private.leaderboard`.
