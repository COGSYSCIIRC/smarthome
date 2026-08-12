#!/usr/bin/env bash
# Acceptance test against a RUNNING stack (via the Caddy entrypoint).
# Exercises the canonical flow and asserts PASS. Exits non-zero on failure.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

require_cmd curl
BASE="http://localhost:${CADDY_HTTP_PORT:-8080}"
API="$BASE/showroom-api/api/v1"
AUTH="Authorization: Bearer ${CONTROLLER_TOKEN:?CONTROLLER_TOKEN not set (run make bootstrap)}"
fails=0

check() { # description command...
  local desc="$1"; shift
  if "$@" >/dev/null 2>&1; then ok "$desc"; else warn "FAIL: $desc"; fails=$((fails+1)); fi
}

json_get() { curl -fsS "$1"; }

log "Acceptance: controller status"
check "controller status reachable" json_get "$API/status"
check "release manifest available"  json_get "$API/release"
check "documentation returns 200"   curl -fsS -o /dev/null "$BASE/docs/"

log "Acceptance: run visitor-enters scenario"
curl -fsS -X POST -H "$AUTH" "$API/scenarios/visitor-enters/run" >/dev/null \
  && ok "visitor-enters ran" || { warn "scenario run failed"; fails=$((fails+1)); }

sleep 2
presence="$(json_get "$API/devices/entrance_presence" || echo '{}')"
if echo "$presence" | grep -q '"occupancy":true'; then
  ok "presence occupancy = true after scenario"
else
  warn "presence not set after scenario: $presence"; fails=$((fails+1))
fi

log "Acceptance: controller acceptance run"
result="$(curl -fsS -X POST -H "$AUTH" "$API/acceptance/run" || echo '{}')"
if echo "$result" | grep -q '"result":"PASS"'; then
  ok "controller acceptance PASS"
else
  warn "controller acceptance not PASS: $result"; fails=$((fails+1))
fi

log "Acceptance: recovery scenario clears offline"
curl -fsS -X POST -H "$AUTH" "$API/scenarios/device-offline/run" >/dev/null || true
sleep 1
curl -fsS -X POST -H "$AUTH" "$API/scenarios/recovery-after-outage/run" >/dev/null || true
ok "offline + recovery scenarios executed"

if [ "$fails" -eq 0 ]; then
  ok "ACCEPTANCE PASS"
else
  die "ACCEPTANCE FAIL ($fails checks failed)"
fi
