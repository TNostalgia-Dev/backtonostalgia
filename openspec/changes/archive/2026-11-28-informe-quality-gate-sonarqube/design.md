# Design

## Context

- `scripts/sonar-scan.sh` ejecuta `sonarsource/sonar-scanner-cli` en Docker con `-Dsonar.qualitygate.wait=true`. Si el gate falla, el scanner sale con código 3 y, como el script tiene `set -e`, el script termina ahí. Si falla por otro motivo (red, configuración, timeout), sale con otro código distinto de 0.
- El token de análisis lo genera `scripts/sonar-setup.sh`. Las credenciales de admin (`SONAR_ADMIN_PASSWORD`) ya están en el entorno del script, tanto en local como en CI.
- El scanner escribe `report-task.txt` (con `ceTaskId`, `serverUrl`, `dashboardUrl`…) en su directorio de trabajo. La imagen `sonar-scanner-cli` lo pone en `/tmp/.scannerwork`, fuera del volumen montado, así que `sonar-scan.sh` pasa `-Dsonar.working.directory=/usr/src/.scannerwork` para que quede en la raíz del repo. Como el contenedor no corre como root, el script crea antes `.scannerwork` con permiso de escritura para todos. Ambas cosas se descubrieron en la verificación 4.2.
- En CI el servidor es efímero y el gate se evalúa sobre todo el código. En local el servidor es persistente (volúmenes de `docker-compose.sonar.yml`) y puede guardar análisis anteriores y hotspots ya revisados.
- `scripts/content/*.ts` ya se ejecuta con `node` directamente (Node ≥ 24 elimina los tipos) y se prueba con Vitest (`scripts/**/*.test.ts`). `tsconfig.node.json` y ESLint ya cubren `scripts/**/*.ts`.

## Goals / Non-Goals

**Goals:**

- Que un fallo del gate se pueda diagnosticar solo leyendo el log del job, sin reproducirlo en local.
- Que el informe sea fiel al análisis que acaba de fallar, no a uno anterior.
- Que el formateo del informe tenga tests, sin necesitar un SonarQube para ejecutarlos.

**Non-Goals:**

- Sustituir el dashboard de SonarQube: el informe se limita a lo que explica el fallo.
- Informar cuando el gate pasa, ni de issues que no afectan a ninguna condición fallida.
- Reintentos o tolerancia a un servidor caído: si no responde, se avisa y ya está.

## Decisions

### 1. El informe es un script de Node en TypeScript (`scripts/sonar/report.ts`), no bash + `jq`

Hay que combinar varias respuestas JSON (condiciones, issues, hotspots, medidas). En bash eso exige `jq`, que viene en los runners de Ubuntu pero no en Git Bash para Windows, y el proyecto se desarrolla en Windows. Node 24 ya es requisito y trae `fetch`.

- *Alternativa descartada:* bash + `jq`. Es más corto, pero rompe el flujo local en Windows y no se puede probar con Vitest.
- *Alternativa descartada:* hacerlo como paso del workflow. Solo serviría en CI.

El módulo se divide en dos partes:

- **lógica pura:** recibe las respuestas de la API y devuelve el texto del informe, las anotaciones y el Markdown del resumen. Es lo que se prueba;
- **CLI fina** (`scripts/sonar/cli.ts`): lee la configuración, hace las peticiones y escribe la salida. Va en un fichero aparte para que importar `report.ts` en los tests no ejecute nada.

### 2. Se identifica el análisis por su tarea, no por el proyecto

El informe lee `ceTaskId` de `.scannerwork/report-task.txt`. Con él consulta `api/ce/task?id=…`, que devuelve el `analysisId`, y después `api/qualitygates/project_status?analysisId=…`.

Consultar `project_status?projectKey=…` sin más podría devolver el análisis anterior en un servidor local persistente, por ejemplo si el análisis nuevo no llegó a procesarse.

Si no existe `report-task.txt` o la tarea no terminó en `SUCCESS`, el informe dice que **el análisis falló antes de evaluar el gate** y remite al log del scanner. Es el caso de un error de red, de configuración o de timeout.

### 3. El detalle depende de la condición que falla

Solo se pide el detalle de las condiciones con `status: ERROR`:

| Condición                    | Consulta de detalle                                                                              | Qué se muestra                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `reliability_rating`         | `api/issues/search?impactSoftwareQualities=RELIABILITY&issueStatuses=OPEN,CONFIRMED`             | fichero:línea, regla, severidad, mensaje                     |
| `security_rating`            | ídem con `SECURITY`                                                                              | ídem                                                         |
| `sqale_rating`               | `api/measures/component?metricKeys=sqale_index,sqale_debt_ratio` + issues `MAINTAINABILITY` por severidad | ratio de deuda y los issues más graves                       |
| `security_hotspots_reviewed` | `api/hotspots/search?status=TO_REVIEW`                                                           | fichero:línea, regla, mensaje                                |
| `coverage`                   | `api/measures/component_tree?metricKeys=coverage,uncovered_lines&qualifiers=FIL` ordenado por cobertura | los ficheros con menos cobertura                             |
| `duplicated_lines_density`   | ídem con `duplicated_lines_density,duplicated_lines`                                             | los ficheros con más duplicación                             |

- Todas las consultas filtran por `projectKey=backtonostalgia`. La clave se lee de `sonar-project.properties` para no duplicarla.
- Cada lista muestra como máximo 20 filas e indica cuántas quedan fuera ("… y 7 más").
- Una condición sin detalle conocido se muestra solo con su valor y su umbral.
- Las rutas se obtienen de quitar el prefijo `backtonostalgia:` a la clave del componente, para que coincidan con las del repo.
- El nombre de los parámetros de la API cambia entre versiones de SonarQube (`impactSoftwareQualities` frente a `types`, y `issueStatuses` frente a `statuses`). Se usan los de la versión actual de `sonarqube:community`, y la tarea de verificación comprueba que la respuesta no venga vacía.

### 4. Integración con GitHub Actions solo si `GITHUB_ACTIONS=true`

- **Anotaciones:** se emiten como `::error file=<ruta>,line=<línea>,title=SonarQube <regla>::<mensaje>`, solo para issues y hotspots que tengan línea. Como máximo 10, que es el límite de GitHub para errores por paso. El orden es reliability, security, hotspots y maintainability.
- **Resumen del job:** se escribe en `$GITHUB_STEP_SUMMARY` con una tabla de condiciones y una lista de detalles.
- Se escapan `%`, `\r` y `\n` en los mensajes, como exige la sintaxis de comandos de Actions.

### 5. Cómo se engancha en `sonar-scan.sh`

Se captura el código de salida del `docker run` del scanner sin que `set -e` corte el script. Si es distinto de 0:

1. se ejecuta `node scripts/sonar/cli.ts` con `SONAR_HOST_URL` y las credenciales de admin;
2. si el informe falla, se escribe un aviso por stderr, pero no se cambia el código de salida;
3. se sale con el código original del scanner.

Las peticiones se autentican con `admin:SONAR_ADMIN_PASSWORD` (Basic). El script ya lo hace así en `sonar-setup.sh`, y el admin puede leer issues y hotspots sin dar permisos extra al token de análisis.

### 6. Workflow

- El paso "Logs de SonarQube si falla" pasa a ejecutarse solo si el servidor no ha arrancado. Se detecta con `curl -fsS localhost:9000/api/system/status` dentro del propio paso, que vuelca los logs solo si no recibe `UP`.
- No hace falta tocar `permissions`: las anotaciones y el resumen no necesitan escritura en el repo.

## Risks / Trade-offs

- [En la versión de SonarQube de la imagen `latest`, la API cambia o depreca parámetros] → El informe trata como aviso cualquier respuesta inesperada y nunca altera el resultado del check. El test fija la forma de las respuestas que se esperan, y la verificación en CI detecta si dejan de llegar datos.
- [En local, el servidor persistente tiene hotspots revisados o issues resueltos a mano] → Es el comportamiento correcto: el informe muestra lo que el gate ha visto en ese servidor.
- [Las anotaciones se limitan a 10 por paso] → El log y el resumen tienen la lista completa, hasta 20 por condición.
- [`.scannerwork/` lo crea el contenedor como root] → Solo se lee, no se escribe, así que no hay problema de permisos. Ya está en `.gitignore`.

## Migration Plan

Sin migración. El cambio llega a `main` como cualquier PR. Para volver atrás basta con revertir el commit, y el check vuelve a fallar igual que antes, sin informe.
