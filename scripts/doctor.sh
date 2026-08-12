#!/usr/bin/env bash
# Check that the host has everything needed to run the platform.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

log "Running environment checks (doctor)"
status=0

check() {
  local name="$1"; shift
  if "$@" >/dev/null 2>&1; then ok "$name"; else warn "$name — NOT available"; status=1; fi
}

check "Docker Engine"      docker version
check "Docker Compose v2"  docker compose version
check "Node.js"            node --version
check "npm"                npm --version
check "make"               make --version
check "openssl"            openssl version
check "git"                git --version

if command -v node >/dev/null 2>&1; then
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -lt 20 ]; then warn "Node.js $major is old; the containers use Node 24"; fi
fi

if [ "$status" -eq 0 ]; then ok "All required tooling present"; else warn "Some tooling is missing (see above)"; fi
exit "$status"
