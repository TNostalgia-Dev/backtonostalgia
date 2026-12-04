# Tasks

## 1. Contenido en un repositorio privado

- [x] 1.1 Crear el repositorio privado con `gh repo create TNostalgia-Dev/backtonostalgia-contenido --private` y clonarlo en `../backtonostalgia-contenido`. Copiar allí todos los `content/days/*.json` a `days/`, con el mismo nombre de fichero, y hacer commit y push. Verificar con `gh repo view TNostalgia-Dev/backtonostalgia-contenido --json visibility` que es `PRIVATE` y que `days/` tiene los mismos ficheros que `content/days/` (sin contar `.gitkeep`) (design.md, decisión 1)
- [x] 1.2 En `scripts/content/load.ts`, resolver la carpeta por este orden: el argumento `--dir`, `BN_CONTENT_DIR` y, por defecto, `<raíz>/../backtonostalgia-contenido/days`. Si no existe, fallar con un mensaje que nombre la ruta y la variable. Ajustar `check.ts` y `push.ts`. Añadir tests en `scripts/content/` para la resolución de la carpeta y el error. Verificar que `pnpm test -- scripts/content` pasa y que `pnpm content:check` valida todos los días desde el repo privado, con el primer día como #1
- [x] 1.3 Borrar `content/days/` (también `.gitkeep`) y añadir `/content/` a `.gitignore`. Actualizar el README (requisitos: clonar el repo privado junto a este; comandos `content:check` y `content:push`; paso 3 de "Trabajar en local") y `.env.example` (`BN_CONTENT_DIR`, opcional). Verificar con `git ls-files content` que no queda nada y con `pnpm content:check` que sigue funcionando
- [x] 1.4 En `scripts/content/schema.ts`, rechazar las respuestas (`label`) de más de 100 caracteres con un mensaje que indique el día, la pregunta y la respuesta. Añadir los casos de 100 y 101 caracteres a `scripts/content/schema.test.ts`. Verificar que pasan y que `pnpm content:check` sigue validando todo el contenido actual (la respuesta más larga tiene 43) (design.md, decisión 3)

## 2. Base de datos: permisos, límites y purga

- [x] 2.1 Crear la migración `supabase/migrations/20261205090000_endurecer_seguridad.sql`, con un comentario de cabecera que remita a este cambio. Debe:
  - retirar `EXECUTE` a `public`, `anon` y `authenticated` sobre `bn_normalize(text)`, `tier_points(public.tier)`, `challenge_date_at(timestamptz)`, `challenge_day_start(date)` y `current_challenge_date()`, y concederlo a `service_role`;
  - `alter default privileges for role postgres in schema public revoke all on tables / sequences / functions from anon, authenticated`

  (design.md, decisión 2)
- [x] 2.2 En la misma migración, redefinir `submit_answer` y `suggest_answer` con la misma firma: un texto de más de 200 caracteres devuelve `invalid` (después de las comprobaciones de cerrada y lectura) o `null` (antes de incrementar el contador), sin llamar a `bn_normalize`. Añadir casos de 200 y 201 caracteres a `supabase/tests/submit_answer_test.sql` y `suggest_answer_test.sql` (design.md, decisión 3)
- [x] 2.3 En la misma migración, activar `pg_cron`, crear `private.purge_inactive_anonymous_users()` (con `private.bn_now()`, devuelve cuántos borra) y programarla con `cron.schedule('purge-inactive-anonymous-users', '30 3 * * *', ...)`. Crear `supabase/tests/purge_anonymous_test.sql` con estos casos, fijando `bn.now`:
  - se borra un anónimo creado hace 366 días sin partidas;
  - se borra un anónimo creado hace 400 días con su última partida hace 366, y con él sus partidas, intentos y respuestas;
  - no se borra un anónimo con una partida hace 364 días;
  - no se borra un anónimo creado hace 300 días;
  - no se borra un usuario con email que lleva 400 días sin jugar;
  - el trabajo existe en `cron.job`

  (design.md, decisión 7)
