# Proposal

## Why

El ranking global es la recompensa de ponerse un nombre: quien no se lo pone no debería poder mirarlo desde fuera sin participar. Hoy un jugador sin nombre ve todas las filas, y además `get_ranking` se las devuelve a cualquier sesión, así que ocultarlo solo en la pantalla no bastaría. Por otro lado, ahora que hay gente jugando en producción y los nombres son visibles, hace falta una forma de retirar un nombre ofensivo, que el cambio `ranking-global` dejó fuera de alcance.

## What Changes

- **Ranking global solo para quien tiene nombre.**
  - Sin nombre, `/ranking` ya no muestra la clasificación ni las pestañas: solo una tarjeta con "Ponte un nombre para ver el ranking." y el botón "Elegir nombre", que lleva a "Tu cuenta".
  - El corte se hace en el servidor: sin nombre, `get_ranking` no devuelve ninguna fila, ni el total de jugadores, ni la posición propia.
  - Sin identidad no cambia nada: sigue la tarjeta "Juega tu primer reto para ver el ranking.".
  - El enlace "Ranking" del pie se mantiene para todos.
  - **BREAKING** para la API: `get_ranking` deja de devolver filas a las sesiones sin nombre.
- **Ranking de los grupos sin cambios.** Sigue sin hacer falta nombre global para ver el de tus grupos.
- **Retirar nombres ofensivos.**
  - Una operación de administración, solo con la clave secreta, quita el nombre a quien lo tenga y lo bloquea para que nadie pueda volver a ponérselo.
  - Se lanza desde la máquina de un desarrollador con un comando (`pnpm admin:block-name`), como las cargas de contenido. No hay panel de administración.
  - Un nombre bloqueado se rechaza igual que uno reservado: "Ese nombre no está disponible. Elige otro."
  - El jugador afectado conserva su cuenta, su racha y sus puntos, y puede ponerse otro nombre.
- **Textos que cambian con la regla nueva.**
  - "Tu cuenta" explica que sin nombre no se aparece en el ranking ni se puede ver.
  - La política de privacidad dice que el nombre lo ven los jugadores que tienen nombre, y que un nombre retirado por ofensivo se guarda, sin relación con ninguna cuenta, para que nadie lo vuelva a usar. La reescritura completa de la política es del cambio `privacidad-de-juego-real`.

**Fuera de alcance:**
- Moderar los nombres de los grupos y de sus miembros: solo los ven sus miembros, y el administrador del grupo puede expulsar.
- Filtro automático de palabras ofensivas al elegir nombre.
- Avisar al jugador de que se le ha retirado el nombre: simplemente deja de tenerlo.
- Desbloquear un nombre bloqueado (se puede hacer a mano en la base de datos si hiciera falta).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `leaderboard`:
  - el ranking global solo se muestra a quien tiene nombre; sin nombre, solo la invitación a ponérselo;
  - un nombre retirado por un administrador deja de aparecer en el ranking global.
- `player-account`:
  - "Tu cuenta" explica que sin nombre no se ve el ranking;
  - los nombres bloqueados se rechazan como los reservados;
  - retirada de un nombre ofensivo por un administrador.
- `platform-security`:
  - `get_ranking` no devuelve datos del ranking a una sesión sin nombre;
  - la retirada de nombres solo se puede ejecutar con la clave secreta.
- `privacy-compliance`:
  - quién ve el nombre del ranking;
  - qué se guarda de un nombre retirado.

## Impact

- **Supabase:**
  - migración nueva: `get_ranking` corta la respuesta sin nombre; tabla privada de nombres bloqueados; `set_username` la consulta; función `admin_block_username` solo para `service_role`;
  - tests pgTAP: `leaderboard_test.sql`, `username_test.sql`, `api_surface_test.sql` y uno nuevo para la retirada.
- **Frontend:**
  - `src/pages/RankingPage.tsx`: sin nombre, solo la tarjeta (las pestañas y las filas desaparecen);
  - `src/pages/AccountUsername.tsx` y `src/pages/PrivacyPage.tsx`: textos;
  - tests: `RankingPage.test.tsx`, `AccountPage.test.tsx`, `PrivacyPage.test.tsx`.
- **Scripts:** `scripts/admin/block-name.ts` y el comando `pnpm admin:block-name`, con las credenciales de `scripts/content/credentials.ts` y `--confirm-prod` para producción.
- **E2E:** `e2e/ranking.spec.ts` (sin nombre no se ven filas).
- **Documentación:** README (comando nuevo) y `PRODUCT.md` (ranking y moderación).
- **Externo (con confirmación del usuario):** aplicar la migración en dev y prod con `supabase db push`.
