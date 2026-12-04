# Design

## Context

Ver `proposal.md` (Why) para el resultado de la revisión. Estado actual relevante:

- **Base de datos.**
  - Las tablas de `public` tienen `revoke all` para `anon` y `authenticated`, más RLS sin políticas.
  - Las RPC del juego son `security definer` con `search_path = ''`.
  - Las funciones auxiliares de `public` (`bn_normalize`, `tier_points`, `challenge_date_at`, `challenge_day_start`, `current_challenge_date`) conservan el `EXECUTE` que Postgres concede a `PUBLIC` y que Supabase concede a `anon` y `authenticated` con sus privilegios por defecto.
  - Las migraciones se aplican a mano con `supabase db push`, a dev (enlazado) y después a prod.
- **Contenido.**
  - `scripts/content/load.ts` lee `content/days/*.json`.
  - `validateContent` numera los días por su posición en la carpeta y exige que sean consecutivos. Por eso la carpeta tiene que tener siempre todos los días, también los ya jugados.
- **Identidad.**
  - `AuthProvider` llama a `ensurePlayer()` al montar, en cualquier ruta, y crea una cuenta anónima si no hay sesión.
  - `deleteAccount()` cierra la sesión y crea otra identidad anónima.
  - Las páginas esperan `auth.status === 'ready'` para pedir datos al servidor.
- **Auth.**
  - `createClient` sin opciones, así que usa el flujo implícito, que es el valor por defecto en JS.
  - Los enlaces de email vuelven a `/cuenta`.
- **Web.**
  - `vercel.json` solo pone `nosniff` y `Referrer-Policy`; Vercel añade HSTS.
  - El HTML compilado no tiene scripts en línea: `registerSW.js` y los módulos son ficheros propios. Las fuentes son de `@fontsource`.
- **E2E.**
  - Los tests de Playwright usan `vite` en modo dev (sin cabeceras) contra Supabase local.
  - El workflow E2E arranca Supabase sin Mailpit.

## Goals / Non-Goals

**Goals:**
- Que los permisos de la API se comprueben con tests genéricos, para que un objeto nuevo no quede abierto por descuido.
- Una sola fuente para las cabeceras HTTP, usada por Vercel y por `vite preview`.
- Que el flujo de identidad creada al jugar no cambie nada para quien ya tiene sesión guardada.

**Non-Goals:**
- Captcha, SMTP propio, reescribir el historial de git o regenerar el contenido de los días sin jugar (lo hace el usuario aparte).
- Cambiar la duración de la sesión, la rotación de tokens o los límites de Auth.
- Endurecer el proyecto de prod más allá de lo que hacen las migraciones (en prod no se toca ningún ajuste del dashboard).

## Decisions

### 1. Contenido en un repositorio privado hermano

- **Repositorio.** Se crea con `gh repo create TNostalgia-Dev/backtonostalgia-contenido --private` y se clona junto a este, en `../backtonostalgia-contenido`. Los JSON van en `days/`, con todos los días actuales (también los ya jugados) y el mismo nombre de fichero.
- **Carpeta que leen los scripts.** `load.ts` resuelve la carpeta así:
  1. el argumento `--dir`;
  2. la variable de entorno `BN_CONTENT_DIR`;
  3. por defecto, `<raíz del repo>/../backtonostalgia-contenido/days`.

  Si la carpeta no existe, falla con un mensaje que nombra la ruta esperada y la variable.
- **Limpieza de este repo.** Se borra `content/days/` (también `.gitkeep`) y se añade `/content/` a `.gitignore`, para que no vuelva a subirse por error. `src/content/` no se toca.
- **Documentación.** El README y `.env.example` explican cómo clonar el repo privado y la variable.
- **Alternativas descartadas:**
  - *Hacer privado este repo*: los minutos de Actions de un repo privado son limitados, y E2E y SonarQube gastan bastantes.
  - *Cifrar con sops o age*: cada edición necesitaría la clave.
  - *Guardar solo los días futuros*: rompería la numeración (decisión basada en `validateContent`).

