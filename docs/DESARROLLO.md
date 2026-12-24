# Back to Nostalgia: desarrollo

Guía para quien desarrolla o mantiene el juego. La presentación del proyecto está en el [README](../README.md).

Juego web diario de respuestas raras: 3 preguntas, 1 minuto por pregunta y tantas respuestas como se te ocurran. Cada respuesta tiene una rareza oculta (1, 2, 3, 5 o 10 puntos) y cada punto te lleva un año atrás en el tiempo.

La especificación está en [`openspec/specs/`](../openspec/specs/). Los cambios ya terminados, con su propuesta, diseño y tareas, están en [`openspec/changes/archive/`](../openspec/changes/archive/).

## Stack

- **Frontend:** Vite + React + TypeScript + Tailwind CSS v4
- **Backend:** Supabase (Postgres, Auth y una Edge Function). La lógica del juego vive en funciones SQL. La Edge Function `account-code` crea los códigos de cuenta.
- **Calidad:** ESLint, Prettier, Vitest + Testing Library, Playwright y SonarQube Community (Docker)
- **Despliegue:** Vercel (previews → Supabase dev, `main` → Supabase prod)

## Requisitos

- Node.js 24 o superior
- pnpm 12, a través de Corepack: `corepack pnpm <comando>`. Si tienes permisos de administrador, `corepack enable pnpm` te deja usar `pnpm` directamente.
- La CLI de Supabase con sesión iniciada: `pnpm exec supabase login`
- Un fichero `.env.local` con la URL y la clave pública de Supabase dev: copia `.env.example` y rellena la clave con la _publishable_ de `pnpm exec supabase projects api-keys --project-ref smoujflatfseziqygvex`
- Para validar o cargar el contenido, el repositorio privado `TNostalgia-Dev/backtonostalgia-contenido` clonado junto a este (`../backtonostalgia-contenido`). Si lo clonas en otro sitio, indica su carpeta `days/` con la variable de entorno `BN_CONTENT_DIR` (por ejemplo, `BN_CONTENT_DIR=../contenido/days pnpm content:check`) o con `--dir`. Los hechos del año están en su carpeta `years/`, que se indica con `BN_FACTS_DIR` o con `--dir`. No se lee de `.env.local`.
- Docker Desktop es **opcional**. Solo hace falta para SonarQube en local (`sonar:up`) y para Supabase en local (`db:start`), por ejemplo para depurar un e2e o un test pgTAP que falla en CI. Ver [Trabajar en local](#trabajar-en-local).

## Comandos

| Comando                         | Qué hace                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                  | Instala las dependencias                                                                                                                                                        |
| `pnpm dev`                      | Servidor de desarrollo en http://localhost:5173                                                                                                                                 |
| `pnpm build`                    | Comprueba los tipos y compila a `dist/`                                                                                                                                         |
| `pnpm typecheck`                | Comprueba los tipos de TypeScript                                                                                                                                               |
| `pnpm lint` / `lint:fix`        | ESLint (sin avisos permitidos)                                                                                                                                                  |
| `pnpm format` / `format:check`  | Formatea o comprueba con Prettier                                                                                                                                               |
| `pnpm test`                     | Tests unitarios y de componentes                                                                                                                                                |
| `pnpm test:coverage`            | Tests con cobertura (mínimo del 80 %), en `coverage/`                                                                                                                           |
| `pnpm test:e2e`                 | Tests de Playwright contra Supabase local (Docker)                                                                                                                              |
| `pnpm db:start` / `db:stop`     | Arranca o para Supabase en local (requiere Docker)                                                                                                                              |
| `pnpm db:reset`                 | Recrea la base de datos local aplicando migraciones                                                                                                                             |
| `pnpm db:test`                  | Tests pgTAP de `supabase/tests/` (requiere Docker)                                                                                                                              |
| `pnpm db:types`                 | Regenera `src/api/database.types.ts` desde dev                                                                                                                                  |
| `pnpm content:check`            | Valida los días del repositorio de contenido; `--todos` muestra los avisos de todos los días                                                                                    |
| `pnpm content:push --env dev`   | Carga el contenido (`local`, `dev` o `prod`); `--from AAAA-MM-DD` carga solo desde ese día; también admite `--todos`                                                            |
| `pnpm content:retired`          | Regenera la lista de preguntas vetadas desde el historial de git; ver [Preguntas vetadas](#preguntas-vetadas)                                                                   |
| `pnpm content:facts:check`      | Valida los hechos del año (`--complete`: cada año de 1800 a 2026 con un hecho revisado)                                                                                         |
| `pnpm content:facts:images`     | Busca imagen en cascada para los hechos sin imagen (`--from AAAA --to AAAA`)                                                                                                    |
| `pnpm content:facts:review`     | Hoja de revisión local en http://127.0.0.1:4177 (`--from AAAA --to AAAA`)                                                                                                       |
| `pnpm content:facts:push`       | Publica los hechos revisados y sus imágenes (`--env local\|dev\|prod`, `--confirm-prod`, `--from`, `--to`)                                                                      |
| `pnpm content:facts:verify`     | Comprueba los enlaces "Más información" y genera la hoja de miniaturas de cada año en `.cache/verify/AAAA.png` (`--from AAAA --to AAAA`, `--links-only`)                        |
| `pnpm content:facts:approve`    | Aprobación del agente: marca como revisados los hechos indicados si el año es válido y sus enlaces existen (`--year AAAA --ids AAAA-NN,…`)                                      |
| `pnpm content:facts:candidates` | Busca imágenes en Commons para un hecho y genera una hoja de candidatas numeradas en `.cache/candidates/` (`--query "…"`, `--limit 15`)                                         |
| `pnpm content:facts:set-image`  | Pone en un hecho un fichero de Commons elegido a mano, con su licencia y autor leídos de Commons, o la ilustración (`--year --id --file "File:…" --alt "…"` o `--illustration`) |
| `pnpm admin:block-name`         | Retira un nombre ofensivo del ranking y lo bloquea (`--env local\|dev\|prod`, `--confirm-prod`); ver [Retirar un nombre ofensivo](#retirar-un-nombre-ofensivo)                  |
| `pnpm sonar:up` / `sonar:down`  | Arranca o para SonarQube en http://localhost:9000                                                                                                                               |
| `pnpm sonar:scan`               | Analiza y falla si no se cumple el quality gate                                                                                                                                 |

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

Si el quality gate falla, `sonar:scan` muestra la causa al final: las condiciones que no se cumplen, con su valor y su umbral, y el detalle que las explica:

- bugs, vulnerabilidades o issues de mantenibilidad, con fichero y línea;
- security hotspots sin revisar;
- ficheros con menos cobertura o con más duplicación.

El script sigue terminando con error. El informe está en `scripts/sonar/`.

> En Windows, `bash` puede apuntar a WSL. Ejecuta el escaneo desde Git Bash, o desde WSL con la integración de Docker Desktop activada.

## Trabajar en local

Por defecto, en local se trabaja contra **Supabase dev** (`backtonostalgia-dev`), que solo usamos nosotros para probar. No hace falta Docker.

1. `pnpm exec supabase login` y `pnpm exec supabase link --project-ref smoujflatfseziqygvex`. Enlaza siempre con **dev**, nunca con prod: `db push --remote` actúa sobre el proyecto enlazado.
2. `.env.local` a partir de `.env.example` (ver [Requisitos](#requisitos)) y `pnpm dev`.
3. Contenido: `pnpm content:push --env dev`, con el repositorio de contenido clonado (ver [Requisitos](#requisitos)).
4. Migraciones:
   - `pnpm exec supabase migration new <nombre>` y escribes el SQL a mano. `supabase db diff` necesita Docker.
   - `pnpm exec supabase db push --remote` las aplica a dev (prueba antes con `--dry-run`) y luego `pnpm db:types` regenera los tipos. Primero el `db push`: los tipos salen de lo que hay en dev.
   - Sin `--remote`, la CLI 3 aplica las migraciones al Supabase **local**, no a dev.
   - Una migración rota en dev se corrige con otra migración. La CI comprueba las migraciones desde cero en cada PR.
5. Código de cuenta: "Crear código de cuenta" llama a la Edge Function `account-code` del proyecto al que apunta `.env.local`. Si la cambias, despliégala en dev (ver [Código de cuenta](#código-de-cuenta)). Con Supabase local, `pnpm db:start` la sirve desde `supabase/functions/` y recarga los cambios.

### Lo que necesita Docker

- **Tests e2e** (`pnpm test:e2e`): solo contra Supabase local (`pnpm db:start`). Cargan su propio reto del día con `content_upsert_day`, así que se niegan a ejecutarse contra otro Supabase. Arrancan su propio Vite en el puerto 5174 con la URL y la clave de `supabase status`, sin leer `.env.local`, así que puedes tener `pnpm dev` abierto contra dev a la vez. La CI los ejecuta en cada PR.
- **Tests pgTAP** (`pnpm db:test`): `supabase test db` ejecuta `pg_prove` en un contenedor, también contra una base de datos remota. La CI los ejecuta en cada PR.
- **SonarQube** (`pnpm sonar:up`): solo para revisar en local un fallo del quality gate. La CI lo ejecuta en cada PR.

## Entornos de Supabase

Organización `backtonostalgia`, región `eu-central-1` (Frankfurt), plan gratuito. Inicio de sesión anónimo activado en los dos.

| Entorno | Proyecto               | Ref                    |
| ------- | ---------------------- | ---------------------- |
| dev     | `backtonostalgia-dev`  | `smoujflatfseziqygvex` |
| prod    | `backtonostalgia-prod` | `rpgbezszwcavivasyhui` |

Las contraseñas de las bases de datos están en `supabase/.env.local`, que no se commitea. Pídeselas a quien creó los proyectos o cámbialas en el panel.

### Código de cuenta

El juego no envía emails. Para jugar con la misma cuenta en varios dispositivos, el jugador crea un código de cuenta: la Edge Function `account-code` le pone a su cuenta un email sintético (`@cuentas.backtonostalgia.invalid`, que nunca recibe nada) y una contraseña, y el código es la suma de los dos. Además de las migraciones, cada entorno necesita:

1. **La función desplegada.** Se despliega a mano, como las migraciones, primero en dev y luego en prod:
   - `pnpm exec supabase functions deploy account-code --remote=smoujflatfseziqygvex` (dev)
   - `pnpm exec supabase functions deploy account-code --remote=rpgbezszwcavivasyhui` (prod)
2. **El hook "Before User Created" activado** en Authentication → Hooks, con la función de Postgres `private.hook_only_anonymous_signups`. Rechaza cualquier alta que no sea anónima. En local lo activa `supabase/config.jsonc`.

El proveedor Email de Auth debe seguir activado, porque el inicio de sesión con el código usa email y contraseña.

### Retirar un nombre ofensivo

El ranking global solo lo ven y lo forman los jugadores con nombre, así que un nombre ofensivo lo ve todo el que juega con nombre. Para retirarlo:

```sh
pnpm admin:block-name --env prod --confirm-prod "Nombre"
```

- Quita el nombre a quien lo tenga, también en sus variantes (mayúsculas, tildes, espacios, `_`, `.` y `-`), y lo bloquea para que nadie pueda volver a ponérselo. Si lo intenta, ve "Ese nombre no está disponible. Elige otro."
- El jugador conserva su cuenta, su racha, sus puntos y sus grupos, y puede elegir otro nombre.
- Funciona aunque nadie tenga el nombre (para bloquearlo antes de que alguien se lo ponga) y se puede repetir sin efectos.
- Usa la clave secreta del proyecto (como `content:push`), así que solo lo lanza una persona del equipo desde su máquina. En producción exige `--confirm-prod`. Prueba antes con `--env local` o `--env dev`.
- Los nombres bloqueados están en `private.blocked_usernames`, sin relación con ninguna cuenta. Para desbloquear uno, borra su fila a mano.
- Los nombres de los grupos y de sus miembros no se moderan así: solo los ven los miembros, y el administrador del grupo puede expulsar.

## Despliegue (Vercel)

Proyecto `backtonostalgia` en el equipo `tnostalgia-dev` de Vercel (plan Hobby). No usa la integración de Git de Vercel (`git.deploymentEnabled: false` en `vercel.json`). Despliega el workflow `deploy.yml` con un token de ese equipo, guardado en los secrets del repositorio `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`. Si el token caduca, crea otro en la cuenta del equipo y actualiza `VERCEL_TOKEN`.

- Cada pull request contra `main` genera un _preview_ que usa Supabase **dev**.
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

El dashboard de ese servidor desaparece al acabar el job. Por eso, si el quality gate falla, la causa se muestra en tres sitios:

- al final del log del paso "Analizar y comprobar quality gate";
- en el resumen del job;
- como anotaciones en la pestaña _Files changed_ del PR, hasta 10.

Para que un PR no se pueda fusionar si algo falla, marca los cinco checks como obligatorios en la protección de la rama `main`.

## Flujo de trabajo con IA (OpenSpec)

- `/opsx:propose <idea>` crea una propuesta nueva con specs, diseño y tareas.
- `/opsx:apply` implementa las tareas del cambio activo.
- `/opsx:archive` archiva el cambio terminado y actualiza `openspec/specs/`.

Además de OpenSpec se usan CodeGraph (navegación del código; ejecuta `codegraph init` cuando haya código), Context7 (documentación de librerías) y `playwright-cli` (pruebas en el navegador).

## Repositorio

Este repositorio es **público** y no debe contener el contenido del juego. Las preguntas, las respuestas y sus rarezas viven en el repositorio privado `TNostalgia-Dev/backtonostalgia-contenido`. `content/` está en `.gitignore` para que no se suba por error.

### Formato del contenido

Cada día es un fichero `days/AAAA-MM-DD.json` del repositorio de contenido. Desde el 2026-12-05, cada pregunta declara su tipo (`kind`) y cada respuesta puede tener alias:

```json
{
  "questions": [
    {
      "kind": "categoria",
      "prompt": "…",
      "answers": [{ "label": "Nevera", "tier": "siempre", "aliases": ["Frigorífico", "Frigo"] }]
    },
    { "kind": "cerrada", "prompt": "…", "answers": ["…"] },
    { "kind": "propiedad", "prompt": "…", "answers": ["…"] }
  ]
}
```

- **Tipos**, en este orden cada día: `categoria` (todos los miembros que existen, sin mínimo), `cerrada` (el 100 % de un conjunto acotado, sin mínimo) y `propiedad` (al menos 300 respuestas).
- **Alias**: otras formas de escribir la misma respuesta (sinónimos, plurales, nombres en otras lenguas). Al enviar un alias, se acepta a la primera como su forma principal, que es la que se muestra, y puntúa una sola vez.
- Cada forma (principal o alias), tras normalizar, es única en su pregunta, y el singular y el plural de una respuesta no pueden ser dos respuestas: uno es alias del otro.
- Los días anteriores conservan sus reglas: al menos 25 respuestas antes del 2026-11-29 y 50 desde entonces, sin tipos ni alias.

`pnpm content:check` valida todo esto y avisa, sin fallar, de las formas casi iguales de respuestas distintas (las que la sugerencia podría confundir: una letra de diferencia hasta 7 caracteres y dos desde 8, con la misma primera letra si la más corta tiene menos de 7) y de los plurales en -ces sin su singular como alias. Desde el 2026-12-08 también avisa de las preguntas de propiedad de lugar ("Cosas que hay en…") que no aceptan alguna palabra general: personas, trabajadores, tienda, comida, bebida, seguridad, baño y luz (o formas equivalentes como gente, empleados, aseos o luces). Si la palabra no encaja en el lugar, el aviso se puede ignorar.

Las formas casi iguales de dos respuestas dan un solo aviso, que cita la pareja de formas más parecida y dice cuántas más hay ("y 2 parejas de formas más"). Por defecto, `content:check` y `content:push` muestran solo los avisos de los días posteriores al día de juego en curso (el que empieza a las 09:00, hora de Madrid), que son los que aún se pueden cambiar, con un resumen del número de avisos de cada día. Con `--todos` muestran los de todos los días. Los errores se comprueban siempre en todos los días.

### Preguntas vetadas

Entre el 2026-11-28 y el 2026-12-27, los días del juego estuvieron en `content/days/` de este repositorio (se borraron en `0e4e63d`). Como el repositorio es público, esas preguntas, con sus respuestas y rarezas, se pueden leer en el historial de git y **no se pueden volver a usar**.

- `pnpm content:check` y `pnpm content:push` fallan si un día posterior al día de juego en curso usa una de esas preguntas, aunque cambien las mayúsculas, las tildes o los espacios. El error indica el día y la pregunta, y `content:push` no carga nada. Los días ya jugados no cuentan: usaron esas preguntas cuando aún estaban en el repositorio.
- La comparación usa `scripts/content/retired-prompts.json`, con la huella SHA-256 de cada pregunta normalizada, sin el texto. Solo se comparan preguntas idénticas tras normalizar: para reutilizar la idea, reescríbela de verdad.
- Si alguna vez se vuelve a subir contenido por error, regenera la lista y commitéala:

  ```sh
  pnpm content:retired
  ```

  Recorre todas las versiones de `content/days/*.json` en todas las ramas del historial.

### Contenido citado en el repositorio

Los specs, los tests y los documentos de OpenSpec usan **ejemplos inventados**, nunca preguntas ni respuestas del repositorio de contenido. Al describir un fallo del contenido, se nombran los ficheros y los requisitos, no las preguntas ni las respuestas.

- `pnpm content:check` y `pnpm content:push` fallan si un día, desde el día de juego en curso (incluido), está citado en un fichero de este repositorio. Cuenta como cita:
  - el enunciado de una pregunta, si tiene dos o más palabras;
  - una respuesta "Retro", "Vintage" o la Reliquia en un fichero que también contiene el enunciado de su pregunta.

  La comparación ignora mayúsculas y tildes y solo cuenta palabras completas. El error indica el día, el texto y el fichero, y `content:push` no carga nada.

- Se revisan los ficheros de texto que git no ignora, commiteados o no: un cambio de OpenSpec recién escrito también cuenta. Quedan fuera `openspec/changes/archive/` (historial ya publicado) y los binarios.
- Para corregirlo, cambia el ejemplo por uno inventado y comprueba antes que no está en el repositorio de contenido. Si la cita está en `openspec/specs/`, hazlo con un cambio de OpenSpec que modifique ese requisito.

### Hechos del año

La pantalla final muestra un hecho histórico positivo del año de destino, con su imagen. Los hechos viven en `years/AAAA.json` del repositorio de contenido, de 1800 a 2026, con un objetivo de unos 20 por año (máximo 25):

```json
{
  "year": 1934,
  "facts": [
    {
      "id": "1934-03",
      "text": "…",
      "category": "musica",
      "scope": "espana",
      "more_info": "https://es.wikipedia.org/wiki/…",
      "wikidata": "Q…",
      "related": ["Q…"],
      "image": null,
      "reviewed": null
    }
  ]
}
```

- **Campos**:
  - `category`: `ciencia`, `tecnologia`, `arte`, `musica`, `cine`, `deporte` o `vida`;
  - `scope`: `espana`, `latinoamerica` o `internacional`;
  - `more_info`: el artículo concreto del tema, que es el enlace "Más información";
  - `wikidata` y `related`: opcionales, alimentan la búsqueda de imagen.
- **Cantidad**: al menos 10 hechos por año y como mucho 25. `content:facts:check` avisa de los años con menos de 10.
- **Solo hechos positivos**: sin guerras, muertes, catástrofes, crímenes, epidemias ni política partidista. `content:facts:check` avisa de las palabras de riesgo y de los años en que menos de un tercio de los hechos son de España o Latinoamérica.
- **Imágenes**: solo dominio público, CC0, CC BY y CC BY-SA, con autor si la licencia lo exige y texto alternativo. `image: null` muestra la ilustración de la categoría. Al publicarlas se reducen a 960 px como máximo, sin recortar, y se pasan a WebP.
- **Imagen que corresponde al hecho**: una foto del momento o del objeto del hecho; si no, la obra; la persona protagonista solo si el hecho trata de ella; y si no hay nada de eso, la ilustración. Nunca una imagen de otro objeto, lugar o época. Si la de la cascada no corresponde, `content:facts:candidates` y `content:facts:set-image` ayudan a elegir otra mirando. Los criterios completos están en `years/CRITERIOS.md` del repositorio de contenido.
- **Revisión**: `reviewed` es la huella del texto, el enlace y la imagen. Si cambia cualquiera de los tres, el hecho vuelve a quedar pendiente. Solo se publican los hechos revisados. Revisa una persona en la hoja (`content:facts:review`) o el agente con `content:facts:approve`, después de comprobar cada hecho según `years/CRITERIOS.md`.

Flujo de una tanda de años:

1. Investigar los hechos y escribirlos en `years/AAAA.json`. Comprobar con `pnpm content:facts:check`.
2. `pnpm content:facts:images --from 1950 --to 1959`. Prueba Wikidata, después Commons y después Openverse, y deja la primera candidata válida. Wikimedia pide un contacto en el User-Agent: por defecto es la web pública del juego, y `BN_FACTS_USER_AGENT` lo cambia. Las respuestas se guardan en `.cache/` del repositorio de contenido.
3. `pnpm content:facts:verify --from 1950 --to 1959`. Falla si un enlace no existe o es una desambiguación, y deja en `.cache/verify/AAAA.png` una hoja con la miniatura, el id y el texto de cada hecho, para mirar si cada imagen corresponde a su hecho.
4. Revisar: en la hoja de `pnpm content:facts:review --from 1950 --to 1959` se aprueba cada hecho, se rechaza su imagen (y se vuelve al paso 2 para buscar otra) o se rechaza el hecho; o bien el agente aprueba con `pnpm content:facts:approve --year 1953 --ids 1953-01,1953-04` los hechos que ha comprobado.
5. `pnpm content:facts:push --env dev` y, con el visto bueno, `--env prod --confirm-prod`. En dev y prod la carga exige al menos un hecho revisado en cada año de 1800 a 2026. Al final publica los créditos de cada década tocada en `credits/<década>.json` del bucket, que es lo que lee la página `/creditos` (sin sesión). Si la carga dice que retira hechos aprobados y después cambiados, apruébalos de nuevo antes de cargar.
