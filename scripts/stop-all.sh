#!/usr/bin/env bash
# Stop Arène Docker Compose services.
# Usage:
#   scripts/stop-all.sh            # stop containers (keep volumes)
#   scripts/stop-all.sh --down     # remove containers/network (keep volumes)
#   scripts/stop-all.sh --volumes  # remove containers/network/volumes (destructive)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if [[ -t 1 && -z ${NO_COLOR:-} ]]; then
  C_DIM=$'\033[2m'; C_GREEN=$'\033[32m'; C_YELLOW=$'\033[33m'; C_BOLD=$'\033[1m'; C_RESET=$'\033[0m'
else
  C_DIM=''; C_GREEN=''; C_YELLOW=''; C_BOLD=''; C_RESET=''
fi

section() { printf '\n%s==> %s%s\n' "$C_BOLD" "$*" "$C_RESET"; }
info()    { printf '  %s.%s %s\n' "$C_DIM" "$C_RESET" "$*"; }
ok()      { printf '  %s✓%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
warn()    { printf '  %s!%s %s\n' "$C_YELLOW" "$C_RESET" "$*"; }

ACTION="stop"
for arg in "$@"; do
  case "$arg" in
    --down) ACTION="down" ;;
    --volumes|-v) ACTION="volumes" ;;
    -h|--help)
      sed -n '2,10p' "$0"
      exit 0
      ;;
    *) warn "unknown arg '$arg' (ignored)" ;;
  esac
done

section "Stopping Arène (docker compose)"
case "$ACTION" in
  stop)
    docker compose stop
    ;;
  down)
    docker compose down --remove-orphans
    ;;
  volumes)
    warn "removing volumes (destructive)"
    docker compose down --remove-orphans -v
    ;;
esac

ok "done"
docker compose ps
