# Proposal

## Why

Hoy cada jugador solo se compara consigo mismo: rachas, estadísticas y el porcentaje de jugadores por respuesta. Un ranking global da un motivo más para volver cada día y para jugar bien. También es la base de los grupos (cambio `grupos`, que vendrá después), que reutilizarán las mismas reglas de clasificación.

## What Changes

- **Nombre en el ranking (username global).**
  - Es opcional. Sin él se juega igual, pero no se aparece en el ranking global.
  - Se elige, se cambia y se quita desde "Tu cuenta". Hace falta tener identidad, como para el código de cuenta.
  - Es único en todo el juego sin distinguir mayúsculas ni tildes ("David", "david" y "Dávid" son el mismo nombre).
  - Formato: de 3 a 20 caracteres, con letras (incluidas ñ y tildes), números, espacios sueltos, `_`, `.` y `-`. Hay una lista corta de nombres reservados.
  - Se puede cambiar como mucho una vez por minuto.
  - Al ponerte nombre entras en el ranking con todo tu historial. Al quitártelo sales de él y el nombre queda libre.
- **Ranking global** en una pantalla nueva, `/ranking`, enlazada desde el pie:
  - Cuatro periodos: "Hoy", "Semana" (de lunes a domingo), "Mes" (natural) e "Histórico", según el día de juego que empieza a las 09:00 de Madrid.
  - La puntuación es la suma de los puntos de las partidas terminadas del periodo. Una partida a medias no cuenta hasta que termina, para que el ranking nunca revele la rareza de una respuesta antes del cierre de la pregunta.
  - Los empates comparten posición (1, 1, 3).
  - Se ven los 100 primeros y, siempre, tu fila con tu posición.
  - Las respuestas de los demás nunca se ven en el ranking global.
  - Solo se muestran los periodos en curso, sin periodos anteriores.
  - Sin identidad, la pantalla invita a jugar el primer reto. Con identidad pero sin nombre, enseña el ranking y la invitación a ponerse un nombre.
- **Cierre periódico de partidas abandonadas.** Un trabajo de `pg_cron` da por terminadas las partidas cuyo plazo ya pasó, para que cuenten en el ranking aunque el jugador no vuelva.
- **Privacidad.**
  - El nombre del ranking es un dato nuevo, opcional y público para el resto de jugadores, junto a sus puntos.
  - Se borra con la cuenta y con el borrado automático por inactividad.
  - La política de privacidad lo explica.

**Fuera de alcance:**
- Grupos, apodos por grupo y ver las respuestas de otros jugadores (cambio `grupos`).
- Periodos anteriores, palmarés y campeones.
- Moderación manual de nombres: no hay panel de administración. Se asume el riesgo de nombres ofensivos fuera de la lista de reservados.
- Medidas contra quien use varias identidades para conocer las respuestas antes de jugar con la buena.
- Accesos al ranking desde la portada o los resultados. De momento solo se enlaza desde el pie.

## Capabilities

### New Capabilities

- `leaderboard`: clasificaciones de jugadores: periodos, puntuación, empates, qué filas se ven y quién aparece en el ranking global. El cambio `grupos` lo ampliará con el ranking de cada grupo.

### Modified Capabilities

- `player-account`:
  - nombre en el ranking opcional, que se elige, cambia y quita desde "Tu cuenta";
  - el borrado de datos incluye el nombre.
- `privacy-compliance`:
  - los datos mínimos incluyen el nombre del ranking si el jugador lo elige;
  - la política explica que es público y opcional.
- `platform-security`:
  - `authenticated` puede ejecutar las funciones nuevas del ranking y del nombre;
  - el cambio de nombre está limitado por cuenta.
- `home-navigation`: `/ranking` muestra el botón "Inicio".

## Impact

- **Supabase:**
  - migración nueva con la tabla `profiles` (nombre del ranking), las RPC `get_my_profile`, `set_username`, `clear_username` y `get_ranking`, el índice para agregar partidas por día y el trabajo de `pg_cron` que cierra partidas abandonadas;
  - tests pgTAP nuevos (nombre, ranking y cierre) y `api_surface_test.sql` actualizado;
  - `delete_my_account` y el borrado por inactividad no cambian: el `on delete cascade` arrastra el perfil.
- **Frontend:**
  - página nueva `src/pages/RankingPage.tsx` con su skeleton, ruta en `src/App.tsx` y enlace en el pie (`src/layout/Layout.tsx`);
  - sección "Tu nombre en el ranking" en `src/pages/AccountPage.tsx`;
  - cliente de las RPC nuevas (junto a `src/game/gameApi.ts` o en un módulo propio) y su doble de test;
  - `src/pages/PrivacyPage.tsx`.
- **E2E:** un test del flujo de nombre y ranking contra Supabase local.
- **Documentación:** `PRODUCT.md` deja de listar "ranking global" como fuera de alcance; `DESIGN.md` si la tabla del ranking introduce un patrón visual nuevo.
- **Externo (con confirmación del usuario):** aplicar la migración en dev y prod con `supabase db push`.
