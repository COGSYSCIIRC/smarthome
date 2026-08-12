#!/usr/bin/env bash
# Deploy the stack on the CURRENT host (invoked by CI/Ansible on the target).
#   TARGET=staging  scripts/deploy.sh
#   TARGET=production scripts/deploy.sh   (enforces the production safety gate)
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

TARGET="${TARGET:?set TARGET=staging|production}"
[ -f "$ROOT/.env" ] || die ".env missing on target host"

case "$TARGET" in
  staging)
    log "Deploying STAGING (simulation stack)"
    compose build
    compose up -d
    bash "$ROOT/scripts/wait-for-stack.sh"
    compose up --no-deps ha-bootstrap
    bash "$ROOT/scripts/acceptance.sh"
    ;;
  production)
    log "Deploying PRODUCTION — enforcing safety gate"
    # Hard gate: refuses to continue unless the production inventory is commissioned.
    INVENTORY_DIR="$ROOT/inventory" npm run inventory:validate -- --production-gate \
      || die "production safety gate FAILED — inventory not commissioned"
    ok "production safety gate passed"

    log "Creating pre-deploy backup"
    bash "$ROOT/scripts/backup.sh"

    log "Starting production stack"
    docker compose -f "$ROOT/compose.production.yaml" build
    docker compose -f "$ROOT/compose.production.yaml" up -d
    docker compose -f "$ROOT/compose.production.yaml" up --no-deps ha-bootstrap

    bash "$ROOT/scripts/wait-for-stack.sh"
    bash "$ROOT/scripts/acceptance.sh"
    ok "production deployment complete"
    ;;
  *)
    die "unknown TARGET: $TARGET"
    ;;
esac
