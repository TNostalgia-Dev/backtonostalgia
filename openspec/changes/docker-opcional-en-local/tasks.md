# Tasks

## 1. E2E aislados de `.env.local`

- [x] 1.1 En `playwright.config.ts`, obtener `API_URL` y `PUBLISHABLE_KEY` de `supabase status --output json` y pasarlas a Vite en `webServer.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Fijar también `E2E_SUPABASE_URL`. Si Supabase local no está arrancado, lanzar el error "Los e2e necesitan Supabase local: pnpm db:start". Verificar: con `.env.local` apuntando a dev y `pnpm db:start`, `pnpm test:e2e` pasa contra local.
- [ ] 1.2 Usar un puerto propio para los e2e (p. ej. 5174), para que nunca se reutilice un `pnpm dev` abierto contra dev. Comprobar que `site_url` y las redirecciones de `supabase/config.jsonc` no rompen ningún test con el puerto nuevo. Verificar: `pnpm test:e2e` pasa con `pnpm dev` abierto en 5173.
- [x] 1.3 Añadir la guarda a `e2e/global-setup.ts` (design.md, decisión 2): abortar si el host no es `127.0.0.1` o `localhost`, o si no coincide con `E2E_SUPABASE_URL`, con un mensaje que explique que sobrescribiría el reto del día. Actualizar el comentario de cabecera. Verificar: con `SUPABASE_URL` u `E2E_SUPABASE_URL` apuntando a la URL de dev, el setup falla con ese mensaje antes de llamar a `content_upsert_day`.
- [x] 1.4 Quitar de `.github/workflows/e2e.yml` el paso "Variables de la app (.env.local)", que ya no hace falta. Verificar: el workflow E2E pasa en verde en el PR.

## 2. Scripts contra dev

- [x] 2.1 En `package.json`, `db:types` pasa a `supabase gen types typescript --remote=smoujflatfseziqygvex --schema public` (con el mismo `prettier --write`). Sin variante local (design.md, decisión 3). Se regenera una vez `src/api/database.types.ts` con el formato de la nube. Verificar: sin Docker, `pnpm db:types` funciona y `pnpm typecheck` y `pnpm test` pasan.
- [x] 2.2 Comprobar si `supabase test db` contra dev funciona sin Docker (design.md, decisión 4). Resultado: no funciona (`DockerRunError`: ejecuta `pg_prove` en un contenedor), así que no se añade `db:test:dev`.

## 3. Documentación y configuración

- [x] 3.1 `.env.example`: URL de dev por defecto, cómo obtener la clave pública (`supabase projects api-keys --project-ref smoujflatfseziqygvex`) y la alternativa local comentada. Verificar: copiando el fichero y rellenando la clave, `pnpm dev` carga el reto de dev.
- [x] 3.2 README:
  - Docker opcional en Requisitos;
  - sección "Trabajar en local contra dev" (`supabase login`, `supabase link --project-ref smoujflatfseziqygvex`, migraciones con `migration new` + `db push`, `db diff` solo con Docker, orden `db push` → `db:types`, `content:push --env dev`);
  - Redirect URLs de dev;
  - límite del SMTP por defecto;
  - e2e y pgTAP solo en CI o local con Docker;
  - tabla de comandos actualizada (`db:types` contra dev).

  Verificar: seguir la sección desde cero, sin Docker arrancado, permite jugar en `pnpm dev` contra dev.
- [ ] 3.3 Añadir `http://localhost:5173/**` a las Redirect URLs de Auth de `backtonostalgia-dev` en el panel de Supabase. (Comprobado por la Management API: ya estaba en `uri_allow_list`, con `site_url` `http://localhost:5173`. Falta probar el enlace de verdad.) Verificar: desde `pnpm dev` contra dev, un enlace de vincular cuenta vuelve a `localhost:5173` y la cuenta queda vinculada.
- [x] 3.4 Actualizar la decisión 13 y la línea de Playwright de la decisión 14 en `openspec/changes/mvp-back-to-nostalgia/design.md`: en local se trabaja contra dev, y Docker es opcional para `supabase start` y SonarQube. Verificar: `openspec validate mvp-back-to-nostalgia` sigue pasando.

## 4. Integración

- [x] 4.1 Con Docker Desktop cerrado, ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`, y jugar una partida en `pnpm dev` contra dev. Abrir el PR y verificar que todos los workflows (format, lint, test, build, sonarqube, e2e) pasan en verde.

## Workflow follow-up

- Archivar la change cuando el PR esté fusionado.
