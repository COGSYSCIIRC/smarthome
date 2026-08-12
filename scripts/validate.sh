#!/usr/bin/env bash
# Static validation: lint, typecheck, unit tests, inventory schema, compose config,
# Home Assistant config check, docs build. Fails fast on the first error.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

cd "$ROOT"

log "1/7 ESLint"
npm run lint

log "2/7 TypeScript typecheck"
npm run typecheck

log "3/7 Unit tests"
npm run test:unit

log "4/7 Inventory schema validation"
npm run inventory:validate

log "5/7 Docker Compose config validation"
# Ensure a .env exists so ${VAR:?} interpolation succeeds.
if [ ! -f "$ROOT/.env" ]; then
  warn ".env missing — creating a throwaway one from .env.example for validation"
  cp "$ROOT/.env.example" "$ROOT/.env.validate.tmp"
  ENVFILE="$ROOT/.env.validate.tmp"
else
  ENVFILE="$ROOT/.env"
fi
docker compose --env-file "$ENVFILE" -f compose.yaml config -q
docker compose --env-file "$ENVFILE" -f compose.yaml -f compose.hardware.yaml config -q
ZIGBEE_ADAPTER_PATH="${ZIGBEE_ADAPTER_PATH:-/dev/serial/by-id/placeholder}" \
  PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-http://localhost:8080/}" \
  CADDY_SITE_ADDRESS="${CADDY_SITE_ADDRESS:-:8080}" \
  docker compose --env-file "$ENVFILE" -f compose.production.yaml config -q
rm -f "$ROOT/.env.validate.tmp"
ok "Compose config valid"

log "6/7 Home Assistant config check (pinned image)"
if docker image inspect "ghcr.io/home-assistant/home-assistant:${HOMEASSISTANT_VERSION:-2026.7.2}" >/dev/null 2>&1 || [ "${SKIP_HA_CHECK:-0}" != "1" ]; then
  tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  cp -r "$ROOT/homeassistant/." "$tmp/"
  docker run --rm -v "$tmp:/config" \
    "ghcr.io/home-assistant/home-assistant:${HOMEASSISTANT_VERSION:-2026.7.2}" \
    python -m homeassistant --script check_config -c /config
  ok "Home Assistant config valid"
else
  warn "Skipping HA config check (SKIP_HA_CHECK=1)"
fi

log "7/7 Documentation build"
npm run docs:build
ok "All validations passed"