### 2. Permisos: revocar lo existente, cerrar los privilegios por defecto y vigilarlo con tests

La migración nueva:

- `revoke execute on function public.bn_normalize(text), public.tier_points(public.tier), public.challenge_date_at(timestamptz), public.challenge_day_start(date), public.current_challenge_date() from public, anon, authenticated;` y `grant execute ... to service_role`.
  - El E2E llama a `current_challenge_date` con la clave secreta.
  - Las RPC que usan estas funciones son `security definer` y propiedad de `postgres`, que siempre puede ejecutarlas. La columna generada de `answers` solo se escribe desde `content_upsert_day` o como `postgres`.
- `alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;` y lo mismo para `sequences` y `functions`. Esto quita los privilegios que Supabase concede por esquema.
- **El `EXECUTE` global de `PUBLIC` para funciones no se toca.** Un `alter default privileges` por esquema no puede quitar un privilegio global, y quitarlo de forma global afectaría a las funciones de extensiones que se crean después, como `pgtap` en los tests, que se ejecutan como `authenticated`.
- **Consecuencia:** cada migración que cree una función en `public` sigue teniendo que hacer `revoke ... from public`. Lo garantiza un test nuevo, `supabase/tests/api_surface_test.sql`:
  - ninguna tabla, vista ni secuencia de `public` da privilegios a `anon` ni `authenticated` (`has_table_privilege`, `has_sequence_privilege`);
  - todas las tablas de `public` tienen RLS (ya existe en `rls_test.sql`; se deja allí);
  - `anon` no puede ejecutar ninguna función de `public` (`has_function_privilege`, que tiene en cuenta `PUBLIC`);
  - `authenticated` solo puede ejecutar las 8 RPC del juego.
- **Alternativas descartadas:**
  - *Event trigger que revoque en cada `create function`*: es demasiado mágico para el beneficio.
  - *Pasar las funciones auxiliares a `private`*: obliga a reescribir todas las RPC y la columna generada.

### 3. Límite de tamaño antes de normalizar

`submit_answer` y `suggest_answer` se redefinen (`create or replace`) con la misma firma y comprueban `char_length(coalesce(p_text, '')) > 200` antes de llamar a `bn_normalize`:

- `submit_answer` devuelve `invalid` después de las comprobaciones de estado (cerrada o en lectura) y antes de buscar en la lista;
- `suggest_answer` devuelve `null` antes de incrementar el contador.

Se elige 200 caracteres en bruto: deja margen sobre el máximo normalizado de 100 de `submit_answer` y el de 50 de `suggest_answer`, que se mantienen.

Desde `sugerencia-al-enviar`, el cliente solo pide la sugerencia después de un envío `invalid`, con el mismo texto enviado. El servidor no lo exige, así que el límite se aplica igual en las dos RPC.

El campo de respuesta (`src/game/AnswerInput.tsx`) no tiene límite. Se le pone `maxLength={100}`, el mismo máximo que acepta `submit_answer`: un jugador normal nunca llega a los 200, y no tiene sentido dejarle escribir algo que el servidor no puede aceptar.

Por la misma razón, la validación del contenido (`scripts/content/schema.ts`) rechaza las etiquetas de más de 100 caracteres. Hoy no tienen límite; la más larga tiene 43.

### 4. Cabeceras en `vercel.json`, reutilizadas por `vite preview`

`vercel.json` añade a la regla `/(.*)`:

- `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://smoujflatfseziqygvex.supabase.co https://rpgbezszwcavivasyhui.supabase.co; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`.
  - Lleva los dos proyectos porque el mismo `vercel.json` sirve a los previews (dev) y a producción.
  - React aplica `style={...}` mediante CSSOM, que `style-src 'self'` no bloquea.
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=(), payment=(), usb=()`. Se dejan `web-share` y `clipboard-write`, que usa Compartir.
- `Cross-Origin-Opener-Policy: same-origin`.

`vite.config.ts` lee las cabeceras de la regla `/(.*)` de `vercel.json` y las pone en `preview.headers`, así `pnpm build && pnpm preview` sirve la app con la misma política. No se aplican a `vite dev`: el preámbulo de React Refresh es un script en línea.

Un test de Vitest comprueba que `vercel.json` tiene las cabeceras y que `connect-src` incluye los dos proyectos.

- *Alternativa*: poner la CSP en una `<meta>` del HTML. Se descarta porque `frame-ancestors` no funciona en `<meta>`.

### 5. Identidad creada al jugar

- **`AuthApi`:**
  - `restorePlayer(): Promise<Player | null>` lee la sesión guardada sin crear nada;
  - `ensurePlayer()` restaura o crea (como ahora);
  - `deleteAccount()` cierra la sesión local y devuelve `null`, sin crear otra identidad.
- **`AuthProvider`:**
  - al montar llama a `restorePlayer()`; el estado `ready` admite `player === null`;
  - expone `ensurePlayer()` en el contexto, que crea la identidad, la guarda en el estado y la devuelve;
  - con `onPlayerChange(null)` (cierre de sesión) se pone `player` a `null`.
- **Páginas con `player === null`:**
  - *Portada*: muestra "Jugar" (con `autostart`) sin llamar a `getToday`.
  - *`/jugar`*: con `autostart` llama a `ensurePlayer()`; si falla, muestra el error de identidad que ya existe. Sin `autostart`, lleva a la portada sin crear nada. Después sigue el flujo de siempre: si hoy no hay reto, `useGameMachine` ya lleva a la portada, que ahora sí tiene identidad y muestra el aviso.
  - *`/estadisticas`*: la tarjeta de estado vacío, sin llamar a `getMyStats`.
  - *`/resultados`*: lleva a la portada, igual que sin reto completado.
  - *`/cuenta`*: el texto de identidad dice que aún no ha jugado en este navegador y no muestra "Borrar mis datos". "Vincular email" llama antes a `ensurePlayer()`. "Entrar con tu email" no necesita identidad.
- **Dobles de test:** `fakeAuthApi` gana `restorePlayer` y un modo "sin identidad".
- *Alternativa*: una RPC pública con el estado del día. El usuario eligió no hacerla: un visitante sin identidad ve "Jugar" y, un día sin reto, el aviso le aparece al volver a la portada.

### 6. PKCE

`createClient(url, key, { auth: { flowType: 'pkce' } })`. supabase-js guarda el verificador en `localStorage` y, con `detectSessionInUrl` (activado por defecto), canjea el `?code=` al volver a `/cuenta`.

Los textos de "Tu cuenta" pasan a decir "Ábrelo en este mismo navegador". `authErrorMessage` traduce `email_address_not_authorized` al mensaje de la spec.

### 7. Purga de anónimos con `pg_cron`

- **Extensión.** La migración hace `create extension if not exists pg_cron with schema pg_catalog;`, como indica la documentación de Supabase.
- **Función `private.purge_inactive_anonymous_users()`** (propiedad de `postgres`). Hace `delete from auth.users` de los usuarios con `is_anonymous` cuyo `created_at` es anterior a `private.bn_now() - interval '365 days'` y que no tienen ninguna `plays` con `started_at` en ese plazo, y devuelve cuántos ha borrado.
  - El `on delete cascade` arrastra partidas, intentos y respuestas.
  - Usa `bn_now()` para que pgTAP pueda fijar la hora.
- **Programación.** `select cron.schedule('purge-inactive-anonymous-users', '30 3 * * *', $$select private.purge_inactive_anonymous_users()$$);`, a las 03:30 UTC, lejos del cambio de día de las 09:00 de Madrid. `cron.schedule` con el mismo nombre actualiza el trabajo, así que la migración es idempotente.
- **Política de privacidad.** Se actualiza la sección "Cuánto tiempo los guardamos".

### 8. CI

- **`deploy.yml`:** los secretos pasan del `env` del workflow al `env` de cada paso que los usa (comprobación, `vercel pull`, `build` y `deploy`).
- **Versiones fijadas:**
  - todas las `uses:` externas (`actions/checkout`, `pnpm/action-setup`, `actions/setup-node`, `actions/github-script`, `actions/upload-artifact`) se fijan al SHA de su etiqueta actual, con la etiqueta en un comentario;
  - `VERCEL_CLI` pasa a una versión exacta (la última 68.x);
  - `sonarqube:community` (workflow y `docker-compose.sonar.yml`) y `sonarsource/sonar-scanner-cli` (`scripts/sonar-scan.sh`) pasan a etiquetas de versión exactas.
- **`.github/dependabot.yml`:** ecosistemas `npm` y `github-actions`, semanal, con las actualizaciones menores y de parche agrupadas en un PR. Las de seguridad van aparte, que es lo que hace Dependabot por defecto.
- **E2E:** el workflow deja de excluir `mailpit`, para el test de enlaces.

### 9. Test E2E de enlaces de email

`e2e/auth-links.spec.ts`, contra Supabase local, lee los emails de la API de Mailpit (`http://127.0.0.1:54324/api/v1/messages`):

