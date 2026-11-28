# Back to Nostalgia

Juego web diario de respuestas raras: 3 preguntas, 1 minuto por pregunta y tantas respuestas como se te ocurran. Cada respuesta tiene una rareza oculta (1, 2, 3, 5 o 10 puntos) y cada punto te lleva un año atrás en el tiempo.

La especificación completa está en [`openspec/changes/mvp-back-to-nostalgia/`](openspec/changes/mvp-back-to-nostalgia/).

## Stack

- **Frontend:** Vite + React + TypeScript + Tailwind CSS v4
- **Backend:** Supabase (Postgres, Auth). La lógica del juego vive en funciones SQL.
- **Calidad:** ESLint, Prettier, Vitest + Testing Library, Playwright y SonarQube Community (Docker)
- **Despliegue:** Vercel (previews → Supabase dev, `main` → Supabase prod)

## Requisitos

- Node.js 24 o superior
- pnpm 12, a través de Corepack: `corepack pnpm <comando>`. Si tienes permisos de administrador, `corepack enable pnpm` te deja usar `pnpm` directamente.
- Docker Desktop, para SonarQube y para Supabase en local
- Un fichero `.env.local` con la URL y la clave pública de Supabase: copia `.env.example` y rellénalo con los valores de `pnpm exec supabase status` (con `pnpm db:start` arrancado). En local, los emails (enlaces para vincular o entrar) llegan a Mailpit: http://127.0.0.1:54324

## Comandos

| Comando                        | Qué hace                                              |
| ------------------------------ | ----------------------------------------------------- |
| `pnpm install`                 | Instala las dependencias                              |
| `pnpm dev`                     | Servidor de desarrollo en http://localhost:5173       |
| `pnpm build`                   | Comprueba los tipos y compila a `dist/`               |
| `pnpm typecheck`               | Comprueba los tipos de TypeScript                     |
| `pnpm lint` / `lint:fix`       | ESLint (sin avisos permitidos)                        |
| `pnpm format` / `format:check` | Formatea o comprueba con Prettier                     |
| `pnpm test`                    | Tests unitarios y de componentes                      |
| `pnpm test:coverage`           | Tests con cobertura (mínimo del 80 %), en `coverage/` |
| `pnpm db:start` / `db:stop`    | Arranca o para Supabase en local (requiere Docker)    |
| `pnpm db:reset`                | Recrea la base de datos local aplicando migraciones   |
| `pnpm db:test`                 | Tests pgTAP de `supabase/tests/`                      |
| `pnpm db:types`                | Regenera `src/api/database.types.ts`                  |
| `pnpm content:check`           | Valida `content/days/*.json`                          |
| `pnpm content:push --env dev`  | Carga el contenido (`local`, `dev` o `prod`)          |
| `pnpm sonar:up` / `sonar:down` | Arranca o para SonarQube en http://localhost:9000     |
| `pnpm sonar:scan`              | Analiza y falla si no se cumple el quality gate       |

### SonarQube en local

1. `pnpm sonar:up`. La primera vez tarda en arrancar entre 1 y 2 minutos.
2. `pnpm test:coverage`
3. Desde Git Bash, ejecuta `SONAR_ADMIN_PASSWORD='tu-contraseña' pnpm sonar:scan`.

La primera ejecución cambia la contraseña por defecto de `admin` (admin/admin) por la que indiques, y crea el quality gate **Back to Nostalgia**. SonarQube exige que la contraseña tenga al menos 12 caracteres, con mayúscula, minúscula, número y símbolo.

El quality gate exige:

- cobertura ≥ 80 %
- duplicación ≤ 3 %
- fiabilidad, seguridad y mantenibilidad con calificación A
- 100 % de security hotspots revisados

Los resultados se ven en http://localhost:9000.

> En Windows, `bash` puede apuntar a WSL. Ejecuta el escaneo desde Git Bash, o desde WSL con la integración de Docker Desktop activada.

## Entornos de Supabase

Organización `backtonostalgia`, región `eu-central-1` (Frankfurt), plan gratuito. Inicio de sesión anónimo activado en los dos.

| Entorno | Proyecto               | Ref                    |
| ------- | ---------------------- | ---------------------- |
| dev     | `backtonostalgia-dev`  | `smoujflatfseziqygvex` |
| prod    | `backtonostalgia-prod` | `rpgbezszwcavivasyhui` |

Las contraseñas de las bases de datos están en `supabase/.env.local`, que no se commitea. Pídeselas a quien creó los proyectos o cámbialas en el panel.

## Despliegue (Vercel)

Proyecto `backtonostalgia` en el equipo `back-to-nostalgia` de Vercel, conectado a este repositorio:

- Cada rama o pull request genera un _preview_ que usa Supabase **dev**.
- `main` se publica en producción (https://backtonostalgia.vercel.app) y usa Supabase **prod**.
- Variables: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (clave pública) por entorno, y `ENABLE_EXPERIMENTAL_COREPACK=1` para usar la versión de pnpm de `packageManager`.
- Los _previews_ están protegidos con el inicio de sesión de Vercel.

## CI (GitHub Actions)

Cada comprobación es un workflow independiente en `.github/workflows/`. Todos se ejecutan en cada push a `main`, en cada pull request contra `main` y a mano (`workflow_dispatch`), y comparten la preparación del entorno (`.github/actions/setup`):

| Workflow        | Comprueba                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------ |
| `format.yml`    | `pnpm format:check`                                                                        |
| `lint.yml`      | `pnpm lint` + `pnpm typecheck`                                                             |
| `test.yml`      | `pnpm test:coverage` y sube la cobertura como artefacto                                    |
| `build.yml`     | `pnpm build`                                                                               |
| `sonarqube.yml` | Levanta un SonarQube Community efímero, genera su propia cobertura y exige el quality gate |

El workflow de SonarQube no depende de `test.yml`: genera su propia cobertura para poder ejecutarse por separado. No necesita secretos, porque el servidor se crea y se destruye en cada ejecución. Como no guarda histórico, el quality gate se evalúa sobre todo el código, no solo sobre el código nuevo.

Para que un PR no se pueda fusionar si algo falla, marca los cinco checks como obligatorios en la protección de la rama `main`.

## Flujo de trabajo con IA (OpenSpec)

- `/opsx:propose <idea>` crea una propuesta nueva con specs, diseño y tareas.
- `/opsx:apply` implementa las tareas del cambio activo.
- `/opsx:archive` archiva el cambio terminado y actualiza `openspec/specs/`.

Además de OpenSpec se usan CodeGraph (navegación del código; ejecuta `codegraph init` cuando haya código), Context7 (documentación de librerías) y `playwright-cli` (pruebas en el navegador).

## Repositorio

El repositorio **debe ser privado**: `content/` contendrá las respuestas y sus rarezas.