- [x] 2.4 Crear `supabase/tests/api_surface_test.sql`, que compruebe que:
  - ninguna tabla, vista ni secuencia de `public` da privilegios a `anon` ni `authenticated`;
  - `anon` no puede ejecutar ninguna función de `public`;
  - `authenticated` solo puede ejecutar `get_today`, `start_question`, `submit_answer`, `suggest_answer`, `finish_question`, `get_day_results`, `get_my_stats` y `delete_my_account`;
  - `service_role` puede ejecutar `current_challenge_date` y `content_upsert_day`.

  Verificar que `pnpm db:test` pasa entero, con Supabase local si hay Docker o, si no, en el workflow E2E del PR
- [x] 2.5 Aplicar la migración a dev con `pnpm exec supabase db push` y regenerar los tipos con `pnpm db:types`. Verificar sin sesión, con la clave publicable de dev:
  - `curl -X POST .../rest/v1/rpc/bn_normalize -d '{"input":"x"}'` devuelve un error de permiso;
  - `.../rest/v1/rpc/current_challenge_date` también devuelve un error de permiso;
  - `git diff src/api/database.types.ts` no cambia firmas

## 3. Identidad creada al jugar

- [x] 3.1 En `src/auth/authApi.ts`:
  - añadir `restorePlayer()` (sesión guardada o `null`, sin crear nada);
  - `deleteAccount()` pasa a devolver `null` tras cerrar la sesión local, sin crear otra identidad.

  Actualizar `src/auth/authApi.test.ts`, verificando que `restorePlayer` nunca llama a `signInAnonymously` (design.md, decisión 5)
- [x] 3.2 En `src/auth/AuthProvider.tsx` y `authContext.ts`:
  - al montar, usar `restorePlayer()`; `ready` admite `player === null`;
  - exponer `ensurePlayer()`, que crea la identidad, la guarda y la devuelve;
  - `onPlayerChange(null)` pone `player` a `null`.

  Actualizar `src/test/fakeAuthApi.ts` con `restorePlayer` y un modo sin identidad. Verificar con tests de Vitest que el proveedor no crea identidad al montar y sí con `ensurePlayer()`
- [x] 3.3 Portada y `/jugar`:
  - en `HomePage`, sin identidad, mostrar "Jugar" (con `autostart`) sin llamar a `getToday`;
  - en `PlayPage`, sin identidad y con `autostart`, llamar a `ensurePlayer()` y seguir; si falla, mostrar el error de identidad con "Reintentar" y "Volver al inicio"; sin `autostart`, llevar a `/` sin crear nada.

  Tests en `HomePage.test.tsx` y `PlayPage.test.tsx`, incluido el día sin reto: con la API falsa `unavailable`, tras crear la identidad vuelve a `/` y ve el aviso. Ese estado depende del reloj del servidor, así que se comprueba solo en unit tests. Verificar que pasan
- [x] 3.4 Resto de páginas sin identidad:
  - `StatsPage` muestra la tarjeta de estado vacío sin llamar a `getMyStats`;
  - `ResultsPage` lleva a `/`;
  - `AccountPage` dice que aún no ha jugado en este navegador y no muestra "Borrar mis datos"; "Vincular email" llama antes a `ensurePlayer()`; tras borrar los datos queda sin identidad.

  Tests en `StatsPage.test.tsx`, `ResultsPage.test.tsx` y `AccountPage.test.tsx`. Verificar que `pnpm test`, `pnpm typecheck` y `pnpm lint` pasan

## 4. Enlaces de email y mensajes

