#!/usr/bin/env bash
# Commission one physical Zigbee device for a logical role.
#   make commission ROLE=entrance_presence
# Requires the hardware stack running (make up-hardware) and a real IEEE address
# in inventory/environments/production.yaml for the role.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

ROLE="${ROLE:?usage: make commission ROLE=<role>}"
BASE="http://localhost:${CADDY_HTTP_PORT:-8080}"
API="$BASE/showroom-api/api/v1"
AUTH="Authorization: Bearer ${CONTROLLER_TOKEN:?run make bootstrap first}"
PERMIT_SECONDS="${PERMIT_SECONDS:-120}"

log "Commissioning role: $ROLE"

# 1. Verify the role exists and has a real (non-placeholder) IEEE binding.
INVENTORY_DIR="$ROOT/inventory" SITE_ID="${SITE_ID:-ciirc-showroom}" \
node --import tsx "$ROOT/scripts/lib/check-role-binding.ts" "$ROLE" \
  || die "role '$ROLE' is not a commissionable zigbee2mqtt device (check production.yaml)"
ok "role has a real zigbee2mqtt binding"

# 2. Open the Zigbee network for a limited time.
log "Opening permit-join for ${PERMIT_SECONDS}s"
curl -fsS -X POST -H "$AUTH" -H 'content-type: application/json' \
  -d "{\"seconds\": ${PERMIT_SECONDS}}" "$API/provision/permit-join" >/dev/null
ok "permit-join opened"

# 3. Wait for the device to come online.
log "Waiting for the device to report state (wake sleepy battery devices now)"
deadline=$(( $(date +%s) + PERMIT_SECONDS ))
online=0
while [ "$(date +%s)" -lt "$deadline" ]; do
  if curl -fsS "$API/devices/${ROLE}" 2>/dev/null | grep -q '"online":true'; then online=1; break; fi
  sleep 5
done
[ "$online" = "1" ] || die "device did not come online within ${PERMIT_SECONDS}s"
ok "device online"

# 4. Reconcile (rename/options/groups) and 5. run acceptance.
curl -fsS -X POST -H "$AUTH" "$API/provision/reconcile" >/dev/null
ok "reconciliation applied"

result="$(curl -fsS -X POST -H "$AUTH" "$API/acceptance/run" || echo '{}')"
if echo "$result" | grep -q '"result":"PASS"'; then
  ok "COMMISSION PASS for $ROLE"
else
  die "COMMISSION FAIL for $ROLE: $result"
fi
