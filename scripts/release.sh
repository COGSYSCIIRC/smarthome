#!/usr/bin/env bash
# Build a versioned, self-contained release artifact + updated manifest.
#   make release VERSION=1.0.0
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

VERSION="${VERSION:?usage: make release VERSION=X.Y.Z}"
echo "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || die "VERSION must be semver X.Y.Z"

GIT_SHA="$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo unknown)"
BUILD_DATE="$(date -u +%Y-%m-%d)"

log "Updating release-manifest.json -> $VERSION"
node - "$VERSION" "$GIT_SHA" "$BUILD_DATE" <<'NODE'
import { readFileSync, writeFileSync } from 'node:fs';
const [version, git, date] = process.argv.slice(2);
const path = new URL('../release-manifest.json', import.meta.url);
const m = JSON.parse(readFileSync(path, 'utf8'));
m.platform_version = version;
m.git_commit = git;
m.build_date = date;
writeFileSync(path, JSON.stringify(m, null, 2) + '\n');
console.log('manifest updated');
NODE

log "Building workspaces + docs"
npm run build
npm run docs:build

ART_DIR="$ROOT/runtime/artifacts"
mkdir -p "$ART_DIR"
ARTIFACT="$ART_DIR/ciirc-showroom-${VERSION}.tar.gz"

log "Creating release artifact"
tar -C "$ROOT" \
  --exclude='./node_modules' \
  --exclude='./runtime' \
  --exclude='./.git' \
  --exclude='**/dist' \
  --exclude='**/.vitepress/cache' \
  -czf "$ARTIFACT" \
  apps packages inventory homeassistant mosquitto caddy zigbee2mqtt docs deployment scripts \
  compose.yaml compose.hardware.yaml compose.production.yaml \
  Makefile package.json package-lock.json versions.env release-manifest.json \
  README.md ARCHITECTURE.md SECURITY.md 2>/dev/null || \
tar -C "$ROOT" --exclude='./node_modules' --exclude='./runtime' --exclude='./.git' \
  -czf "$ARTIFACT" .

ok "Release artifact: $ARTIFACT"
