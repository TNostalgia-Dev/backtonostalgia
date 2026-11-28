# Proposal

## Why

Hoy el README pone Docker Desktop como requisito para trabajar en local, porque la app apunta a un Supabase local (`supabase start`) y SonarQube se ejecuta en un contenedor. En la práctica, `backtonostalgia-dev` solo lo usamos nosotros para probar, así que podemos desarrollar contra él sin tener Docker en marcha. La CI ya cubre lo que sí necesita Docker (pgTAP, Playwright y SonarQube).

## What Changes

- Docker pasa de requisito a **opcional** en local. Solo se usa para:
  - `pnpm sonar:up` / `sonar:scan`: revisar en local un fallo del quality gate;
  - `pnpm db:start`: depurar en local un e2e o un test pgTAP que falla en CI.
- El flujo por defecto en local es contra **Supabase dev**:
  - `.env.example` apunta a `https://smoujflatfseziqygvex.supabase.co` y explica de dónde sacar la clave pública;
  - las migraciones se aplican a dev con `supabase db push`;
  - el contenido se carga con `content:push --env dev`, que ya existe.
- `pnpm db:types` genera los tipos desde dev (`--remote=<ref>`) en vez de desde la base de datos local. No hay variante local, para no tener dos formatos de tipos.
- Los tests e2e se ejecutan en CI, o en local solo contra un Supabase local:
  - Playwright toma la URL y la clave del Supabase local (`supabase status`) y se las pasa a Vite, sin depender de `.env.local`;
  - `e2e/global-setup.ts` **se niega a ejecutarse** si la URL de Supabase no es local (`127.0.0.1` o `localhost`), porque sobrescribe el reto del día con `content_upsert_day`.
- `pnpm db:test` (pgTAP) se queda en CI, o en local con Docker. `supabase test db` ejecuta `pg_prove` en un contenedor también contra una base de datos remota (comprobado).
- README: requisitos, flujo contra dev (login, link, variables y URLs de redirección de Auth) y límites del SMTP por defecto de Supabase para los emails de vincular cuenta.
- Se actualiza la decisión 13 del `design.md` del MVP ("en local, `supabase start` (requiere Docker)").
- **No** se borran `docker-compose.sonar.yml`, `supabase/config.jsonc` ni los workflows de CI.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es un cambio de herramientas de desarrollo y documentación: no cambia el comportamiento del juego. Por eso la change declara `skip_specs: true`.

## Impact

- **Ficheros:** `README.md`, `.env.example`, `package.json` (script `db:types`), `src/api/database.types.ts` (regenerado), `e2e/local-supabase.ts`, `e2e/privacy.spec.ts`, `playwright.config.ts`, `e2e/global-setup.ts` y `openspec/changes/mvp-back-to-nostalgia/design.md`.
- **CI:** sin cambios de comportamiento. `e2e.yml` sigue levantando Supabase local. Hay que comprobar que la nueva forma de pasar las variables a Playwright sigue funcionando allí.
- **Supabase dev (configuración en el panel):** la *Site URL* o las *Redirect URLs* deben aceptar `http://localhost:5173` para que los enlaces de email vuelvan a local. También hay que tener en cuenta el límite de envío del SMTP por defecto.
- **Riesgo:** quien aplique en dev una migración a medias la deja aplicada para todos los que trabajan contra dev. Se asume porque dev es solo un entorno de pruebas.