- [x] 4.1 En `src/api/supabase.ts`, crear el cliente con `auth: { flowType: 'pkce' }`. En `AccountPage`, los mensajes tras enviar el enlace dicen "Ábrelo en este mismo navegador". En `authErrorMessage`, traducir `email_address_not_authorized` a "Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta.". Verificar con tests en `src/api/supabase.test.ts`, `src/auth/authApi.test.ts` y `AccountPage.test.tsx` (design.md, decisión 6)
- [x] 4.2 Crear `e2e/auth-links.spec.ts` contra Supabase local, leyendo los emails de la API de Mailpit (design.md, decisión 9):
  - vincular el email en el mismo navegador -> `/cuenta` muestra "Tu cuenta está vinculada a <email>";
  - "Entrar con tu email" en un contexto nuevo y abrir el enlace allí -> muestra el email;
  - el enlace abierto en un tercer contexto -> `/cuenta` no muestra el email.

  En `.github/workflows/e2e.yml`, quitar `mailpit` de la lista `-x`. Verificar que `pnpm test:e2e` pasa, con Supabase local si hay Docker o, si no, en el workflow E2E del PR
- [x] 4.3 Revisar `e2e/day.spec.ts` y `e2e/privacy.spec.ts` para la identidad creada al jugar: la primera visita a `/` muestra "Jugar" y no crea sesión, y `/jugar` sin `autostart` lleva a `/`. Verificar en el mismo `pnpm test:e2e`

## 5. Conservación en la política de privacidad

- [x] 5.1 En `src/pages/PrivacyPage.tsx`, sección "Cuánto tiempo los guardamos": si juegas sin email, los datos se borran automáticamente tras 365 días sin jugar; con email, se conservan hasta que borres la cuenta; se mantiene la frase de los registros técnicos. Añadir el caso a `PrivacyPage.test.tsx` y verificar que pasa

## 6. Longitud máxima del campo de respuesta

- [x] 6.1 En `src/game/AnswerInput.tsx`, poner `maxLength={100}` en el campo de respuesta, sin cambiar el envío ni la sugerencia al enviar de `sugerencia-al-enviar`. Añadir a `src/game/AnswerInput.test.tsx` un caso que escriba 120 caracteres y compruebe que el campo conserva 100. Verificar que `pnpm test -- src/game/AnswerInput.test.tsx` pasa (design.md, decisión 3)

## 7. Cabeceras de seguridad

- [x] 7.1 En `vercel.json`, añadir a la regla `/(.*)` la `Content-Security-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy` de design.md (decisión 4). En `vite.config.ts`, aplicar las cabeceras de esa regla a `preview.headers`. Crear un test de Vitest que lea `vercel.json` y compruebe:
  - cada cabecera;
  - `frame-ancestors 'none'`;
  - que `connect-src` incluye `https://smoujflatfseziqygvex.supabase.co` y `https://rpgbezszwcavivasyhui.supabase.co`.

  Verificar que pasa y que `curl -sI http://localhost:4173/` con `pnpm build && pnpm preview` en marcha muestra las cabeceras

## 8. CI

- [x] 8.1 En `.github/workflows/deploy.yml`, mover `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` del `env` del workflow al `env` de cada paso que los usa (`VERCEL_CLI` puede quedarse en el del workflow). Verificar leyendo el fichero que ni el checkout, ni la acción `setup`, ni `pnpm install` tienen esas variables (design.md, decisión 8)
- [x] 8.2 Fijar por SHA (resuelto con `gh api repos/<owner>/<repo>/git/ref/tags/<tag>`) cada `uses:` externo de `.github/workflows/*.yml` y `.github/actions/setup/action.yml`, con la etiqueta en un comentario. Fijar en versión exacta:
  - `VERCEL_CLI`, a la última 68.x;
  - `sonarqube:community`, en `sonarqube.yml` y `docker-compose.sonar.yml`;
  - `sonarsource/sonar-scanner-cli`, en `scripts/sonar-scan.sh`.

  Verificar con `grep -rn "uses:" .github` que todas las acciones externas apuntan a un SHA de 40 caracteres
- [ ] 8.3 Crear `.github/dependabot.yml` con `npm` y `github-actions`, semanal, agrupando las actualizaciones menores y de parche. Verificar que GitHub lo acepta: en el PR, la pestaña de Dependabot no muestra errores de configuración, o `gh api repos/TNostalgia-Dev/backtonostalgia/dependabot/alerts` responde sin error de configuración

