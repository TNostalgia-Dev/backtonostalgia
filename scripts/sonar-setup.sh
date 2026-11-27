#!/usr/bin/env bash
# Prepara un servidor SonarQube Community para analizar Back to Nostalgia:
#   1. Espera a que el servidor esté arrancado.
#   2. Cambia la contraseña por defecto de admin (admin/admin) si sigue puesta.
#   3. (Re)crea el quality gate "Back to Nostalgia" y lo pone por defecto.
#   4. Genera un token de análisis y lo escribe en stdout (lo demás va a stderr).
#
# Variables:
#   SONAR_HOST_URL        (por defecto http://localhost:9000)
#   SONAR_ADMIN_PASSWORD  (obligatoria) contraseña de admin que se fija/usa
set -euo pipefail

HOST="${SONAR_HOST_URL:-http://localhost:9000}"
: "${SONAR_ADMIN_PASSWORD:?Define SONAR_ADMIN_PASSWORD}"
GATE="Back to Nostalgia"
TOKEN_NAME="backtonostalgia-scan"

log() { echo "[sonar-setup] $*" >&2; }

api() { # api METHOD PATH [curl args...]
  local method="$1" path="$2"
  shift 2
  curl -fsS -u "admin:${SONAR_ADMIN_PASSWORD}" -X "$method" "${HOST}${path}" "$@"
}

contains() { [[ "$1" == *"$2"* ]]; }

log "Esperando a SonarQube en ${HOST}..."
status=""
for _ in $(seq 1 90); do
  status="$(curl -fsS "${HOST}/api/system/status" 2>/dev/null || true)"
  contains "$status" '"status":"UP"' && break
  sleep 5
done
contains "$status" '"status":"UP"' || {
  log "SonarQube no arrancó a tiempo"
  exit 1
}

if contains "$(curl -fsS -u admin:admin "${HOST}/api/authentication/validate")" '"valid":true'; then
  log "Cambiando la contraseña por defecto de admin"
  # Sin -f, para poder mostrar el motivo si SonarQube rechaza la contraseña
  # (mínimo 12 caracteres con mayúscula, minúscula, número y símbolo).
  response="$(curl -sS -w '\n%{http_code}' -u admin:admin -X POST "${HOST}/api/users/change_password" \
    --data-urlencode "login=admin" \
    --data-urlencode "previousPassword=admin" \
    --data-urlencode "password=${SONAR_ADMIN_PASSWORD}")"
  code="${response##*$'\n'}"
  [[ "$code" == 2* ]] || {
    log "SonarQube rechazó la nueva contraseña (HTTP ${code}): ${response%$'\n'*}"
    exit 1
  }
fi

contains "$(api GET /api/authentication/validate)" '"valid":true' || {
  log "SONAR_ADMIN_PASSWORD no es válida para el usuario admin"
  exit 1
}

log "Recreando el quality gate \"${GATE}\""
api POST /api/qualitygates/set_as_default --data-urlencode "name=Sonar way" >/dev/null
api POST /api/qualitygates/destroy --data-urlencode "name=${GATE}" >/dev/null 2>&1 || true
api POST /api/qualitygates/create --data-urlencode "name=${GATE}" >/dev/null

# metric:operador:umbral  (LT = falla si es menor, GT = falla si es mayor; rating 1 = A)
for condition in \
  "coverage:LT:80" \
  "duplicated_lines_density:GT:3" \
  "reliability_rating:GT:1" \
  "security_rating:GT:1" \
  "sqale_rating:GT:1" \
  "security_hotspots_reviewed:LT:100"; do
  IFS=: read -r metric op error <<<"$condition"
  api POST /api/qualitygates/create_condition \
    --data-urlencode "gateName=${GATE}" \
    --data-urlencode "metric=${metric}" \
    --data-urlencode "op=${op}" \
    --data-urlencode "error=${error}" >/dev/null
done
api POST /api/qualitygates/set_as_default --data-urlencode "name=${GATE}" >/dev/null

log "Generando token de análisis"
api POST /api/user_tokens/revoke --data-urlencode "name=${TOKEN_NAME}" >/dev/null 2>&1 || true
response="$(api POST /api/user_tokens/generate \
  --data-urlencode "name=${TOKEN_NAME}" \
  --data-urlencode "type=GLOBAL_ANALYSIS_TOKEN")"
sed -n 's/.*"token":"\([^"]*\)".*/\1/p' <<<"$response"
