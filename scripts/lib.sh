#!/usr/bin/env bash
# Shared helpers for CIIRC Smart Home Showroom scripts.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export ROOT

# shellcheck disable=SC2034
COLOR_RESET='\033[0m'; COLOR_GREEN='\033[0;32m'; COLOR_YELLOW='\033[0;33m'; COLOR_RED='\033[0;31m'; COLOR_BLUE='\033[0;34m'

log()  { printf "${COLOR_BLUE}[ciirc]${COLOR_RESET} %s\n" "$*"; }
ok()   { printf "${COLOR_GREEN}[ok]${COLOR_RESET} %s\n" "$*"; }
warn() { printf "${COLOR_YELLOW}[warn]${COLOR_RESET} %s\n" "$*" >&2; }
die()  { printf "${COLOR_RED}[error]${COLOR_RESET} %s\n" "$*" >&2; exit 1; }

require_cmd() { command -v "$1" >/dev/null 2>&1 || die "required command not found: $1"; }

# Load versions.env and .env (if present) into the environment.
load_env() {
  set -a
  # shellcheck disable=SC1091
  [ -f "$ROOT/versions.env" ] && . "$ROOT/versions.env"
  # shellcheck disable=SC1091
  [ -f "$ROOT/.env" ] && . "$ROOT/.env"
  set +a
}

# Secure random helpers (shell-safe: hex only).
rand_secret() { openssl rand -hex 24; }
rand_token()  { openssl rand -hex 32; }

compose() {
  docker compose -f "$ROOT/compose.yaml" "$@"
}

compose_hw() {
  docker compose -f "$ROOT/compose.yaml" -f "$ROOT/compose.hardware.yaml" "$@"
}
