# Proposal

## Why

El ranking global (cambio `ranking-global`) compara a cada jugador con todos los demás, pero lo que más engancha de un juego diario es picarse con la gente que conoces. Los grupos permiten competir con amigos, familia o compañeros, con un nombre distinto en cada grupo y, una vez jugado el reto, comentar las respuestas de los demás.

Este cambio depende de `ranking-global`: reutiliza su cálculo de clasificaciones y su validación de nombres, y debe aplicarse después de él.

## What Changes

- **Crear un grupo.**
  - Desde la pantalla nueva `/grupos`, con el nombre del grupo y tu nombre dentro de él.
  - El grupo recibe un código de 6 letras (`ABC-DEF`, sin letras que se confundan) y un enlace de invitación para compartirlo.
  - Quien lo crea es su administrador.
- **Unirse a un grupo.**
  - Se puede escribir el código en "Unirse a un grupo" o abrir el enlace de invitación.
  - Antes de entrar ves el nombre del grupo y eliges tu nombre en él.
  - Abrir el enlace sin haber jugado nunca no crea identidad. La crea al pulsar "Continuar".
- **Nombre por grupo.**
  - Cada jugador tiene un nombre propio en cada grupo, independiente de su nombre del ranking global y del de sus otros grupos.
  - Es único dentro del grupo, sin distinguir mayúsculas ni tildes, con el mismo formato y los mismos reservados que el nombre del ranking.
  - Se puede cambiar desde la pantalla del grupo.
- **Límites.** Un jugador puede estar en 5 grupos como mucho, y un grupo puede tener 50 miembros como mucho.
- **Ranking del grupo.**
  - Son los mismos cuatro periodos ("Hoy", "Semana", "Mes" e "Histórico") y las mismas reglas que el global: suma de partidas terminadas, empates compartidos e historial completo.
  - Solo aparecen los miembros, con su nombre en el grupo.
  - No hace falta tener nombre en el ranking global.
- **Respuestas de los demás.**
  - En la pestaña "Hoy" del grupo, tocar a un miembro muestra sus respuestas del día con su rareza y sus puntos.
  - Solo se ven las del día actual, y solo cuando tú ya has terminado las tres preguntas de hoy.
  - Nunca se ven en el ranking global.
- **Gestión.**
  - Cualquier miembro puede salir del grupo, con confirmación.
  - El administrador puede expulsar a un miembro, con confirmación. El expulsado no puede volver a entrar.
  - El administrador puede cambiar el nombre del grupo.
  - Si el administrador sale o borra su cuenta, el grupo pasa al miembro más antiguo.
  - Un grupo sin miembros se borra.
- **Seguridad.**
  - Solo los miembros ven el grupo, sus miembros y su ranking.
  - Los intentos de unirse con un código que no existe están limitados, para que no se puedan adivinar códigos.
- **Privacidad.**
  - El nombre del grupo, los nombres de sus miembros y la pertenencia son datos nuevos que solo ven los miembros del grupo.
  - Las respuestas del día se comparten con los miembros que ya han jugado.
  - Todo se borra con la cuenta.
  - La política lo explica.

**Fuera de alcance:**
- Cambiar el código de un grupo.
- Grupos públicos o buscables.
- Chat o comentarios.
- Ver respuestas de días anteriores.
- Palmarés y campeones de periodos pasados.
- Transferir la administración a mano.
- Varios administradores.

## Capabilities

### New Capabilities

- `player-groups`: grupos de jugadores, que comprende crear, unirse por código o enlace, nombre por grupo, límites, salir, expulsar, administración del grupo y ver las respuestas del día de los miembros.

### Modified Capabilities

- `leaderboard`: el ranking de cada grupo, con los mismos periodos y reglas que el global, solo para sus miembros y con su nombre en el grupo. Requiere `ranking-global` archivado.
- `player-account`:
  - la identidad anónima también se crea al pulsar "Continuar" en una invitación a un grupo;
  - el borrado de datos incluye los grupos.
- `privacy-compliance`:
  - los datos mínimos incluyen los grupos y los nombres en ellos;
  - la política explica quién los ve y que las respuestas del día se comparten en el grupo.
- `platform-security`:
  - funciones nuevas para `authenticated`;
  - los datos de un grupo solo son accesibles para sus miembros;
  - límite de intentos de unirse con códigos que no existen.
- `home-navigation`: `/grupos` y la pantalla de cada grupo muestran el botón "Inicio".

## Impact

- **Supabase:**
  - migración nueva con las tablas `groups`, `group_members`, `group_bans` y la de intentos fallidos de unirse;
  - el trigger que pasa la administración y borra los grupos vacíos;
  - las RPC de grupos, del ranking del grupo y de las respuestas de los miembros, apoyadas en `private.leaderboard` y en la validación de nombres de `ranking-global`;
  - tests pgTAP nuevos y `api_surface_test.sql` actualizado.
- **Frontend:**
  - páginas nuevas `src/pages/GroupsPage.tsx`, `GroupPage.tsx` y `JoinGroupPage.tsx`, con sus rutas en `src/App.tsx` y el enlace "Grupos" en el pie;
  - la tabla de clasificación de `RankingPage` pasa a un componente compartido;
  - llamadas nuevas en `GameApi` y su doble;
  - `src/pages/PrivacyPage.tsx`.
- **E2E:** un test de crear un grupo, unirse con el enlace desde otra identidad, ver el ranking y ver las respuestas tras jugar.
- **Documentación:** `PRODUCT.md` deja de listar los grupos como fuera de alcance; `DESIGN.md` si aparecen patrones nuevos.
- **Externo (con confirmación del usuario):** aplicar la migración en dev y prod con `supabase db push`, después de la de `ranking-global`.
