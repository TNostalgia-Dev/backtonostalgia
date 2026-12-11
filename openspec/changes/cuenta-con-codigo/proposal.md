# Proposal

## Why

Vincular un email no funciona para los jugadores reales. Sin SMTP propio, Supabase solo envía a los miembros del equipo (2 emails por hora), y el resto recibe "Vincular el email aún no está disponible". Para un SMTP propio haría falta un dominio, y el juego vive en `backtonostalgia.vercel.app` y debe seguir sin coste. Hoy nadie puede jugar con la misma cuenta desde varios dispositivos.

## What Changes

- **Código de cuenta.** Desde "Tu cuenta", un jugador con identidad pulsa "Crear código de cuenta" y recibe un código generado de 16 caracteres (`XXXX-XXXX-XXXX-XXXX`, sin caracteres ambiguos).
  - El código se muestra una sola vez, con un botón para copiarlo. No se puede volver a consultar.
  - La cuenta deja de ser anónima y conserva su identificador, su racha y sus partidas.
- **Entrar con código.** En otro dispositivo, "¿Ya tienes código?" permite escribirlo y entrar en la misma cuenta. Los dispositivos que hayan entrado así juegan con la misma cuenta a la vez.
  - Se mantiene el aviso de que el progreso sin cuenta de ese dispositivo no se conserva.
- **Generar un código nuevo.**
  - Invalida el código anterior.
  - Cierra la sesión de los demás dispositivos.
  - El dispositivo que lo pide sigue dentro.
  - Hay un límite de un código por minuto y cuenta.
- **Solo altas anónimas.** El servidor rechaza cualquier alta de usuario que no sea anónima, para que nadie cree cuentas con email y contraseña llamando a la API de Auth.
- **BREAKING. Fuera todo lo de email:**
  - vincular email;
  - "Entrar con tu email";
  - los enlaces mágicos y sus plantillas;
  - los mensajes de error de email;
  - el test E2E con Mailpit;
  - la documentación del SMTP.
  - La migración quita los emails que ya hay vinculados, previsiblemente solo los del equipo.
- **Privacidad.**
  - El juego deja de tratar emails.
  - La política de privacidad explica el código de cuenta y su plazo de conservación: las cuentas con código no se borran por inactividad.
  - Supabase deja de figurar como encargado del envío de emails.
- **Sin identidad, no hay código.** Crear un código exige haber jugado. Desaparece el caso "vincular sin haber jugado", que creaba la identidad anónima.

**Fuera de alcance (riesgos asumidos):**
- Recuperar un código perdido. Sin email no hay forma de hacerlo, y la interfaz lo avisa.
- Expulsar al momento a los demás dispositivos al regenerar: su sesión actual dura hasta que caduca el token de acceso (como mucho una hora).
- Poner un nombre a la cuenta o dejar que el jugador elija su clave.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `player-account`:
  - la identidad anónima se crea solo al pulsar "Jugar";
  - la vinculación por email se sustituye por el código de cuenta;
  - el acceso desde otro dispositivo se hace con el código;
  - se puede generar un código nuevo, que invalida el anterior y cierra las demás sesiones;
  - desaparecen los enlaces de email;
  - el borrado de datos ya no menciona el email.
- `privacy-compliance`:
  - los datos mínimos ya no incluyen el email;
  - el borrado por inactividad y el plazo de la política distinguen "con o sin código de cuenta" en lugar de "con o sin email".
- `platform-security`:
  - solo se admiten altas de usuarios anónimos;
  - la generación de códigos está limitada por cuenta.

## Impact

- **Supabase:**
  - Edge Function nueva `account-code` (la primera del proyecto), en `supabase/functions/`.
  - Migración nueva:
    - hook `before-user-created` en el esquema `private`;
    - limpieza de los emails reales ya vinculados.
  - Tests pgTAP del hook y de la limpieza.
  - `supabase/config.jsonc`:
    - el hook;
    - la función;
    - quitar las plantillas de email.
  - Se borran `supabase/templates/email_change.html` y `magic_link.html`.
- **Frontend:**
  - `src/auth/authApi.ts`, `AuthProvider.tsx` y `authContext.ts`;
  - `src/pages/AccountPage.tsx` y `PrivacyPage.tsx`;
  - `src/main.tsx` y `src/api/supabase.ts` (comentario de PKCE);
  - se borra `src/lib/email.ts`;
  - tests y el doble `src/test/fakeAuthApi.ts`.
- **E2E:**
  - `e2e/auth-links.spec.ts` se sustituye por un test del código de cuenta;
  - `e2e/local-supabase.ts` y `playwright.config.ts` dejan Mailpit.
  - `.github/workflows/e2e.yml` arranca `edge-runtime` y deja de arrancar Mailpit.
- **Documentación:**
  - README: emails fuera, despliegue de la Edge Function y configuración del hook;
  - `PRODUCT.md`.
- **Externo (con confirmación del usuario):**
  - desplegar la función en dev y prod;
  - activar el hook en el panel de Auth de los dos proyectos;
  - aplicar la migración con `supabase db push`.
