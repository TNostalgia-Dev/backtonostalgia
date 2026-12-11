# Tasks

## 1. Pruebas previas en Supabase local

- [x] 1.1 Con `pnpm db:start`, comprobar con la API de administración de Supabase local que `updateUserById` acepta un email `@cuentas.backtonostalgia.invalid` con `email_confirm: true` y `password`, que el usuario anónimo pasa a `is_anonymous = false` y que `signInWithPassword` con esas credenciales entra. Verificación: anotar el resultado en design.md (decisión 1). Si el dominio se rechaza, elegir otro que no exista y actualizar design.md y la constante antes de seguir.
- [x] 1.2 En el mismo Supabase local, comprobar que esa actualización con `password` revoca el refresh token de una sesión abierta antes (`/auth/v1/token?grant_type=refresh_token` responde con error). Verificación: anotar el resultado en design.md (decisión 4).
- [x] 1.3 Comprobar qué campos trae el evento de `before-user-created` para un alta anónima y para una con email (por ejemplo, una función de hook temporal que lo registre con `raise log`), y si el hook está disponible en el plan gratuito según la documentación actual de Supabase (Context7). Verificación: anotar en design.md (decisión 5) el campo que distingue al anónimo y la disponibilidad. Si no está disponible, aplicar la alternativa de Risks y ajustar la tarea 2.1.

## 2. Base de datos: solo altas anónimas y limpieza de emails

- [x] 2.1 Migración nueva con `private.hook_only_anonymous_signups(event jsonb)`, con los permisos solo para `supabase_auth_admin`, y su activación en `supabase/config.jsonc` (`auth.hook.before_user_created`). Verificación: test pgTAP nuevo que comprueba que la función devuelve `{}` para un evento anónimo y un error 403 para uno con email, y que `anon` y `authenticated` no pueden ejecutarla. `pnpm db:test` en verde.
- [x] 2.2 En la misma migración, la limpieza de los emails reales: borrar las identidades `email`, poner a `null` el email y los campos de confirmación y cambio pendiente, y `is_anonymous = true`, salvo los emails `@cuentas.backtonostalgia.invalid`. Verificación: test pgTAP con una cuenta de email real (queda anónima, sin email ni identidad email, y conserva sus partidas) y otra sintética (no cambia). `pnpm db:test` en verde.
- [x] 2.3 Comprobar que `purge_inactive_anonymous_users` y los tests de `supabase/tests/purge_anonymous_test.sql` siguen valiendo con la regla "sin código = anónima", y renombrar en ellos "con email" por "con código de cuenta". Verificación: `pnpm db:test` en verde.

## 3. Lógica del código de cuenta

- [x] 3.1 `src/domain/accountCode.ts`: alfabeto Crockford, formato `XXXX-XXXX-XXXX-XXXX`, `normalizeAccountCode` (mayúsculas, sin espacios ni guiones, O→0 e I/L→1), separación del identificador y el secreto, y email sintético. Verificación: tests de Vitest con códigos válidos, en minúsculas, con espacios y con caracteres ambiguos, y con longitudes y caracteres no válidos.
- [x] 3.2 `supabase/functions/_shared/accountCode.ts` con las constantes y la generación aleatoria sin sesgo (`crypto.getRandomValues` con rechazo). Verificación: test de Vitest que importa los dos módulos y comprueba que el alfabeto, las longitudes y el dominio coinciden, y que 1000 códigos generados son válidos según `normalizeAccountCode`.
- [x] 3.3 Excluir `supabase/functions` de `tsconfig` y de ESLint, y de la cobertura de SonarQube en `sonar-project.properties`, salvo lo que cubren los tests de 3.2. Verificación: `pnpm typecheck` y `pnpm lint` en verde.

## 4. Edge Function `account-code`

- [x] 4.1 `supabase/functions/account-code/index.ts` según design.md (decisión 3):
  - JWT obligatorio y usuario sacado de `auth.getUser`;
  - límite de 60 s con `app_metadata.account_code_issued_at`;
  - `updateUserById` con el email sintético, la contraseña y `email_confirm`;
  - hasta 3 reintentos si el email ya existe;
  - CORS;
  - errores 401, 429 y 500 sin detalles internos.
  - Registrar la función en `supabase/config.jsonc` con `verify_jwt = true`.
  - Verificación: con `pnpm db:start`, una llamada sin sesión devuelve 401, una con sesión anónima devuelve un código válido y deja la cuenta con `is_anonymous = false`, y una segunda antes de 60 s devuelve 429.
- [x] 4.2 Documentar en el README el despliegue de la función (`pnpm exec supabase functions deploy account-code --project-ref <ref>`, primero dev y luego prod) y la activación del hook en Authentication → Hooks. Quitar la sección de emails (SMTP, Redirect URLs para enlaces y Mailpit). Verificación: el README no menciona el SMTP ni los enlaces de email, y los comandos coinciden con el nombre de la función y los refs de la tabla de entornos.

## 5. Cliente de Auth

- [x] 5.1 `src/auth/authApi.ts`:
  - `Player` pasa a `{ id, hasCode }`;
  - se quitan `linkEmail` y `signInWithEmail`, y el parámetro `redirectTo` de `createAuthApi`;
  - se añaden `createAccountCode()`, que invoca la función y vuelve a entrar con `signInWithPassword` (si eso falla, devuelve el código igualmente marcando que hay que volver a entrar), y `signInWithCode(code)`, que normaliza el código y lo rechaza sin red si no es válido;
  - nuevo mapa de errores ("Ese código no es válido.", demasiados intentos y genérico).
  - Verificación: tests de `src/auth/authApi.test.ts` reescritos para estos casos, en verde.