1. Un jugador anónimo juega, vincula un email desde `/cuenta`, abre el enlace en la misma página y ve "Tu cuenta está vinculada a…".
2. En un contexto nuevo pide "Entrar con tu email" con ese email, abre el enlace y ve el email vinculado.
3. El mismo tipo de enlace abierto en un tercer contexto no deja sesión: `/cuenta` no muestra el email.

Cada test usa un email único (`e2e-<uuid>@example.com`).

## Risks / Trade-offs

- **[El enlace de vincular email abierto en otro dispositivo deja de completar la sesión con PKCE]** → El texto de la UI pide abrirlo en el mismo navegador. El E2E cubre el caso del mismo navegador. Si el usuario lo necesita entre dispositivos, se puede volver al flujo implícito solo para `updateUser` en un cambio aparte.
- **[Una CSP demasiado estricta rompe algo que solo aparece en producción]** → Se comprueba con `pnpm preview` y una partida completa, y después en el preview de Vercel con `curl -I` antes de fusionar.
- **[Al borrar anónimos cambian los porcentajes de días pasados]** → Asumido: es un efecto de la purga, que solo afecta a jugadores inactivos un año.
- **[Una migración futura crea una función en `public` sin `revoke ... from public`]** → El test `api_surface_test.sql` falla en CI.
- **[`pg_cron` no está disponible o falla en el `db push` a prod]** → Se aplica primero a dev. Si falla, se activa la extensión desde el dashboard y se repite el `db push`.
- **[Los visitantes sin identidad ya no ven "Hoy no hay reto" en la portada]** → Elección del usuario. Al pulsar "Jugar" vuelven a la portada con el aviso.
- **[El contenido ya publicado en el historial sigue visible]** → Fuera de alcance. El usuario regenera los días sin jugar.
- **[Alguien clona sin el repo privado y `content:check` falla]** → El mensaje de error explica qué clonar y la variable que hay que poner.

## Migration Plan

1. **Contenido:** crear el repo privado, copiar los JSON, hacer commit y push allí, y comprobar `pnpm content:check` contra él. Solo después se borran de este repo.
2. **Base de datos:** migración y tests pgTAP en local o CI; `supabase db push` a dev y `pnpm db:types`.
3. **Código y CI** en una rama, con PR y CI en verde. Comprobaciones en el navegador contra dev y con `pnpm preview`; cabeceras del preview de Vercel con `curl -I`.
4. **Dashboard de dev:** cambiar la URL de redirección, con confirmación del usuario y Claude in Chrome.
5. **Prod:** con confirmación del usuario, `supabase link --project-ref rpgbezszwcavivasyhui`, `supabase db push` y volver a enlazar con dev. La migración es compatible con el cliente actual, así que puede ir antes o después del despliegue. Al fusionar el PR se despliega el frontend.
6. **Comprobación final en prod:** cabeceras con `curl -I`, sondas de la API sin sesión (`bn_normalize` → 401/42501) y una visita a la portada.

**Rollback:** el frontend se revierte con un PR. Las migraciones van siempre hacia delante: un problema se corrige con otra migración, por ejemplo volviendo a conceder un permiso o desprogramando el trabajo con `cron.unschedule`.
