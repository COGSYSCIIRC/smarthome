#!/usr/bin/env bash
# Wait until the running stack is healthy (Caddy entrypoint + controller + HA + docs).
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

BASE="http://localhost:${CADDY_HTTP_PORT:-8080}"
TIMEOUT="${WAIT_TIMEOUT:-240}"

wait_for() { # name url
  local name="$1" url="$2" deadline=$(( $(date +%s) + TIMEOUT ))
  log "Waiting for $name ($url)"
  while [ "$(date +%s)" -lt "$deadline" ]; do
    if curl -fsS -o /dev/null "$url" 2>/dev/null; then ok "$name is up"; return 0; fi
    sleep 3
  done
  die "$name did not become ready within ${TIMEOUT}s"
}

wait_for "Showroom Controller" "$BASE/showroom-api/api/v1/status"
wait_for "Home Assistant"      "$BASE/manifest.json"
wait_for "Documentation"       "$BASE/docs/"
ok "Stack is ready at $BASE"
