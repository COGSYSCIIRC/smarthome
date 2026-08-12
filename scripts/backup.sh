#!/usr/bin/env bash
# Consistent, ENCRYPTED backup of runtime state (HA .storage/DB, Mosquitto,
# Zigbee, secrets, release manifest, git SHA, inventory).
# Passphrase: $BACKUP_PASSPHRASE or runtime/secrets/backup.key (auto-generated).
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env
require_cmd openssl
require_cmd tar

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="$ROOT/runtime/backups"
mkdir -p "$OUT_DIR"
ARCHIVE="$OUT_DIR/backup-${STAMP}.tar.gz.enc"
STAGE="$(mktemp -d)"
cleanup() { rm -rf "$STAGE"; }
trap cleanup EXIT

# Passphrase management.
KEYFILE="$ROOT/runtime/secrets/backup.key"
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  PASS="$BACKUP_PASSPHRASE"
elif [ -f "$KEYFILE" ]; then
  PASS="$(cat "$KEYFILE")"
else
  PASS="$(rand_token)"; umask 077; printf '%s' "$PASS" > "$KEYFILE"; chmod 0600 "$KEYFILE"
  warn "generated new backup passphrase at $KEYFILE — store it safely (needed to restore)"
fi

# Quiesce services for a consistent snapshot (SQLite / Zigbee runtime).
log "Stopping stack for a consistent snapshot"
STARTED=0
if [ -n "$(compose ps -q 2>/dev/null)" ]; then STARTED=1; compose stop; fi

log "Collecting runtime data"
mkdir -p "$STAGE/runtime"
for d in homeassistant mosquitto zigbee2mqtt secrets; do
  [ -d "$ROOT/runtime/$d" ] && cp -a "$ROOT/runtime/$d" "$STAGE/runtime/$d"
done
cp -a "$ROOT/release-manifest.json" "$STAGE/release-manifest.json"
cp -a "$ROOT/inventory" "$STAGE/inventory"
git -C "$ROOT" rev-parse HEAD > "$STAGE/GIT_SHA" 2>/dev/null || echo "unknown" > "$STAGE/GIT_SHA"
cat > "$STAGE/BACKUP_META.json" <<META
{ "created": "${STAMP}", "platform_version": "$(node -p "require('$ROOT/release-manifest.json').platform_version" 2>/dev/null || echo unknown)", "git_sha": "$(cat "$STAGE/GIT_SHA")" }
META

log "Creating encrypted archive"
tar -C "$STAGE" -czf - . | openssl enc -aes-256-cbc -pbkdf2 -salt -pass "pass:${PASS}" -out "$ARCHIVE"
chmod 0600 "$ARCHIVE"

# Restart if we stopped it.
if [ "$STARTED" = "1" ]; then log "Restarting stack"; compose start; fi

# Verify integrity by decrypting the header + listing the archive.
log "Verifying archive integrity"
openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:${PASS}" -in "$ARCHIVE" | tar -tzf - >/dev/null
ok "Backup created and verified: $ARCHIVE"
