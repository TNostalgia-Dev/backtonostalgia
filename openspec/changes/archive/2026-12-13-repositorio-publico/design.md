# Design

## Context

- **README actual.** Unas 230 líneas para quien desarrolla: requisitos, tabla de comandos, SonarQube, trabajo en local, Docker, entornos de Supabase con sus refs, código de cuenta, despliegue en Vercel, CI, OpenSpec, el repositorio de contenido y su formato, y los hechos del año. Ningún fichero del repositorio enlaza a sus secciones, fuera del propio README.
- **GitHub** (consultado el 2026-12-12 con `gh api`):
  - repositorio público, con issues activados y sin licencia;
  - escaneo de secretos, protección al hacer push, alertas de Dependabot, actualizaciones de seguridad y aviso privado de vulnerabilidades: todo desactivado;
  - `delete_branch_on_merge: false` y sin temas;
  - permisos de los workflows en solo lectura;
  - una regla (ruleset) en `main` que exige PR y los siete checks, con bypass solo para el administrador de la organización;
  - 16 ramas remotas ya fusionadas;
  - un PR abierto de Dependabot (#37), cuya rama hay que conservar.
- **Contenido en el historial.** Cinco commits (de `8cc4f32` a `0e4e63d`) tocaron `content/days/`, con días del 2026-11-28 al 2026-12-27. Comparados con el repositorio privado, ninguna pregunta de los días del 2026-12-12 en adelante coincide, pero las de los días ya jugados sí.
- **Configuración fuera del código.** El hook "Before User Created" y el límite de altas anónimas se configuran en el panel de Supabase (en local, en `supabase/config.jsonc`). La protección de los previews se configura en el panel de Vercel. El README los da por hechos, pero nada lo comprueba.

## Goals / Non-Goals

**Goals:**
- Que el README sirva a quien llega desde GitHub (qué es, jugar, captura) y que lo de operaciones siga existiendo, sin perder nada, en un documento aparte.
- Que cada ajuste de seguridad del repositorio se pueda comprobar con un comando, no solo mirando el panel.
- Que reutilizar una pregunta ya publicada sea un error que se detecta solo.

**Non-Goals:**
- Reescribir el historial de git.
- Automatizar en el CI la comprobación de los ajustes de GitHub, Supabase o Vercel: se hace una vez en este cambio y queda documentada.

## Decisions

### 1. README de portada y `docs/DESARROLLO.md`

```
README.md (portada)                         docs/DESARROLLO.md (todo lo que había)
------------------------------------        ------------------------------------------
# Back to Nostalgia + lema                  Requisitos · Comandos · SonarQube
captura de la portada (móvil)               Trabajar en local · Docker
[Jugar] -> backtonostalgia.vercel.app       Entornos de Supabase · Código de cuenta
Cómo se juega (3 pasos)                     Despliegue · CI · OpenSpec
Características                             Repositorio de contenido y su formato
Hecho con (stack)                           Hechos del año
Arrancarlo en local (5 líneas + enlace)     Preguntas vetadas (decisión 4)
Fallos y seguridad (email, SECURITY.md)
Licencia · Créditos
```

- `DESARROLLO.md` empieza con el texto del README actual movido tal cual, con los enlaces internos corregidos. Así no se pierde nada y el diff de la mudanza se puede revisar.
- La captura es de la portada de producción en móvil (390 × 844) y se guarda en `docs/img/`. Se hace sin pulsar "Jugar", así que no crea ninguna identidad en producción.
- En español, como el juego y el resto del repositorio.
- Sin badges de servicios externos que carguen imágenes de terceros: no hacen falta y el proyecto evita rastreos.

### 2. `LICENSE`: todos los derechos reservados

- Texto en español, corto. "Copyright © 2026 Back to Nostalgia. Todos los derechos reservados." Después, qué se permite (ver el código en GitHub y hacer fork dentro de GitHub, como dicen sus condiciones de uso) y qué no (copiarlo, modificarlo, distribuirlo o publicarlo, en todo o en parte, sin permiso por escrito).
- Una sección "Componentes de terceros":
  - las fuentes Kanit y VT323 (SIL Open Font License);
  - las fotos de los hechos (licencias de cada autor, en `/creditos`);
  - las dependencias de npm, cada una con la suya.
- GitHub no detectará una licencia estándar y mostrará "View license". Es lo esperado.
- **Alternativa descartada:** MIT, AGPL o PolyForm. Decisión del usuario: no quiere que terceros reutilicen el código.

### 3. `SECURITY.md`

- Cómo avisar: el aviso privado de GitHub ("Report a vulnerability" en la pestaña Security) o el email tnosltalgia.dev@gmail.com.
- Alcance: la web de producción, la API de Supabase del juego y el código del repositorio. Fuera de alcance: ataques de denegación de servicio, ingeniería social y los servicios de Supabase o Vercel en sí.
- Normas:
  - no acceder ni modificar datos de otros jugadores (usar tu propia cuenta);
  - no automatizar peticiones masivas contra producción;
  - no publicar el fallo hasta que esté corregido.
- Se responde en cuanto se pueda, sin prometer plazos que un proyecto pequeño no puede garantizar.

### 4. Preguntas vetadas con huellas

```
git history (content/days/*.json, todas las versiones)
   |  scripts/content/retired-prompts.ts  (se ejecuta una vez y su salida se commitea)
   v
scripts/content/retired-prompts.json  =  ["<sha256 de la pregunta normalizada>", ...]
   |
   v
load.ts: para cada día posterior al día de juego en curso,
         sha256(normalizar(prompt)) en la lista  ->  error "pregunta ya publicada"
```

- La normalización es la de las respuestas: sin mayúsculas, sin tildes ni diéresis, conservando la ñ y con los espacios reducidos. Se reutiliza `src/domain/normalize.ts`.
- Solo cuenta para los días posteriores al día de juego en curso: los ya jugados las usaron legítimamente cuando aún estaban en el repositorio.
- El generador recorre todas las versiones de cada fichero de `content/days/` en el historial (`git log --all -- content/days` + `git show`), no solo la última.
- Una huella de una pregunta corta se podría adivinar probando, pero esas preguntas ya son públicas en el historial: el fichero no revela nada nuevo y evita volver a publicarlas en `main`.
- **Alternativa descartada:** guardar la lista en el repositorio privado de contenido. Ese repositorio es solo de datos; la regla vive con el validador, que está aquí.

### 5. Ajustes de GitHub con `gh api`

| Ajuste | Llamada | Comprobación |
|---|---|---|
| Borrar rama al fusionar (los issues siguen activados) | `PATCH /repos/{repo}` con `delete_branch_on_merge=true` | `gh repo view --json hasIssuesEnabled,deleteBranchOnMerge` |
| Escaneo de secretos y protección al hacer push | `PATCH /repos/{repo}` con `security_and_analysis` | `.security_and_analysis` en `GET /repos/{repo}` |
| Alertas de Dependabot | `PUT /repos/{repo}/vulnerability-alerts` | `GET` → 204 |
| Actualizaciones de seguridad | `PUT /repos/{repo}/automated-security-fixes` | `GET` → `enabled: true` |
| Aviso privado de vulnerabilidades | `PUT /repos/{repo}/private-vulnerability-reporting` | `GET` → `enabled: true` |
| Temas | `PUT /repos/{repo}/topics` | `gh repo view --json repositoryTopics` |

- Temas: `game`, `daily-game`, `word-game`, `trivia`, `spanish`, `react`, `typescript`, `vite`, `supabase`, `pwa`.
- Algunas llamadas pueden pedir más permisos para el token de `gh` (`gh auth refresh -s admin:repo_hook`). Si es así, se le pide al usuario que lo ejecute con `! gh auth refresh …`.
- Se borran las ramas remotas fusionadas en `main` (`git branch -r --merged origin/main`), salvo `main` y las ramas con un PR abierto.
- **Issues: se mantienen activados.** Al aplicar el cambio había 6 issues abiertos del equipo (#42 a #48) y el usuario decidió conservarlos y seguir usándolos. GitHub no permite limitar los issues de un repositorio público a sus colaboradores (solo de forma temporal, hasta 6 meses, con las "interaction limits"), así que cualquier persona con cuenta puede abrir uno. El README pide avisar de los fallos por email y SECURITY.md pide no publicar vulnerabilidades en issues.

**Resultado (13 de diciembre de 2026):**

| Comprobación | Valor |
|---|---|
| `hasIssuesEnabled` / `deleteBranchOnMerge` | `true` / `true` |
| `secret_scanning` / `secret_scanning_push_protection` | `enabled` / `enabled` |
| `dependabot_security_updates` | `enabled` |
| `GET vulnerability-alerts` | `204` |
| `GET automated-security-fixes` | `{"enabled":true,"paused":false}` |
| `GET private-vulnerability-reporting` | `{"enabled":true}` |
| Temas | `daily-game`, `game`, `pwa`, `react`, `spanish`, `supabase`, `trivia`, `typescript`, `vite`, `word-game` |
| Ramas remotas | borradas las 19 fusionadas; quedan `main` y `dependabot/npm_and_yarn/menores-y-parches-60cd2dd143` (PR #37) |

### 6. Repaso de Supabase prod y Vercel

- **Supabase:** leer la configuración de Auth de dev y prod con la Management API (`GET /v1/projects/{ref}/config/auth`), con el token de `supabase login`. Se consulta en la documentación de Supabase el nombre exacto de cada campo. Se comprueba:
  - que el hook `before_user_created` está activado y apunta a `private.hook_only_anonymous_signups`;
  - que las altas anónimas están activadas, con un límite por IP;
  - que la URL del sitio es la de producción en prod.
- **Vercel:** pedir con `curl` la URL del último preview (en el log del job "Deploy" de un PR) sin sesión y comprobar que responde con 401 o con la página de inicio de sesión de Vercel. Pedir producción y comprobar el 200.
- Lo que no coincida se corrige con el visto bueno del usuario y se anota aquí. Lo que no se pueda leer por falta de acceso se apunta como pendiente, sin darlo por bueno.

**Resultado del repaso (13 de diciembre de 2026).** Auth, leída con `GET /v1/projects/{ref}/config/auth`:

| Campo | dev (`smoujflatfseziqygvex`) | prod (`rpgbezszwcavivasyhui`) | Esperado |
|---|---|---|---|
| `hook_before_user_created_enabled` | `true` | `true` | `true` |
| `hook_before_user_created_uri` | `pg-functions://postgres/private/hook_only_anonymous_signups` | igual | esa función |
| `external_anonymous_users_enabled` | `true` | `true` | `true` |
| `rate_limit_anonymous_users` (altas por hora e IP) | `30` | `30` | con límite (30, como en local) |
| `site_url` | `http://localhost:5173` | `https://backtonostalgia.vercel.app` | prod: la de producción |
| `uri_allow_list` | `localhost` y los previews de Vercel | solo producción | — |
| `external_email_enabled` | `true` | `true` | `true` (lo usa el código de cuenta) |
| `security_captcha_enabled` | `false` | `false` | — (captcha fuera de alcance) |

Todo coincide con la documentación: no hay nada que corregir.

Vercel, pedido con `curl` sin sesión:

| URL | Respuesta |
|---|---|
| Preview del PR #60 (`backtonostalgia-d2q6n8xfn-tnostalgia-dev.vercel.app`) | `302` a `https://vercel.com/sso-api?...`: el inicio de sesión de Vercel |
| Producción `/`, `/privacidad`, `/no-existe` y `/sw.js` | `200`, cada una con `Content-Security-Policy` (con `frame-ancestors 'none'`), `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `X-Content-Type-Options: nosniff` y `Referrer-Policy: strict-origin-when-cross-origin`; además `Strict-Transport-Security` |

### 7. Versión 1.0.0

`package.json` pasa de `0.1.0` a `1.0.0`. No se publica en npm (`"private": true`) y no hay changelog.

## Risks / Trade-offs

- [La protección al hacer push bloquea un falso positivo] → Se puede saltar desde el propio mensaje de GitHub indicando el motivo. En los tests solo hay claves de prueba con formato no real (`sb_secret_prueba`).
- [Los PRs de seguridad de Dependabot rompen el CI] → Pasan por los mismos checks obligatorios que cualquier PR.
- [El titular del copyright es una marca, no una persona] → Coherente con la política de privacidad. Si hiciera falta defender el código, el titular real son sus autores. Habría que revisarlo si se crea una empresa.
- [Un fork de GitHub expone el código igual] → Las condiciones de GitHub lo permiten en repos públicos; la licencia impide usarlo fuera.
- [Una pregunta casi igual a una vetada pasa la comprobación] → Solo se comparan preguntas idénticas tras normalizar. Reescribirla de verdad es justo lo que se busca.
