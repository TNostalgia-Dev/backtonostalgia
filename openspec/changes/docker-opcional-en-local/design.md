# Design

## Context

Motivación en proposal.md (Why). Estado actual relevante:

- `.env.local` apunta a `http://127.0.0.1:54321`.
- `playwright.config.ts` lee `VITE_SUPABASE_URL` de `.env.local` (con `loadEnv`) y la expone como `E2E_SUPABASE_URL`, que usan las comprobaciones de privacidad para saber qué Supabase es "el nuestro".
- `e2e/global-setup.ts` saca la URL y la clave secreta de `supabase status` y llama a `content_upsert_day` con `e2e/fixtures/day.json` para el día de juego actual. Si `.env.local` apuntara a dev, la app hablaría con dev mientras el reto se carga en local, y los tests fallarían con errores confusos.
- En CI, `e2e.yml` levanta Supabase local, ejecuta `pnpm db:test` y escribe `.env.local` a partir de `supabase status` antes de Playwright.
- `content:push` ya admite `--env dev` y saca la clave secreta con `supabase projects api-keys` (requiere `supabase login`).
- `db:types` usa `--local`.

## Goals / Non-Goals

**Goals:**

- Poder hacer en local, sin Docker, lo siguiente contra dev: `pnpm dev`, migraciones, contenido y tipos.
- Que sea imposible ejecutar los e2e contra un Supabase que no sea local, aunque `.env.local` apunte a dev.
- Que los e2e locales (con Docker) no dependan de lo que haya en `.env.local`.

**Non-Goals:**

- Cambiar qué comprueba la CI o cuándo se ejecuta.
- Crear un tercer proyecto de Supabase o ramas de Supabase.
- Ejecutar pgTAP sin Docker si la CLI no lo permite (ver decisión 4).

## Decisions

### 1. Playwright toma las variables de Supabase local y se las pasa a Vite

`playwright.config.ts` obtiene `API_URL` y `PUBLISHABLE_KEY` de `supabase status --output json` y:

- se las pasa a Vite en `webServer.env` como `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Vite da prioridad a las variables de entorno que ya existen frente a los ficheros `.env*`, así que `.env.local` se ignora en los e2e;
- fija `E2E_SUPABASE_URL` con la misma URL.

Si `supabase status` falla, se lanza un error claro: "Los e2e necesitan Supabase local: pnpm db:start".

- *Alternativa:* un `.env.e2e.local` separado o `vite --mode e2e`. Se descarta porque obliga a mantener a mano otro fichero con claves que ya da la CLI.
- *Consecuencia:* el paso "Variables de la app (.env.local)" de `e2e.yml` sobra y se elimina, para que haya una sola fuente de verdad. Hay que verificar la CI en verde.
- *Consecuencia:* con `reuseExistingServer` en local, un `pnpm dev` ya abierto (contra dev) se reutilizaría. Para evitarlo, los e2e locales usan otro puerto (p. ej. 5174), de forma que siempre arranquen su propio Vite con las variables locales.

### 2. Guarda en `global-setup.ts`

Antes de llamar a `content_upsert_day`, el setup comprueba dos cosas y, si no se cumplen, aborta con un mensaje que explica el motivo (sobrescribiría el reto del día):

- que el host de la URL de `supabase status` es `127.0.0.1` o `localhost`;
- que coincide con `E2E_SUPABASE_URL`.

Es defensa en profundidad: con la decisión 1 ya no debería pasar, pero protege frente a futuros cambios, como pasar `SUPABASE_URL` por variable de entorno.

### 3. `db:types` solo desde dev

- `db:types`: `supabase gen types typescript --remote=smoujflatfseziqygvex --schema public`. Usa la API de gestión, no necesita Docker y sí `supabase login`.
- No hay variante `--local`. El generador de la nube y el de la CLI local dan formatos distintos: `__InternalSupabase`, `Args: never` frente a `Record<PropertyKey, never>`, `ComputedFields` y la detección de columnas generadas como `answers.normalized`. Con dos fuentes, el fichero cambiaría de formato según quién lo regenerara. Con dev como única fuente, se regenera una vez.
- *Alternativa:* `--remote` sin ref (el proyecto enlazado). Se descarta porque depende de qué proyecto tenga enlazado cada uno, y podría ser prod.
- *Orden:* primero `supabase db push` a dev y luego `db:types`. Si no, los tipos no incluyen la migración nueva.

### 4. pgTAP solo con Docker

Comprobado: `supabase test db --remote=<ref>` necesita Docker también contra dev, porque ejecuta `pg_prove` en un contenedor (`DockerRunError`). Por eso `db:test` se queda para CI o para local con Docker, y no se añade `db:test:dev`.

### 5. `.env.example` y Auth de dev

- `.env.example` pasa a la URL de dev, con la indicación de obtener la clave pública con `supabase projects api-keys --project-ref smoujflatfseziqygvex`. La alternativa local queda como comentario.
- En el panel de dev, *Redirect URLs* debe incluir `http://localhost:5173/**`, para que los enlaces de vincular o entrar vuelvan a local.
- El README avisa de que el SMTP por defecto de Supabase limita mucho los envíos por hora. Si molesta, se configura un SMTP propio en dev. Queda fuera de este cambio.

### 6. Migraciones sin Docker

- Flujo: `supabase migration new <nombre>`, se escribe el SQL a mano, `supabase db push` contra dev (enlazado con `supabase link --project-ref smoujflatfseziqygvex`).
- `supabase db diff` necesita Docker (base de datos *shadow*), así que no está disponible sin él. Se documenta.

## Risks / Trade-offs

- [Una migración rota aplicada a dev afecta a todos los que usan dev] → Se acepta: dev es solo para probar. Se corrige con otra migración, y la CI (pgTAP sobre Supabase local) detecta los errores en el PR.
- [Alguien enlaza la CLI con prod y hace `db push` por error] → El README recomienda enlazar siempre con dev. Los scripts usan `--project-id` o `--project-ref` explícitos en vez de `--linked`.
- [Los tipos generados desde dev se quedan desfasados respecto a `supabase/migrations`] → La CI compila con los tipos versionados. Si dev va por detrás, el desfase se ve en el diff del PR.
- [El cambio de cómo Playwright recibe las variables rompe la CI] → Se verifica en el PR antes de fusionar.

## Migration Plan

1. Cada desarrollador cambia su `.env.local` a la URL y la clave pública de dev, y hace `supabase login`.
2. Se añade `http://localhost:5173/**` a las Redirect URLs de dev.
3. Docker Desktop puede quedarse apagado. Se enciende solo para `sonar:up` o `db:start`.

*Rollback:* volver a apuntar `.env.local` a `127.0.0.1:54321` con `pnpm db:start`. Todo lo local sigue funcionando.
