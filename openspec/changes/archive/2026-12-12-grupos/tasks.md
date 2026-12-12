# Tasks

## 1. Base de datos: grupos y miembros

- [x] 1.1 Comprobar que `ranking-global` está archivado y su migración aplicada en local (`openspec list --specs` incluye `leaderboard`, y `pnpm db:reset` aplica `*_ranking_global.sql`). Verificación: `openspec validate grupos --strict` en verde y `pnpm db:test` en verde antes de empezar.
- [x] 1.2 Migración nueva `supabase/migrations/<fecha>_grupos.sql` con `groups`, `group_members`, `group_bans` y `group_join_failures`, sus índices, RLS sin políticas y sin privilegios para `anon` ni `authenticated` (design.md, decisión 1). Si `ranking-global` no dejó `private.check_display_name`, extraerla de `set_username` sin cambiar su comportamiento. Verificación: test pgTAP nuevo `supabase/tests/groups_schema_test.sql` que comprueba la unicidad de `nickname_key` por grupo ("Lucía" y "lucia" chocan en un grupo y no en dos distintos), un solo administrador por grupo, el formato del código y que borrar un usuario borra sus pertenencias y expulsiones. `username_test.sql` sigue en verde.
- [x] 1.3 Trigger `private.on_group_member_deleted` (design.md, decisión 2). Verificación: casos en `groups_schema_test.sql`:
  - el administrador sale y lo sustituye el miembro con menor `joined_at`;
  - el administrador borra su cuenta (borrado de `auth.users`) y pasa lo mismo;
  - sale el último miembro y el grupo se borra;
  - borrar un grupo no falla por el trigger.
  - `pnpm db:test` en verde.
- [x] 1.4 Generación y normalización de códigos en el servidor (design.md, decisión 3) y `create_group`, `get_my_groups`, `get_group`, `set_group_nickname`, `rename_group`, `leave_group` y `expel_member` (decisión 4), con sus permisos. Verificación: test pgTAP nuevo `supabase/tests/groups_test.sql` con:
  - crear (código válido de 6 letras sin I, L ni O; el creador es administrador; nombre de grupo no válido; límite de 5 grupos);
  - `get_group` de un grupo ajeno devuelve `not_a_member`;
  - cambiar el nombre en el grupo (válido, ocupado, independiente del nombre global);
  - renombrar y expulsar como administrador y como miembro (`forbidden`);
  - expulsar deja la expulsión registrada;
  - salir.
  - `pnpm db:test` en verde.
- [x] 1.5 `find_group` y `join_group`, con el límite de 10 fallos por hora y cuenta, el límite de 50 miembros con bloqueo del grupo, las expulsiones y la limpieza de fallos antiguos (design.md, decisiones 3 y 4). Verificación: casos en `groups_test.sql`:
  - código con otro formato ("abc def");
  - código de más de 20 caracteres sin contar como fallo;
  - `not_found`, `member`, `banned`, `full` con 50 miembros, `group_limit` y `taken`;
  - tras 10 fallos un código válido da `too_many`, y pasada la hora (fijando `bn.now`) vuelve a funcionar.
  - El límite depende del reloj del servidor, así que solo se verifica con pgTAP.
- [x] 1.6 Actualizar `supabase/tests/api_surface_test.sql` con las funciones nuevas de la spec `platform-security`. Verificación: `pnpm db:test` en verde y `anon` sigue sin poder ejecutar nada.

## 2. Base de datos: ranking del grupo y respuestas

- [x] 2.1 `get_group_ranking(p_group_id, p_period)` sobre `private.leaderboard` con los miembros y su nombre en el grupo, generalizando `private.leaderboard` si hace falta (design.md, decisión 5). Verificación: casos en un test pgTAP nuevo `supabase/tests/group_ranking_test.sql`:
  - solo aparecen los miembros, con su nombre en el grupo;
  - un miembro sin nombre global aparece;
  - el historial anterior a entrar cuenta;
  - un expulsado o quien sale desaparece;
  - empates 1, 1, 3;
  - un no miembro recibe `not_a_member`.
  - `leaderboard_test.sql` sigue en verde.
- [x] 2.2 `get_member_answers(p_group_id, p_member_id)` (design.md, decisión 6), reutilizando el cálculo de `get_day_results`. Verificación: casos en `group_ranking_test.sql`, con la hora fijada con `bn.now`:
  - quien no ha terminado hoy recibe `locked` y ninguna respuesta;
  - quien ha terminado ve las respuestas de otro miembro que ha terminado, con `label`, `tier` y `points` por pregunta;
  - un miembro que no ha terminado da `not_played`;
  - un `p_member_id` de otro grupo da error;
  - a las 09:00 del día siguiente ya no se ven las del día anterior.
  - El cambio de día depende del reloj del servidor, así que solo se verifica con pgTAP.

## 3. Cliente: API y código de grupo

- [x] 3.1 `src/domain/groupCode.ts`: alfabeto, normalización y formato `ABC-DEF` mientras se escribe. Verificación: tests de Vitest con minúsculas, espacios, guiones, letras excluidas y longitudes incorrectas, y un test que comprueba que el alfabeto coincide con el `check` de la migración.
- [x] 3.2 Llamadas de grupos en `src/game/types.ts`, `src/game/gameApi.ts` y el doble `src/test/fakeGameApi.ts`, mensajes por `status` y `src/api/database.types.ts` regenerado desde Supabase local. Verificación: tests de `gameApi.test.ts` con el nombre y los parámetros de cada RPC. `pnpm typecheck` y `pnpm test` en verde.

## 4. Pantallas de grupos

