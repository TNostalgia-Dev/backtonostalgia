# Design

## Context

- **Identidad actual** (`src/auth/authApi.ts`):
  - la cuenta es anónima (`signInAnonymously`);
  - vincular un email usa `updateUser({ email })`, que confirma con un enlace;
  - para entrar en otro dispositivo se usa `signInWithOtp` con PKCE.
  - Sin SMTP propio, los dos envíos fallan para cualquiera que no sea del equipo (ver proposal.md, Why).
- **Borrado por inactividad.** `private.purge_inactive_anonymous_users()` borra las cuentas inactivas con `is_anonymous = true`. Hoy, "con email" equivale a `is_anonymous = false`.
- **Sin backend propio.** El proyecto no tiene Edge Functions. Todo el servidor es Postgres (RPC con `security definer`). Las migraciones se aplican a mano con `supabase db push`, y el CI solo las prueba en Supabase local.
- **Comportamiento de Supabase Auth**, comprobado en el código fuente de `supabase/auth` (`internal/api/admin.go`). Al actualizar un usuario por la API de administración (`PUT /admin/users/{id}`):
  - con `email` y `email_confirm: true`, crea la identidad `email`, confirma el usuario y cambia `is_anonymous` a `false` sin enviar ningún email;
  - con `password`, revoca todas las sesiones del usuario: sus refresh tokens dejan de servir.
- **Restricciones:**
  - coste cero;
  - ningún tercero nuevo (spec `privacy-compliance`);
  - CSP con `connect-src` limitado al propio dominio y a los proyectos de Supabase. Las Edge Functions están en el mismo dominio `*.supabase.co`, así que la CSP no cambia.

## Goals / Non-Goals

**Goals:**
- El código de cuenta es una credencial de Supabase Auth real. La sesión, la renovación y `auth.uid()` en las RPC no cambian.
- La única pieza de servidor nueva es una Edge Function pequeña. No se escribe a mano en el esquema `auth`, salvo en la limpieza única de emails.
- El frontend no sabe nada de emails. El email sintético es un detalle interno del código.

**Non-Goals:**
- Expulsar al momento a los demás dispositivos (ver Risks).
- Enseñar otra vez un código ya creado.
- Contraseñas elegidas por el jugador, nombres de cuenta, OAuth o passkeys.

## Decisions

### 1. El código es un par email sintético y contraseña

`XXXX-XXXX-XXXX-XXXX` se interpreta así: los 6 primeros caracteres son el identificador de acceso y los 10 últimos el secreto.
- El identificador forma el email sintético `<id en minúsculas>@cuentas.backtonostalgia.invalid`.
- El secreto es la contraseña.
- Para entrar, el cliente llama a `signInWithPassword({ email, password })`.

`.invalid` es un TLD reservado (RFC 2606) que no existe, así que nunca se podrá enviar nada a esas direcciones.

*Prueba previa (tarea 1.1, Supabase local, CLI 3.5.0):*
- `updateUserById` con un email `@cuentas.backtonostalgia.invalid`, `email_confirm: true` y `password` funciona sin error;
- la cuenta pasa a `is_anonymous = false`;
- `signInWithPassword` entra con el mismo `user_id`;
- una contraseña incorrecta responde `400 invalid_credentials`.

Supabase alojado también acepta el dominio: comprobado en dev con la tarea 9.2.

*Alternativas descartadas:*
- **Escribir `auth.users` e `auth.identities` desde una función SQL `security definer`:** no necesita Edge Function, pero depende del esquema interno de GoTrue (hash de contraseña, identidades, `is_anonymous`) y se rompería en silencio al actualizar Supabase.
- **Transferir el progreso con un código de un solo uso (RPC que mueve las partidas):** no permite jugar desde varios dispositivos a la vez, que es el objetivo.
- **OAuth (Google):** añade un tercero y deja fuera a quien no lo usa.

### 2. Formato y alfabeto

- Se usa el alfabeto Crockford Base32: `0123456789ABCDEFGHJKMNPQRSTVWXYZ`, sin I, L, O ni U.
- 16 caracteres son 80 bits de azar: 30 bits en el identificador y 50 en el secreto.
- **Normalizar lo que escribe el jugador:**
  - pasar a mayúsculas;
  - quitar espacios y guiones;
  - leer `O` como `0` e `I` y `L` como `1`.
- Si el resultado no tiene 16 caracteres del alfabeto, el cliente responde "Ese código no es válido." sin llamar al servidor.

Esta lógica pura vive en `src/domain/accountCode.ts` (normalizar, formatear, separar el identificador del secreto y formar el email sintético). La Edge Function tiene su propia copia de las constantes en `supabase/functions/_shared/accountCode.ts`, porque Deno no importa de `src/`. Un test de Vitest importa los dos módulos y comprueba que el alfabeto, las longitudes y el dominio coinciden.

### 3. Edge Function `account-code`

