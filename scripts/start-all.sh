#!/usr/bin/env bash
# Start Arène using Docker Compose.
# Usage:
#   scripts/start-all.sh                 # start full stack (infra + services + frontend)
#   scripts/start-all.sh --infra         # only keycloak, rabbitmq, dbs, eureka
#   scripts/start-all.sh --services      # infra + backend services + gateway (no frontend)
#   scripts/start-all.sh --demo          # alias for --services (compatible with old flag)
#   scripts/start-all.sh --build         # rebuild images before starting
#
# Env:
#   NO_COLOR=1   disable coloured output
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

MODE="full"
BUILD=0
for arg in "$@"; do
  case "$arg" in
    --infra) MODE="infra" ;;
    --services|--demo|--dev|--full) MODE="services" ;;
    --all) MODE="full" ;;
    --build) BUILD=1 ;;
    -h|--help)
      sed -n '2,20p' "$0"
      exit 0
      ;;
    *)
      warn "unknown arg '$arg' (ignored)"
      ;;
  esac
done

# Core infra first so keycloak is reachable before services boot.
INFRA_SERVICES=(keycloak-db keycloak rabbitmq ms3-db ms4-db ms5-db ms2-db eureka1 eureka2)
BACKEND_SERVICES=(ms1-challenges-1 ms2-participants-1 ms3-soumissions-1 ms3-soumissions-2 ms4-evaluation-1 ms4-evaluation-2 ms5-verification-1 ms5-verification-2 ms6-reputation-1 api-gateway)
FRONTEND_SERVICES=(frontend)

case "$MODE" in
  infra)    SERVICES=("${INFRA_SERVICES[@]}") ;;
  services) SERVICES=("${INFRA_SERVICES[@]}" "${BACKEND_SERVICES[@]}") ;;
  full)     SERVICES=("${INFRA_SERVICES[@]}" "${BACKEND_SERVICES[@]}" "${FRONTEND_SERVICES[@]}") ;;
esac

section "Starting Arène (docker compose, mode=$MODE)"
info "services: ${SERVICES[*]}"

COMPOSE=(docker compose)
if [[ -f "$REPO_ROOT/.env" ]]; then
  info "using .env"
fi

if (( BUILD )); then
  section "Building images"
  "${COMPOSE[@]}" build "${SERVICES[@]}"
fi

section "Starting infra"
"${COMPOSE[@]}" up -d "${INFRA_SERVICES[@]}"

section "Waiting for Keycloak"
for i in $(seq 1 90); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8180/realms/arene/.well-known/openid-configuration 2>/dev/null || true)
  if [[ "$code" == "200" ]]; then
    ok "Keycloak ready at http://localhost:8180 (realm: arene)"
    break
  fi
  if (( i == 90 )); then
    warn "Keycloak not ready yet (last HTTP $code). Services may retry."
  fi
  sleep 2
done

if [[ "$MODE" != "infra" ]]; then
  section "Starting services"
  "${COMPOSE[@]}" up -d "${SERVICES[@]}"
fi

section "Status"
"${COMPOSE[@]}" ps

printf '\n'
ok "done"
info "Frontend:  http://localhost:14200"
info "Gateway:   http://localhost:18080"
info "Keycloak:  http://localhost:8180 (admin/admin)"
info "Eureka:    http://localhost:18761"
info "Stop with: scripts/stop-all.sh"