- [x] 5.2 Ajustar `AuthProvider.tsx`, `authContext.ts`, `src/main.tsx` (sin `redirectTo`), el comentario de PKCE de `src/api/supabase.ts` y el doble `src/test/fakeAuthApi.ts` (con `createAccountCode` y `signInWithCode`). Borrar `src/lib/email.ts` y su test. Verificación: `pnpm typecheck`, `pnpm lint` y `pnpm test` en verde, y búsqueda sin resultados de `linkEmail`, `signInWithEmail`, `pendingEmail` y `looksLikeEmail` en `src/`.

## 6. Pantalla "Tu cuenta"

- [x] 6.1 `src/pages/AccountPage.tsx` con los tres estados de design.md (decisión 7):
  - panel del código recién creado con "Copiar", "Copiado" y el aviso de que no se puede recuperar;
  - "Generar código nuevo" con confirmación;
  - formulario "¿Ya tienes código?" con el campo "Código de cuenta" y el aviso de progreso;
  - mensajes de error.
  - Verificación: tests de `AccountPage.test.tsx` reescritos para cada escenario de la spec `player-account` que se puede probar con el doble (sin identidad, anónimo, con código, copiar, código no válido, límite y confirmación de regenerar), en verde.
- [x] 6.2 Revisar que `AccountPage` sigue el sistema visual de `DESIGN.md` (paneles `CrtFrame`, botones y avisos existentes) y añadir a `DESIGN.md` el panel del código si introduce un estilo nuevo, como la tipografía monoespaciada. Verificación: `DESIGN.md` describe el panel del código o el panel solo usa componentes ya documentados.

## 7. Política de privacidad y documentación de producto

- [x] 7.1 `src/pages/PrivacyPage.tsx`:
  - sin email en "Qué datos tratamos" y con el código de cuenta guardado como hash;
  - "Para qué los usamos" sincroniza dispositivos "si creas un código de cuenta";
  - "Base legal" sin email;
  - plazos "sin código" y "con código";
  - Supabase sin "envío de los emails con enlaces".
  - Actualizar `PRIVACY_UPDATED`.
  - Verificación: `PrivacyPage.test.tsx` actualizado con los escenarios "Leer el plazo de conservación" y "Sin emails en la política", en verde.
- [x] 7.2 `PRODUCT.md`: la identidad se describe con código de cuenta en lugar de email con enlace mágico. Verificación: `PRODUCT.md` no menciona el enlace mágico.

## 8. Supabase: emails fuera y E2E

- [x] 8.1 Borrar `supabase/templates/email_change.html` y `magic_link.html` y su configuración en `supabase/config.jsonc`. Verificación: `pnpm db:start` arranca sin errores.
- [x] 8.2 Sustituir `e2e/auth-links.spec.ts` por `e2e/account-code.spec.ts` (design.md, decisión 9):
  - crear el código tras jugar;
  - entrar con él en otro contexto y ver "Tu cuenta tiene código";
  - el código anterior falla tras regenerar;
  - el refresh token del otro contexto queda rechazado;
  - un código mal escrito muestra "Ese código no es válido.";
  - `/auth/v1/signup` con email y contraseña falla.
  - Quitar Mailpit de `e2e/local-supabase.ts` y `playwright.config.ts`.
  - Verificación: `pnpm test:e2e` en verde con Supabase local.
- [x] 8.3 `.github/workflows/e2e.yml`: arrancar `edge-runtime`, excluir `mailpit` y actualizar los comentarios. Verificación: el job E2E del PR pasa en verde.

## 9. Despliegue en dev y comprobación en el navegador

- [x] 9.1 Con confirmación del usuario, en Supabase dev: `pnpm exec supabase db push`, `pnpm exec supabase functions deploy account-code --project-ref smoujflatfseziqygvex` y activar el hook en el panel (o con la Management API). Después, `pnpm db:types`. Verificación: `supabase migration list` muestra la migración aplicada en dev y la función aparece en `supabase functions list`.
- [x] 9.2 Comprobación en el navegador (skill verificar-en-navegador, `pnpm dev` contra dev), jugando solo como jugador anónimo por la interfaz:
  - abrir `/cuenta` sin haber jugado -> se ve "Aún no has jugado en este navegador." y "¿Ya tienes código?", y no se ve "Crear código de cuenta";
  - jugar el reto, abrir `/cuenta` y pulsar "Crear código de cuenta" -> se ve un código `XXXX-XXXX-XXXX-XXXX` y el botón "Copiar";
  - recargar `/cuenta` -> se ve que la cuenta tiene código y el botón "Generar código nuevo", pero no el código;
  - en otro contexto, escribir ese código en "¿Ya tienes código?" -> se ve que la cuenta tiene código y `/estadisticas` muestra las mismas partidas jugadas;
  - escribir `0000-0000-0000-0000` -> se ve "Ese código no es válido.".
  - Verificación: informe con la evidencia de cada paso.

## Workflow follow-up

- Antes de fusionar a `main`, y con confirmación del usuario, repetir la tarea 9.1 en prod (`rpgbezszwcavivasyhui`) según el Migration Plan de design.md.
- Archivar el cambio cuando el PR esté fusionado.