## 9. Verificación en el navegador (dev)

- [x] 9.1 Con playwright-cli (skill verificar-en-navegador), en un contexto limpio contra la app de desarrollo:
  - abrir `/` -> se ve el botón "Jugar" en la portada, `localStorage` no tiene ninguna clave `sb-*-auth-token` y no ha habido ninguna petición a `/auth/v1/signup`;
  - abrir `/estadisticas` -> se ve la tarjeta de estado vacío;
  - abrir `/cuenta` -> no se ve el botón "Borrar mis datos";
  - abrir `/resultados` -> la ruta es `/` y se ve el encabezado "El reto de hoy";
  - en todo ese recorrido sigue sin haber clave de sesión
- [x] 9.2 Con playwright-cli, desde la portada sin identidad:
  - pulsar "Jugar" -> empieza la fase de lectura de la pregunta 1 y `localStorage` tiene la clave de sesión;
  - volver a `/` -> se ve "Seguir jugando";
  - en `/cuenta`, pulsar "Borrar mis datos" y confirmar -> la ruta es `/`, se ve "Jugar" y ya no hay clave de sesión
- [x] 9.3 Con playwright-cli, en un contexto limpio, abrir `/cuenta` y vincular un email de prueba fuera del equipo (`e2e-<uuid>@example.com`) -> se ve "Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta." Dev usa el SMTP por defecto, que rechaza esas direcciones

  **Sin verificar, por decisión del usuario (2026-12-04):** la vinculación por email se eliminará más adelante y no se toca. Al probarla, Supabase dev rechazó `example.com` con `email_address_invalid` (el usuario ve "Ese email no es válido."), no con `email_address_not_authorized`. El mensaje nuevo queda cubierto por los tests unitarios de `authErrorMessage` y `AccountPage`.
- [x] 9.4 Con `pnpm build && pnpm preview` (Supabase dev), con playwright-cli en `http://localhost:4173`:
  - pulsar "Jugar", enviar una respuesta y "Terminar" la pregunta;
  - `console error` no muestra ningún mensaje de "Content Security Policy";
  - guardar una captura en el scratchpad

## 10. Despliegue e integración

- [x] 10.1 Con confirmación del usuario y Claude in Chrome, en el dashboard de Supabase dev (Authentication → URL Configuration), cambiar `https://*-tnostalgia-dev.vercel.app/**` por `https://backtonostalgia-*-tnostalgia-dev.vercel.app/**`. Verificar que la lista muestra la URL nueva y conserva `http://localhost:5173/**`
- [x] 10.2 Con la rama en un PR (con confirmación del usuario), verificar que pasan todos los workflows (Build, Lint, Format, Test, E2E y SonarQube). En la URL del preview que comenta el workflow Deploy, comprobar con `curl -sI` que están las cabeceras y, con playwright-cli, que la portada carga sin violaciones de la CSP en la consola
- [x] 10.3 Con confirmación del usuario, aplicar la migración a prod: `supabase link --project-ref rpgbezszwcavivasyhui`, `supabase db push` y volver a enlazar con dev (`smoujflatfseziqygvex`). Verificar con la clave publicable de prod que `rpc/bn_normalize` y `rpc/current_challenge_date` sin sesión devuelven un error de permiso y que `select jobname from cron.job` incluye `purge-inactive-anonymous-users`
- [ ] 10.4 Tras fusionar, en `https://backtonostalgia.vercel.app`: `curl -sI` muestra las cabeceras nuevas y, con playwright-cli en un contexto limpio, la portada muestra "Jugar" sin crear sesión y sin violaciones de la CSP en la consola

## Workflow follow-up

- El usuario regenera el contenido de los días sin jugar (desde el 2026-12-05) en el repo privado y lo carga con `pnpm content:push`.
- Archivar el cambio cuando esté desplegado en prod.
