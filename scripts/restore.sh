#!/usr/bin/env bash
# Restore an encrypted backup. Verifies integrity + metadata BEFORE touching data.
#   make restore BACKUP=runtime/backups/backup-<stamp>.tar.gz.enc CONFIRM=YES
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env
require_cmd openssl
require_cmd tar

BACKUP="${BACKUP:?usage: make restore BACKUP=<path> CONFIRM=YES}"
[ "${CONFIRM:-}" = "YES" ] || die "refusing to restore without CONFIRM=YES"
[ -f "$BACKUP" ] || die "backup not found: $BACKUP"

KEYFILE="$ROOT/runtime/secrets/backup.key"
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then PASS="$BACKUP_PASSPHRASE";
elif [ -f "$KEYFILE" ]; then PASS="$(cat "$KEYFILE")";
else die "no backup passphrase (set BACKUP_PASSPHRASE or provide runtime/secrets/backup.key)"; fi

STAGE="$(mktemp -d)"; trap 'rm -rf "$STAGE"' EXIT

log "Verifying archive integrity"
openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:${PASS}" -in "$BACKUP" | tar -tzf - >/dev/null \
  || die "integrity/decryption check failed (wrong passphrase or corrupt archive)"

log "Extracting to staging and checking metadata"
openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:${PASS}" -in "$BACKUP" | tar -C "$STAGE" -xzf -
[ -f "$STAGE/BACKUP_META.json" ] || die "backup missing metadata — refusing blind restore"
backup_ver="$(node -p "require('$STAGE/release-manifest.json').platform_version" 2>/dev/null || echo unknown)"
current_ver="$(node -p "require('$ROOT/release-manifest.json').platform_version" 2>/dev/null || echo unknown)"
log "Backup platform version: $backup_ver / current: $current_ver"
if [ "$backup_ver" != "$current_ver" ]; then
  warn "version mismatch — the running release should match the backup ($backup_ver)"
fi

log "Stopping stack"
[ -n "$(compose ps -q 2>/dev/null)" ] && compose down || true

log "Restoring runtime data"
mkdir -p "$ROOT/runtime"
for d in homeassistant mosquitto zigbee2mqtt secrets; do
  if [ -d "$STAGE/runtime/$d" ]; then
    rm -rf "$ROOT/runtime/$d"
    cp -a "$STAGE/runtime/$d" "$ROOT/runtime/$d"
  fi
done
ok "data restored"

log "Starting matching release"
compose up -d
bash "$ROOT/scripts/wait-for-stack.sh"
bash "$ROOT/scripts/acceptance.sh" || warn "post-restore acceptance reported failures"
ok "Restore complete"
