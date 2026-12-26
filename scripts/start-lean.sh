#!/usr/bin/env bash
# Start Arène en mode « lean » (tests sequentiels / educatifs) :
# 1 seul Eureka, 1 seule instance par MS, JVM et limites reduites via docker-compose.lean.yml.
#
# Usage:
#   scripts/start-lean.sh                 # infra + MS1..MS6 + Gateway + Frontend (1 instance chacun)
#   scripts/start-lean.sh --no-frontend   # sans frontend (tests API uniquement)
#   scripts/start-lean.sh --only ms3      # tranche minimale : ms3-db, rabbitmq, eureka1, ms3-soumissions-1, api-gateway
#   scripts/start-lean.sh --build         # reconstruire les images avant le demarrage
#
# Pour revenir au mode complet (2 Eureka + 2 replicas/MS) : scripts/start-all.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

COMPOSE=(docker compose -f docker-compose.yml -f docker-compose.lean.yml)
MODE="full"
BUILD=0

for arg in "$@"; do
  case "$arg" in
    --no-frontend) MODE="api" ;;
    --only)
      MODE="slice"
      ;;
    --build) BUILD=1 ;;
    -h|--help)
      sed -n '2,14p' "$0"
      exit 0
      ;;
    *)
      echo "unknown arg '$arg' (ignored)" >&2
      ;;
  esac
done

# Le parsing --only <ms> est traite separement pour garder la boucle simple.
for arg in "$@"; do
  if [[ "$arg" == --only ]]; then
    continue
  fi
  if [[ "$MODE" == "slice" ]]; then
    SLICE="$arg"
    break
  fi
done

INFRA=(keycloak-db keycloak rabbitmq ms3-db ms4-db ms5-db ms2-db eureka1)
BACKEND=(ms1-challenges-1 ms2-participants-1 ms3-soumissions-1 ms4-evaluation-1 ms5-verification-1 ms6-reputation-1 api-gateway)
FRONTEND=(frontend)

case "$MODE" in
  slice)
    case "${SLICE:-}" in
      ms1) SERVICES=(rabbitmq eureka1 ms1-challenges-1 api-gateway) ;;
      ms2) SERVICES=(ms2-db eureka1 ms2-participants-1 api-gateway) ;;
      ms3) SERVICES=(ms3-db rabbitmq eureka1 ms3-soumissions-1 api-gateway) ;;
      ms4) SERVICES=(ms4-db rabbitmq eureka1 ms4-evaluation-1 api-gateway) ;;
      ms5) SERVICES=(ms5-db rabbitmq keycloak-db keycloak eureka1 ms5-verification-1 api-gateway) ;;
      ms6) SERVICES=(eureka1 ms6-reputation-1 api-gateway) ;;
      *) echo "--only accepts ms1, ms2, ms3, ms4, ms5 or ms6" >&2; exit 1 ;;
    esac
    ;;
  api)    SERVICES=("${INFRA[@]}" "${BACKEND[@]}") ;;
  full)   SERVICES=("${INFRA[@]}" "${BACKEND[@]}" "${FRONTEND[@]}") ;;
esac

echo "==> Starting Arène (lean, ${#SERVICES[@]} containers): ${SERVICES[*]}"
if (( BUILD )); then
  "${COMPOSE[@]}" build "${SERVICES[@]}"
fi

# Demarrage ordonne avec --no-deps : evite de faire remonter eureka2 et les replicas x2.
UP_OUTPUT=$("${COMPOSE[@]}" up -d --no-deps "${SERVICES[@]}")
echo "$UP_OUTPUT"

# Si un MS ou Eureka a ete recreated, son IP a change : le cache du load balancer
# du Gateway conserve l'ancienne IP jusqu'au prochain refresh. On le redemarre.
if grep -qE 'Container arene-(eureka1|ms[123456]-[a-z0-9-]+) (Created|Recreated)' <<<"$UP_OUTPUT"; then
  "${COMPOSE[@]}" restart api-gateway >/dev/null
fi

"${COMPOSE[@]}" ps
echo
echo "==> Memory usage"
docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}' $(docker ps --format '{{.Names}}' | grep '^arene-' | sort) || true
echo
echo "Frontend: http://localhost:14200 | Gateway: http://localhost:18080 | Keycloak: http://localhost:8180"
echo "Mode complet (HA) : scripts/start-all.sh | Stop : scripts/stop-all.sh"
