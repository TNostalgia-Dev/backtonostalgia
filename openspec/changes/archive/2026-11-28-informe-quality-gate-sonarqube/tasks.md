# Tasks

## 1. Lógica del informe (pura y con tests)

- [x] 1.1 Crear `scripts/sonar/report.ts` con los tipos de las respuestas de la API que se usan (`ce/task`, `qualitygates/project_status`, `issues/search`, `hotspots/search`, `measures/component`, `measures/component_tree`) y una función que lea `projectKey` de `sonar-project.properties` y `ceTaskId` de `.scannerwork/report-task.txt`. Verificar que `pnpm lint` y la comprobación de tipos pasan.
- [x] 1.2 Implementar el formateo del informe de texto (condiciones fallidas con valor y umbral; detalle por condición según la tabla de la decisión 3 del design; máximo 20 filas con "… y N más"; rutas sin el prefijo `<projectKey>:`). Verificar con `scripts/sonar/report.test.ts` usando respuestas de ejemplo: un gate con un bug de reliability, uno con coverage baja y uno con una condición sin detalle conocido.
- [x] 1.3 Implementar las anotaciones de GitHub (`::error file=…,line=…,title=…::…`, máximo 10, en el orden de la decisión 4, escapando `%`, `\r` y `\n`, y omitiendo lo que no tiene línea) y el Markdown del resumen del job. Verificar con tests del escape, del límite de 10 y del orden.
- [x] 1.4 Implementar el caso "el análisis falló antes de evaluar el gate" (sin `report-task.txt` o tarea en estado distinto de `SUCCESS`). Verificar con un test que el mensaje remite al log del scanner.

## 2. CLI y enganche en `sonar:scan`

- [x] 2.1 Añadir la parte CLI (`scripts/sonar/cli.ts`, con el cliente HTTP en `report.ts`): peticiones con `fetch` y autenticación Basic `admin:SONAR_ADMIN_PASSWORD` contra `SONAR_HOST_URL`, salida por stdout y, si `GITHUB_ACTIONS=true`, anotaciones y escritura en `$GITHUB_STEP_SUMMARY`. Cualquier error de red o una respuesta inesperada se avisa por stderr y sale con 0. Verificar con un test que mockea `fetch` y comprueba la secuencia de llamadas (`ce/task`, luego `project_status?analysisId=…` y luego solo los detalles de las condiciones en `ERROR`).
- [x] 2.2 Modificar `scripts/sonar-scan.sh` para capturar el código de salida del scanner sin que `set -e` corte el script. Si es distinto de 0, debe ejecutar `node scripts/sonar/cli.ts` (ignorando su fallo con un aviso) y salir con el código original. Verificar en local, con Docker arrancado, que `pnpm sonar:scan` sobre esta rama sigue pasando y no imprime informe.
- [x] 2.3 Documentar en `README.md` (sección "SonarQube en local" y tabla de workflows) que, si el gate falla, el script muestra la causa y, en CI, también la muestra en anotaciones del PR y en el resumen del job. Verificar que el texto coincide con el comportamiento de 2.1 y 2.2.

## 3. Workflow

- [x] 3.1 En `.github/workflows/sonarqube.yml`, cambiar el paso "Logs de SonarQube si falla" para que solo vuelque `docker logs` cuando `api/system/status` no responde `UP`. Verificar que la sintaxis del workflow es válida con `actionlint` (si está disponible) o en la primera ejecución en el PR.

## 4. Verificación de integración

- [x] 4.1 Abrir el PR de esta change y comprobar que el check de SonarQube pasa y que el log no muestra informe.
- [x] 4.2 Forzar un fallo del gate en una rama temporal desde la de esta change (por ejemplo, con un bug deliberado de reliability en un fichero de `src/`) y comprobar en el job que aparecen la condición fallida, el issue con fichero y línea, la anotación en *Files changed* y el resumen del job. Después, borrar la rama.
- [x] 4.3 Comprobar contra la versión de `sonarqube:community` de CI que las listas de detalle no llegan vacías cuando la condición falla. Si llegan vacías, ajustar el nombre de los parámetros de la API (decisión 3).

## Notas de verificación

- 2.2: verificada en CI y no en local, porque no había Docker. En #7 el gate pasó sin informe. En #8 falló, el informe se mostró y se conservó el código de salida 3.
- La verificación 4.2 destapó dos fallos, que se corrigieron en #7:
  - la imagen del scanner escribe `report-task.txt` en `/tmp/.scannerwork`, fuera del repo; ahora se usa `-Dsonar.working.directory`;
  - el contenedor no corre como root, así que `.scannerwork` se crea antes con permisos.
- 4.2 y 4.3, en #8 (bug deliberado + `feat/ui-synthwave-neon`):
  - se mostró `Reliability rating: E` con `src/index.css:275 css:S9424` y `src/sonarProbe.ts:3 typescript:S6679`;
  - las dos anotaciones aparecieron en el check;
  - la lista de detalle no llegó vacía, así que los parámetros de la API (`impactSoftwareQualities`) son correctos;
  - el resumen del job lo genera el mismo código (tiene test), pero no se revisó en la interfaz de GitHub.

## Workflow follow-up

- Cuando esté en `main`, relanzar el check de SonarQube del PR #6 (`feat/ui-synthwave-neon`) para confirmar la causa de su fallo.
- Archivar la change después de fusionarla.