- [x] 4.1 Extraer la tabla de `RankingPage` a `src/components/Leaderboard.tsx`, con filas expandibles opcionales (design.md, decisión 7). Verificación: `RankingPage.test.tsx` sigue en verde sin cambios de comportamiento, más tests del componente para la fila expandible (`aria-expanded`).
- [x] 4.2 `src/pages/GroupsPage.tsx`, ruta `/grupos` y enlace "Grupos" en el pie. Verificación: tests de `GroupsPage.test.tsx` para cada escenario de la spec `player-groups` que se puede probar con el doble:
  - con y sin grupos, y sin identidad sin llamar a la API;
  - crear (válido, nombre de grupo no válido, sexto grupo);
  - "Unirse a un grupo" con el código formateado lleva a `/grupos/unirse/<código>`.
- [x] 4.3 `src/pages/JoinGroupPage.tsx` y ruta `/grupos/unirse/:code`. Verificación: tests de `JoinGroupPage.test.tsx`:
  - sin identidad no llama a la API ni crea la identidad hasta pulsar "Continuar";
  - "Continuar" crea la identidad y muestra el nombre del grupo;
  - ya miembro lleva al grupo;
  - `not_found`, `banned`, `full`, `group_limit`, `too_many` y `taken` muestran su mensaje;
  - entrar lleva a la pantalla del grupo.
- [x] 4.4 `src/pages/GroupPage.tsx` y ruta `/grupos/:groupId`. Verificación: tests de `GroupPage.test.tsx`:
  - título con el nombre del grupo;
  - "Invitar" con compartir nativo y con "Enlace copiado";
  - ranking por periodos;
  - en "Hoy", tocar a un miembro muestra sus respuestas o "Termina el reto de hoy para ver sus respuestas.";
  - en "Semana" las filas no se expanden;
  - cambiar el nombre en el grupo;
  - "Expulsar" y "Cambiar nombre del grupo" solo para el administrador, con confirmación;
  - "Salir del grupo" con confirmación lleva a `/grupos`;
  - un no miembro va a `/grupos`;
  - skeleton y error con "Reintentar".
  - Además, un test de `Layout` con el botón "Inicio" en las tres rutas nuevas.
- [x] 4.5 Revisar que las pantallas siguen `DESIGN.md` y documentar en él los patrones nuevos (código del grupo, filas expandibles, lista de miembros). Verificación: `DESIGN.md` los describe, o las pantallas solo usan componentes ya documentados.

## 5. Privacidad y documentación de producto

- [x] 5.1 `src/pages/PrivacyPage.tsx`: los grupos en "Qué datos tratamos" (quién ve el nombre en el grupo, los puntos y las respuestas del día, y el registro de expulsiones), en la finalidad y en el plazo de conservación. Actualizar la fecha. Verificación: test de `PrivacyPage.test.tsx` que busca esos textos.
- [x] 5.2 `PRODUCT.md`: quitar los grupos de "Fuera de alcance" y describirlos en "Capabilities and Constraints". Verificación: `PRODUCT.md` describe los grupos y ya no los lista como fuera de alcance.

## 6. Integración

- [x] 6.1 Test E2E nuevo `e2e/groups.spec.ts` contra Supabase local, con dos contextos (A y B):
  - A juega el reto de la fixture, crea "Curro" como "El Jefe" y copia el enlace;
  - B abre el enlace sin identidad, pulsa "Continuar", entra como "Lucía" y, en "Hoy", al tocar a "El Jefe" ve "Termina el reto de hoy para ver sus respuestas.";
  - B juega el reto y ya ve las respuestas de "El Jefe";
  - A expulsa a "Lucía" y B, al reabrir el enlace, ve "No puedes entrar en este grupo.".
  - Verificación: `pnpm test:e2e` en verde.
- [x] 6.2 Comprobaciones generales. Verificación: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm db:test` y `pnpm test:e2e` en verde.
- [x] 6.3 Con la confirmación del usuario, aplicar la migración en Supabase dev con `supabase db push`, después de la de `ranking-global`. Verificación: `get_my_groups()` responde desde la app de desarrollo sin error. La migración en prod queda para cuando el usuario lo pida.
- [x] 6.4 Comprobar en el navegador con playwright-cli (skill verificar-en-navegador), contra `pnpm dev` y Supabase dev, solo como jugador anónimo por la interfaz y con dos contextos aislados. Verificación, con evidencia (ruta, texto y captura):
  - en el contexto A, sin haber jugado, abrir `/grupos` → se ve "Unirse a un grupo" y no "Crear grupo";
  - A juega el reto de hoy, abre `/grupos`, crea un grupo de prueba con un nombre único → la ruta es `/grupos/<id>` y se ve el código con formato `ABC-DEF` y el botón "Invitar";
  - en el contexto B, abrir `/grupos/unirse/<código>` → se ve "Te han invitado a un grupo de Back to Nostalgia." y "Continuar";
  - pulsar "Continuar", escribir un nombre y pulsar "Entrar en el grupo" → se ve la pantalla del grupo con los dos miembros;
  - en B, pestaña "Hoy", tocar al miembro de A → se ve "Termina el reto de hoy para ver sus respuestas.";
  - en A, "Salir del grupo" y confirmar → la ruta es `/grupos` y B pasa a ser administrador (en B se ve "Cambiar nombre del grupo");
  - en B, "Salir del grupo" y confirmar → el grupo de prueba se borra y su enlace da "No hay ningún grupo con ese código.";
  - en una pantalla de 360 px, la pantalla del grupo muestra el botón "Inicio", las pestañas y el código sin desbordar.

## Workflow follow-up

- Con la confirmación del usuario, aplicar la migración en prod con `supabase db push` y desplegar el frontend después.
- Archivar el cambio cuando esté revisado y desplegado.