- **Entrada:** `POST` con el JWT del jugador (`verify_jwt = true`), sin cuerpo.
- **CORS:** `Access-Control-Allow-Origin: *`. La función no usa cookies y solo actúa con el JWT de `Authorization`, así que abrirla a cualquier origen no permite peticiones en nombre de nadie. Evita además mantener una lista de orígenes (local, previews y prod).
- **Validación propia del JWT:** `verify_jwt` también deja pasar las claves públicas en `Authorization`, así que la función valida siempre con `getUser`. `getUser` rechaza enseguida el token de una sesión ya revocada.
- **Pasos:**
  1. Cliente con la clave de servicio, que la Edge Function tiene en su entorno.
  2. `auth.getUser(jwt)`, para usar siempre la cuenta de la sesión e ignorar cualquier identificador que llegue en la petición.
  3. **Límite de frecuencia:** si `app_metadata.account_code_issued_at` es de hace menos de 60 s, responde `429`. Se usa `app_metadata` porque el jugador no puede escribirlo y así no hace falta una tabla nueva.
  4. Genera el identificador y el secreto con `crypto.getRandomValues`. Cada byte da un carácter con sus 5 bits bajos. Como 256 es múltiplo de 32, no hay sesgo y no hace falta descartar ningún byte.
  5. `auth.admin.updateUserById(id, { email, email_confirm: true, password, app_metadata: { account_code_issued_at } })`.
  6. Si el email ya existe (choque del identificador: 30 bits, improbable), genera otro identificador y reintenta hasta 3 veces.
  7. Devuelve `{ code }` con el formato `XXXX-XXXX-XXXX-XXXX`.
- **Errores:**
  - `401` sin sesión;
  - `429` por el límite;
  - `500` en los demás casos.
  - Nunca devuelve el detalle interno.

### 4. El dispositivo que genera el código sigue dentro

La contraseña nueva revoca todas las sesiones, también la del dispositivo que la pide. Por eso `createAccountCode()`, en `authApi`, al recibir el código llama enseguida a `signInWithPassword` con él y sustituye la sesión. El jugador no nota nada.

Si este segundo paso falla (por ejemplo, sin red), el código se muestra igualmente, con el aviso de que hay que escribirlo en "¿Ya tienes código?" para volver a entrar.

Este mismo mecanismo hace que "Generar código nuevo" saque a los demás dispositivos sin código extra.

*Prueba previa (tarea 1.2, Supabase local):* después de `updateUserById` con `password`, renovar la sesión anónima abierta antes (`/auth/v1/token?grant_type=refresh_token`) responde `400 refresh_token_not_found`.

### 5. Solo altas anónimas: hook `before-user-created`

- Función Postgres `private.hook_only_anonymous_signups(event jsonb)`. Devuelve `{}` si el usuario que se va a crear es anónimo, y si no, `{ "error": { "http_code": 403, "message": "Solo se admiten cuentas anónimas." } }`.
- Se concede `execute` (y `usage` del esquema `private`) a `supabase_auth_admin` y se revoca a `public`, `anon` y `authenticated`. Va en `private` para que la lista de funciones de `platform-security` no cambie.
- Se activa en `supabase/config.jsonc` (`auth.hook.before_user_created`) y, en dev y prod, en el panel de Auth.
- `updateUserById` y `signInWithPassword` no crean usuarios, así que el hook no les afecta.

*Alternativa:* desactivar el proveedor Email. No sirve, porque el inicio de sesión con contraseña depende de él.

*Prueba previa (tarea 1.3):*
- El evento trae `user.is_anonymous`: es `true` en `signInAnonymously` y `false` en un `signUp` con email, que además trae `app_metadata.provider = "email"`. El hook decide solo con `user.is_anonymous`.
- Sin hook, Supabase local crea el usuario del `signUp` con email, así que el hook hace falta.
- Según la documentación de Supabase (Auth Hooks), `before-user-created` está disponible en los planes Free y Pro.

### 6. Modelo del jugador en el cliente

- `Player` pasa a `{ id, hasCode }`, con `hasCode = !is_anonymous`. Desaparecen `email` y `pendingEmail`.
- `AuthApi`:
  - se quitan `linkEmail` y `signInWithEmail`;
  - se añaden `createAccountCode(): Promise<string>` y `signInWithCode(code): Promise<Player>`.
- **Mapa de errores:**
  - `invalid_credentials` (o un código mal formado): "Ese código no es válido.";
  - `429` o los códigos de límite: el mensaje de demasiados intentos de siempre;
  - lo demás: el mensaje genérico.
- Se borran los mensajes de email (`email_exists`, `email_address_not_authorized`, `otp_disabled`, etc.).
- `createAuthApi` deja de recibir `redirectTo`.
- El cliente de Supabase mantiene `flowType: 'pkce'`, que no estorba, pero cambia el comentario.

### 7. "Tu cuenta"

