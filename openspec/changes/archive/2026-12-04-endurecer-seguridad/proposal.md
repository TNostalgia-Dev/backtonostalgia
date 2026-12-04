# Proposal

## Why

La revisión de seguridad del 2026-12-04 encontró un fallo grave y varios menores:

- **Contenido publicado.** El repositorio es público y `content/days/*.json` contiene las respuestas, su rareza y la Reliquia de los días que aún no se han jugado (hasta el 2026-12-27). Cualquiera puede sacar la puntuación máxima leyendo GitHub, sin tocar la API.
- **Función cara y abierta.** `bn_normalize` se puede ejecutar sin sesión y con textos de varios MB: unos 2,5 s de CPU de la base de datos por petición, solo con la clave pública.
- **Defensas que faltan:**
  - no hay cabeceras de seguridad (CSP, `frame-ancestors`), y la sesión vive en `localStorage`;
  - se crea un usuario anónimo en cada visita, también la de los robots, y nunca se borra;
  - los enlaces de email usan el flujo implícito, con los tokens en la URL;
  - el CI expone `VERCEL_TOKEN` a todos los pasos y no fija las versiones de sus dependencias;
  - la redirección de Auth en dev admite dominios de terceros.

## What Changes

- **Contenido fuera del repo público.**
  - Los JSON de todos los días, también los ya jugados, pasan a un repositorio privado aparte (`TNostalgia-Dev/backtonostalgia-contenido`).
  - `content:check` y `content:push` leen esa carpeta (variable `BN_CONTENT_DIR`; por defecto, el clon hermano `../backtonostalgia-contenido/days`).
  - Se quita `content/days/` de este repo y se ignora en git. No se reescribe el historial: el usuario regenerará aparte el contenido de los días sin jugar.
- **Superficie mínima de la API.**
  - Se retira el permiso de ejecución a `anon` y `authenticated` sobre las funciones auxiliares `bn_normalize`, `tier_points`, `challenge_date_at`, `challenge_day_start` y `current_challenge_date`.
  - Los privilegios por defecto del esquema `public` dejan de exponer tablas y funciones nuevas.
  - Tests pgTAP genéricos que lo comprueban.
- **Límite de tamaño antes de procesar.**
  - `submit_answer` y `suggest_answer` descartan los textos de más de 200 caracteres antes de normalizarlos.
  - El campo de respuesta admite como mucho 100 caracteres, lo que acepta el servidor.
  - La validación del contenido rechaza respuestas de más de 100 caracteres, porque el servidor no podría aceptarlas.
- **Cabeceras HTTP.** CSP solo con el propio dominio y los dos proyectos de Supabase, `frame-ancestors 'none'`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`. Las aplica también `vite preview`, para poder comprobarlas en local.
- **Identidad anónima al jugar.**
  - La cuenta anónima se crea al pulsar "Jugar" o al vincular un email, no al abrir cualquier página.
  - Sin identidad guardada, la portada muestra "Jugar" sin consultar el servidor; Estadísticas muestra su estado vacío y Resultados lleva a la portada.
- **Enlaces de email con PKCE.** Solo inician sesión en el navegador que los pidió.
- **Mensaje claro para emails no disponibles.** Prod usa el SMTP por defecto de Supabase, que solo envía al equipo y rechaza las demás direcciones con `email_address_not_authorized`. El jugador verá un mensaje que lo explica.
- **Conservación.**
  - Un trabajo diario (`pg_cron`) borra las identidades anónimas sin partidas en los últimos 365 días.
  - La política de privacidad lo explica.
- **CI.**
  - `VERCEL_TOKEN` solo en los pasos que lo usan.
  - Actions fijadas por SHA, y versiones exactas de la CLI de Vercel y de la imagen de SonarQube.
  - Dependabot para npm y GitHub Actions.
- **Auth de dev.** La URL de redirección `https://*-tnostalgia-dev.vercel.app/**` pasa a `https://backtonostalgia-*-tnostalgia-dev.vercel.app/**`. Es un ajuste del dashboard y se hace con confirmación del usuario.

**Fuera de alcance (riesgos asumidos):**

- captcha: Turnstile cargaría un recurso de Cloudflare, en contra de privacy-compliance;
- SMTP propio: no hay dominio;
- trampas con varias cuentas;
- saber si un email tiene cuenta;
- reescribir el historial de git.

## Capabilities

### New Capabilities

- `platform-security`:
  - confidencialidad del contenido de los días no jugados;
  - superficie mínima de la API para `anon` y `authenticated`;
  - límite de tamaño de las entradas;
  - cabeceras de seguridad HTTP;
  - secretos y dependencias del CI acotados.

### Modified Capabilities

- `player-account`:
  - la identidad anónima se crea al empezar a jugar o al vincular un email, no al abrir el juego;
  - los enlaces de email solo inician sesión en el navegador que los pidió;
  - mensaje cuando el envío de emails no está disponible;
  - "Borrar mis datos" solo aparece si hay identidad.
- `daily-challenge`: la portada de un visitante sin identidad guardada muestra "Jugar" sin consultar el estado del día.
- `privacy-compliance`: borrado automático de las identidades anónimas sin partidas en 365 días, explicado en la política.
- `answer-input`: el campo de respuesta admite como mucho 100 caracteres, y la carga del contenido falla con respuestas más largas.

## Impact

- **Base de datos:**
  - migración nueva en `supabase/migrations/`: permisos, privilegios por defecto, `submit_answer` y `suggest_answer` redefinidas, `pg_cron` y función de purga;
  - tests nuevos en `supabase/tests/`;
  - se aplica a dev y a prod con `supabase db push`.
- **Frontend:**
  - `src/api/supabase.ts` (PKCE);
  - `src/auth/` (`authApi`, `AuthProvider`, `authContext`);
  - páginas `HomePage`, `PlayPage`, `StatsPage`, `ResultsPage`, `AccountPage` y `PrivacyPage`, con sus tests y los dobles de `src/test/`;
  - `src/game/AnswerInput.tsx` (longitud máxima del campo).
- **Configuración:** `vercel.json`, `vite.config.ts` y `.gitignore`.
- **Scripts de contenido:** `scripts/content/load.ts`, `check.ts`, `push.ts` y `schema.ts`, y el README.
- **CI:** `.github/workflows/*.yml`, `.github/actions/setup/action.yml` y `.github/dependabot.yml` (nuevo). El workflow E2E arranca también Mailpit para probar los enlaces.
- **E2E:** test nuevo de enlaces de email contra Supabase local; se actualiza el día completo para la identidad creada al jugar.
- **Externo:**
  - repositorio privado nuevo en GitHub (con `gh`);
  - ajuste de la URL de redirección en el dashboard de Supabase dev.
