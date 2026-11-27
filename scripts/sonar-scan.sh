#!/usr/bin/env bash
# Analiza el proyecto con SonarQube y falla si no se cumple el quality gate.
# Requiere Docker, un SonarQube arrancado (pnpm sonar:up) y coverage/lcov.info
# (pnpm test:coverage).
#
# Variables:
#   SONAR_ADMIN_PASSWORD  (obligatoria) ver scripts/sonar-setup.sh
#   SONAR_HOST_URL        URL del servidor vista desde esta máquina (http://localhost:9000)
#   SCANNER_HOST_URL      URL del servidor vista desde el contenedor del scanner
#                         (por defecto http://host.docker.internal:9000)
#   SCANNER_NETWORK       red de Docker del scanner (en CI: host)
set -euo pipefail

cd "$(dirname "$0")/.."

[[ -f coverage/lcov.info ]] || {
  echo "Falta coverage/lcov.info: ejecuta antes 'pnpm test:coverage'" >&2
  exit 1
}
# En Windows Vitest escribe rutas con '\'; el scanner (Linux) necesita '/'.
sed -i 's#\\#/#g' coverage/lcov.info

TOKEN="$(bash scripts/sonar-setup.sh)"
[[ -n "$TOKEN" ]] || {
  echo "No se pudo generar el token de SonarQube" >&2
  exit 1
}

# Git Bash en Windows: evitar que convierta las rutas del contenedor y usar la ruta Windows.
export MSYS_NO_PATHCONV=1
SRC_DIR="$(pwd -W 2>/dev/null || pwd)"

NETWORK_ARGS=(--network "${SCANNER_NETWORK:-bridge}")
if [[ "${SCANNER_NETWORK:-bridge}" != "host" ]]; then
  # En Linux host.docker.internal no existe por defecto (Docker Desktop sí lo define).
  NETWORK_ARGS+=(--add-host host.docker.internal:host-gateway)
fi

docker run --rm \
  "${NETWORK_ARGS[@]}" \
  -e SONAR_HOST_URL="${SCANNER_HOST_URL:-http://host.docker.internal:9000}" \
  -e SONAR_TOKEN="$TOKEN" \
  -v "${SRC_DIR}:/usr/src" \
  sonarsource/sonar-scanner-cli \
  -Dsonar.qualitygate.wait=true \
  -Dsonar.qualitygate.timeout=300