| Estado | Bloques |
|---|---|
| Sin identidad | "Tu identidad: aún no has jugado" y "¿Ya tienes código?" |
| Anónimo | "Juegas sin código…", "Crear código de cuenta", "¿Ya tienes código?" (con el aviso de progreso) y "Borrar mis datos" |
| Con código | "Tu cuenta tiene código…", "Generar código nuevo" (con confirmación) y "Borrar mis datos" |

- **Código recién creado:**
  - se ve en un panel con tipografía monoespaciada;
  - lleva el botón "Copiar" (`navigator.clipboard.writeText`, permitido por la `Permissions-Policy` actual) y el estado "Copiado";
  - lleva el aviso "Apúntalo: no podremos volver a enseñártelo ni recuperarlo".
  - El código solo vive en el estado del componente: no se guarda en `localStorage`.
- **Campo de código:**
  - `autocomplete="off"`, `autocapitalize="characters"`, `spellcheck=false`;
  - etiqueta "Código de cuenta".

### 8. Limpieza de los emails ya vinculados (migración)

Para las cuentas con un email que no es sintético:
- se borran sus identidades `email`;
- se ponen a `null` `email`, `email_confirmed_at` y los campos de cambio de email pendiente;
- se vuelve a `is_anonymous = true`.

Esas cuentas quedan como cuentas anónimas normales: conservan sus sesiones y su progreso, se les aplica el borrado por inactividad y pueden crear un código. Es una escritura en `auth` de una sola vez, aceptable porque no hace falta reproducirla después. pgTAP la cubre: una cuenta con email real queda anónima y sin email, y una con email sintético no cambia.

### 9. Pruebas y entorno local

- **CI y E2E:**
  - `e2e.yml` quita `edge-runtime` de la lista de exclusiones de `supabase start` (`supabase start` sirve las funciones de `supabase/functions`) y añade `mailpit`;
  - `playwright.config.ts` y `e2e/local-supabase.ts` dejan Mailpit.
- **E2E nuevo** (`e2e/account-code.spec.ts`), con tres contextos de navegador:
  - A juega y crea el código;
  - B entra con él y ve la cuenta con código y las mismas estadísticas;
  - A genera otro código; el anterior falla en un tercer contexto y el refresh token de B queda rechazado;
  - además, una petición directa a `/auth/v1/signup` con email y contraseña falla.
- **Tipado y lint:** `tsconfig` y ESLint excluyen `supabase/functions` (código Deno). La lógica que merece tests está en `src/domain/accountCode.ts`.
- **SonarQube:** se excluye `supabase/functions/**` de la cobertura.

## Risks / Trade-offs

- [Al regenerar, la sesión de los demás dispositivos dura hasta que caduca su token de acceso, hasta 1 h] → Aceptado y escrito en la spec. Bajar la caducidad de los JWT afectaría a todos los jugadores.
- [El jugador pierde el código y no hay forma de recuperarlo] → Aviso explícito al crearlo. Mientras conserve una sesión abierta, puede generar uno nuevo.
- [El código es una credencial al portador: quien lo vea entra en la cuenta] → 80 bits de azar, el límite de peticiones de `/auth/v1/token` por IP y la opción de regenerarlo, que saca a todos. La cuenta solo contiene datos del juego.
- [Hosted Supabase podría rechazar el dominio `.invalid` al validar el email] → Prueba previa en local (tarea 1). Si falla, se usa otro dominio que no exista (por ejemplo `.test`), cambiando solo la constante.
- [El hook `before-user-created` podría no estar en el plan gratuito, o no indicar en el evento que el usuario es anónimo] → Prueba previa (tarea 1). Si no está, la alternativa es mantener "Confirm email" activo (un alta con email queda sin confirmar y no puede entrar) y que la purga borre también los usuarios no anónimos sin confirmar.
- [Un jugador con sesión puede llamar a `updateUser({ password })` y poner una clave propia más débil] → Solo afecta a su cuenta. Se acepta.
- [Primera Edge Function: despliegue manual y otra pieza más que mantener] → Despliegue documentado en el README, junto al de las migraciones.

## Migration Plan

1. En dev, con confirmación del usuario:
   - `supabase db push --remote` (hook y limpieza);
   - `supabase functions deploy account-code --remote=<ref> --yes`;
   - activar el hook en Authentication → Hooks, o con la Management API (`PATCH /v1/projects/<ref>/config/auth` con `hook_before_user_created_enabled` y `hook_before_user_created_uri`).
2. Probar el flujo en el preview del PR, que usa Supabase dev.
3. Antes de fusionar a `main`, los mismos tres pasos en prod. El frontend antiguo sigue funcionando: solo deja de poder vincular emails.
4. Fusionar a `main`, que despliega el frontend nuevo.

**Rollback:**
- revertir el frontend;
- desactivar el hook en el panel.

La función puede quedarse desplegada. Los emails borrados no se recuperan, y solo afectan a cuentas del equipo.
