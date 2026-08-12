#!/usr/bin/env bash
# One-command bootstrap of the local simulation stack. Idempotent.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$ROOT"

log "Step 1/12: environment checks"
bash "$ROOT/scripts/doctor.sh"

log "Step 2/12: runtime directories"
mkdir -p \
  runtime/mosquitto/data runtime/homeassistant runtime/simulator \
  runtime/secrets runtime/zigbee2mqtt runtime/caddy/data runtime/caddy/config \
  runtime/backups
chmod 0700 runtime/secrets

log "Step 3/12: secrets, Mosquitto password/ACL, Zigbee config"
bash "$ROOT/scripts/generate-secrets.sh"
load_env

log "Step 4/12: install npm dependencies"
if [ ! -d node_modules ] || [ "${FORCE_INSTALL:-0}" = "1" ]; then
  npm ci
else
  ok "node_modules present (skip; FORCE_INSTALL=1 to reinstall)"
fi

log "Step 5/12: build workspaces"
npm run build

log "Step 6/12: unit tests"
npm run test:unit

log "Step 7/12: build Docker images"
compose build

log "Step 8/12: start simulation stack"
compose up -d mosquitto device-simulator showroom-controller homeassistant caddy

log "Step 9/12: wait for stack health"
bash "$ROOT/scripts/wait-for-stack.sh"

log "Step 10/12: onboard Home Assistant (ha-bootstrap)"
compose up --no-deps ha-bootstrap
# ha-bootstrap is a run-once job; surface its exit status.
if [ "$(docker inspect -f '{{.State.ExitCode}}' "$(compose ps -q ha-bootstrap)" 2>/dev/null || echo 1)" != "0" ]; then
  warn "ha-bootstrap did not exit cleanly; check: docker compose logs ha-bootstrap"
else
  ok "Home Assistant onboarded"
fi

log "Step 11/12: acceptance"
bash "$ROOT/scripts/acceptance.sh" || warn "acceptance reported failures (see above)"

log "Step 12/12: done"
BASE="http://localhost:${CADDY_HTTP_PORT:-8080}"
cat <<SUMMARY

$(ok "Bootstrap complete")

  Home Assistant:   ${BASE}/
  Documentation:    ${BASE}/docs/
  Controller API:   ${BASE}/showroom-api/
  Swagger UI:       ${BASE}/showroom-api/api/v1/docs
  Credentials:      runtime/secrets/bootstrap-credentials.txt

SUMMARY
