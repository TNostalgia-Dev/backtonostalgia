# Proposal

## Why

Cuando el quality gate de SonarQube falla en CI, el log solo dice `QUALITY GATE STATUS: FAILED - View details on http://localhost:9000/...`. Ese servidor es efímero: se crea en el runner y desaparece al acabar el job, así que el enlace no sirve y no hay forma de saber qué condición falló ni en qué línea. Ha pasado en el PR #6 (`feat/ui-synthwave-neon`). Allí solo se puede intuir la causa por un `ERROR [csstree-match]`, y la única alternativa es reproducir el análisis en local con Docker, que es opcional.

## What Changes

- Cuando el quality gate falla, `pnpm sonar:scan` (`scripts/sonar-scan.sh`) consulta al servidor, que sigue vivo, y **muestra un informe con la causa**:
  - las condiciones del gate que no se cumplen, con su valor real y su umbral;
  - para cada condición fallida, el detalle que la explica:
    - reliability o security: los issues abiertos de esa calidad (fichero, línea, regla y mensaje);
    - hotspots: los security hotspots pendientes de revisar;
    - coverage o duplicación: los ficheros que peor están en esa métrica;
    - maintainability: la deuda total y los issues más graves.
- El informe sirve igual **en local y en CI**, porque lo genera el script y no el workflow.
- Solo en CI (`GITHUB_ACTIONS=true`):
  - se emiten anotaciones `::error file=…,line=…` para que los issues aparezcan en la pestaña *Files changed* del PR, hasta el límite de GitHub de 10 errores por paso;
  - el informe se escribe también en el resumen del job (`$GITHUB_STEP_SUMMARY`).
- El script **sigue terminando con error** si el gate falla. El informe no cambia el resultado del check. Si el informe no se puede generar, se avisa y se conserva el código de salida original.
- Si el gate pasa, no se muestra nada nuevo.
- El paso del workflow "Logs de SonarQube si falla" se mantiene, pero solo cuando el fallo es del arranque del servidor: es lo único para lo que sus logs sirven.
- README: se explica dónde leer la causa de un fallo del gate.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es un cambio de herramientas de CI y desarrollo: no cambia el comportamiento del juego. Por eso la change declara `skip_specs: true`, igual que `docker-opcional-en-local`.

## Impact

- **Ficheros:**
  - `scripts/sonar-scan.sh`: llama al informe cuando el scanner falla;
  - nuevo `scripts/sonar/report.ts` con su test, que se ejecuta con Node 24 como `scripts/content/*.ts`;
  - `.github/workflows/sonarqube.yml`;
  - `README.md`.
- **Dependencias:** ninguna nueva. Se usa `fetch` de Node. No depende de `jq`, que no suele estar en Git Bash.
- **CI:** el check se sigue llamando igual y falla en los mismos casos. Solo cambia lo que se ve en el log, en las anotaciones y en el resumen.
- **Fuera de alcance:**
  - corregir la causa del fallo del PR #6, que se hará en esa rama;
  - cambiar los umbrales del quality gate;
  - publicar el informe como comentario del PR, que necesitaría permisos de escritura en el workflow.
