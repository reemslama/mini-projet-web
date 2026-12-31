#!/usr/bin/env bash
# Arène — Docker Compose launcher (Linux/macOS)
#
# Usage:
#   scripts/compose.sh start [dev|test|prod] [--build]
#   scripts/compose.sh stop [--volumes]
#
# Modes:
#   dev   minimal slice (Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MCP, Gateway, Frontend) - single replicas
#   test  full stack, single replica per service (Eureka x2)
#   prod  full stack, 2 containers per app image (MS1-MS6, MS8, Gateway, Frontend, Keycloak),
#         Eureka x2; services register to both Eureka peers
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if [[ -f "$REPO_ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$REPO_ROOT/.env"
  set +a
fi

usage() {
  sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then usage; exit 0; fi
ACTION="${1:-start}"
if [[ $# -gt 0 ]]; then shift; fi
MODE="test"
BUILD=0
VOLUMES=0
for arg in "$@"; do
  case "$arg" in
    dev|test|prod) MODE="$arg" ;;
    --build) BUILD=1 ;;
    --volumes|-v) VOLUMES=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; usage; exit 2 ;;
  esac
done

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERROR: '$1' not found." >&2; exit 1; }; }
need docker
docker compose version >/dev/null 2>&1 || { echo "ERROR: docker compose v2 is required." >&2; exit 1; }


configure_keycloak_idps() {
  local github_secret="${GITHUB_CLIENT_SECRET:-7107aebdcbe8c7614b244676fb0b293e0c3738f2}" google_secret="${GOOGLE_CLIENT_SECRET:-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}"
  local admin_password="${KEYCLOAK_ADMIN_PASSWORD:-admin}"
  if [[ -z "$github_secret" && -z "$google_secret" ]]; then return 0; fi
  local token
  token=$(curl -s -X POST "http://localhost:8180/realms/master/protocol/openid-connect/token" \
    -d grant_type=password -d client_id=admin-cli -d "username=admin" -d "password=${admin_password}" \
    | python3 -c 'import sys,json; print(json.load(sys.stdin).get("access_token",""))' 2>/dev/null || true)
  if [[ -z "$token" ]]; then echo "WARNING: could not authenticate to Keycloak Admin API to configure OAuth IdPs." >&2; return 0; fi
  for pair in "github:${github_secret}" "google:${google_secret}"; do
    local alias="${pair%%:*}" secret="${pair#*:}"
    [[ -z "$secret" || "$secret" == "CHANGE_ME" ]] && continue
    python3 - "$alias" "$secret" "$token" <<'PYEOF' || true
import json, sys, urllib.request
alias, secret, token = sys.argv[1], sys.argv[2], sys.argv[3]
base = "http://localhost:8180/admin/realms/arene/identity-provider/instances/" + alias
headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
try:
    provider = json.load(urllib.request.urlopen(urllib.request.Request(base, headers=headers), timeout=5))
    provider.setdefault("config", {})["clientSecret"] = secret
    req = urllib.request.Request(base, data=json.dumps(provider).encode(), headers=headers, method="PUT")
    urllib.request.urlopen(req, timeout=5)
    print("  Keycloak IdP configured: " + alias)
except Exception as exc:
    print("WARNING: Keycloak IdP update failed for %s: %s" % (alias, exc), file=sys.stderr)
PYEOF
  done
}

wait_keycloak() {
  local code
  echo "==> Waiting for Keycloak realm arene..."
  for i in $(seq 1 90); do
    code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8180/realms/arene/.well-known/openid-configuration 2>/dev/null || true)
    if [[ "$code" == "200" ]]; then
      echo "  Keycloak ready: http://localhost:8180"
      configure_keycloak_idps
      return 0
    fi
    sleep 2
  done
  echo "WARNING: Keycloak did not become ready in time (last HTTP $code); see 'docker compose logs keycloak'." >&2
}

compose_stop() {
  if (( VOLUMES )); then
    echo "==> Stopping Arène and removing volumes (destructive)..."
    docker compose --profile prod down --remove-orphans -v
  else
    echo "==> Stopping Arène (containers/network removed, volumes kept)..."
    docker compose --profile prod down --remove-orphans
  fi
}

case "$ACTION" in
  start|up)
    docker info >/dev/null 2>&1 || { echo "ERROR: Docker daemon is not reachable." >&2; exit 1; }
    if (( BUILD )); then
      echo "==> Building images once (all app containers reuse these images)..."
      docker compose --profile prod build
    fi
    case "$MODE" in
      dev)
        echo "==> Starting dev mode (minimal slice, single replicas)"
        docker compose up -d keycloak-db keycloak rabbitmq ms3-db ms5-db eureka1 eureka2 prometheus grafana
        wait_keycloak
        docker compose up -d --no-deps ms3-soumissions-1 ms5-verification-1 ms8-mcp-server api-gateway frontend
        ;;
      test)
        echo "==> Starting test mode (full stack, single replica per service)"
        docker compose up -d
        wait_keycloak
        ;;
      prod)
        echo "==> Starting prod mode (Eureka x2 + 2 containers per app image)"
        docker compose --profile prod up -d
        wait_keycloak
        ;;
    esac
    echo "==> Containers:"
    docker compose --profile prod ps
    echo
    echo "Frontend:   http://localhost:14200 / 14201 (prod)"
    echo "Gateway:    http://localhost:18080 / 18081 (prod)"
    echo "Eureka:     http://localhost:18761 and http://localhost:18762"
    echo "Keycloak:   http://localhost:8180"
    echo "Prometheus: http://localhost:9090"
    echo "Grafana:    http://localhost:3001 (admin/admin)"
    echo "Stop:     scripts/compose.sh stop"
    ;;
  stop|down)
    compose_stop
    ;;
  status)
    docker compose --profile prod ps
    ;;
  *)
    echo "Unknown action: $ACTION" >&2; usage; exit 2 ;;
esac
