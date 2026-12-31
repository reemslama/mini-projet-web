#!/usr/bin/env bash
# Arène — Minikube launcher (Linux/macOS)
#
# Usage:
#   scripts/minikube.sh start [dev|test|prod] [--build] [--recreate]
#   scripts/minikube.sh stop [--delete]
#
# Modes:
#   dev   minimal slice (Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MCP, Gateway, Frontend)
#   test  full stack, single replica per deployment (Eureka x2)
#   prod  full stack, 2 replicas per app/infra deployment; Eureka x2 (eureka1 + eureka2)
#         All Spring services/gateway/MCP register with both Eureka peers.
#
# One Docker image per component is built/loaded once; replicas share that image.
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

NAMESPACE="arene"
ACTION="${1:-start}"
if [[ $# -gt 0 ]]; then shift; fi
MODE="test"
BUILD=0
RECREATE=0
DELETE_CLUSTER=0

usage() {
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
  case "$arg" in
    dev|test|prod) MODE="$arg" ;;
    --build) BUILD=1 ;;
    --recreate) RECREATE=1 ;;
    --delete) DELETE_CLUSTER=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; usage; exit 2 ;;
  esac
done
if [[ "$ACTION" == "-h" || "$ACTION" == "--help" ]]; then usage; exit 0; fi

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERROR: '$1' not found." >&2; exit 1; }; }

start_cluster() {
  local memory="$1" cpus="$2"
  echo "==> Starting Minikube (driver=${MINIKUBE_DRIVER:-docker}, memory=${memory}MB, cpus=${cpus})"
  minikube start --driver="${MINIKUBE_DRIVER:-docker}" --memory="${memory}" --cpus="${cpus}" --wait=all --wait-timeout="${MINIKUBE_WAIT:-300s}"
  minikube update-context >/dev/null 2>&1 || true
  kubectl config use-context minikube >/dev/null 2>&1 || true
}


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

wait_api() {
  for _ in $(seq 1 60); do
    if kubectl get nodes --request-timeout=5s >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  return 1
}

ensure_image() {
  local image="$1" context="$2" dockerfile="$3"
  if (( ! BUILD )) && minikube image ls 2>/dev/null | grep -Fq "$image"; then
    echo "  image already in minikube: $image"
    return 0
  fi
  if (( ! BUILD )) && docker image inspect "$image" >/dev/null 2>&1; then
    echo "  loading existing host image into minikube: $image"
    minikube image load "$image"
    return 0
  fi
  echo "  building $image from $context"
  docker build -t "$image" -f "$dockerfile" "$context"
  minikube image load "$image"
}

start_app() {
  need docker; need minikube; need kubectl
  docker info >/dev/null 2>&1 || { echo "ERROR: Docker daemon is not reachable." >&2; exit 1; }

  local memory="${MINIKUBE_MEMORY:-4096}" cpus="${MINIKUBE_CPUS:-4}"
  if [[ "$MODE" == "prod" ]]; then
    memory="${MINIKUBE_MEMORY:-6144}"
    cpus="${MINIKUBE_CPUS:-6}"
  elif [[ "$MODE" == "dev" ]]; then
    memory="${MINIKUBE_MEMORY:-3072}"
    cpus="${MINIKUBE_CPUS:-2}"
  fi

  if (( RECREATE )); then
    echo "==> Recreating Minikube profile"
    minikube delete || true
  fi
  if ! start_cluster "$memory" "$cpus" || ! wait_api; then
    echo "WARNING: Minikube API is not healthy; recreating the cluster once..."
    minikube delete || true
    start_cluster "$memory" "$cpus"
    wait_api || { echo "ERROR: Minikube cluster is still not reachable." >&2; minikube status || true; exit 1; }
  fi

  local images=(
    "arene-eureka-server:1.0|Backend/eureka-server|Backend/eureka-server/Dockerfile"
  )
  if [[ "$MODE" == "dev" ]]; then
    images+=(
      "arene-ms3-soumissions:1.0|Backend/soumission|Backend/soumission/Dockerfile"
      "arene-ms5-verification:1.0|Backend/ms5-verification|Backend/ms5-verification/Dockerfile"
      "arene-ms8-mcp-server:1.0|Backend/ms8-mcp-server|Backend/ms8-mcp-server/Dockerfile"
      "arene-api-gateway:1.0|Backend/api-gateway|Backend/api-gateway/Dockerfile"
      "arene-frontend:2.0|Frontend|Frontend/Dockerfile"
    )
  else
    images+=(
      "arene-ms1-challenges:1.0|Backend/ms1-challenges|Backend/ms1-challenges/Dockerfile"
      "arene-ms2-participants:1.0|Backend/ms2-participants|Backend/ms2-participants/Dockerfile"
      "arene-ms3-soumissions:1.0|Backend/soumission|Backend/soumission/Dockerfile"
      "arene-ms4-evaluation:1.0|Backend/ms4-evaluation|Backend/ms4-evaluation/Dockerfile"
      "arene-ms5-verification:1.0|Backend/ms5-verification|Backend/ms5-verification/Dockerfile"
      "arene-ms6-reputation:1.0|Backend/ms6-reputation|Backend/ms6-reputation/Dockerfile"
      "arene-ms8-mcp-server:1.0|Backend/ms8-mcp-server|Backend/ms8-mcp-server/Dockerfile"
      "arene-api-gateway:1.0|Backend/api-gateway|Backend/api-gateway/Dockerfile"
      "arene-frontend:2.0|Frontend|Frontend/Dockerfile"
    )
  fi

  echo "==> Loading base infrastructure images into Minikube"
  local base_images=(
    "postgres:16-alpine"
    "quay.io/keycloak/keycloak:26.8.3"
    "rabbitmq:3.13-management-alpine"
    "mysql:8.4"
    "pgvector/pgvector:pg16"
  )
  for image in "${base_images[@]}"; do
    if minikube image ls 2>/dev/null | grep -Fq "$image"; then
      echo "  image already in minikube: $image"
      continue
    fi
    if ! docker image inspect "$image" >/dev/null 2>&1; then
      echo "  pulling $image on host"
      docker pull "$image"
    fi
    echo "  loading base image into minikube: $image"
    minikube image load "$image"
  done

  echo "==> Ensuring local application images are available in Minikube"
  for spec in "${images[@]}"; do
    IFS='|' read -r image context dockerfile <<< "$spec"
    ensure_image "$image" "$context" "$dockerfile"
  done

  echo "==> Applying k8s overlay: k8s/overlays/$MODE"
  kubectl delete namespace "$NAMESPACE" --ignore-not-found --wait=true --timeout=120s >/dev/null 2>&1 || true
  kubectl apply -k "k8s/overlays/$MODE"

  echo "==> Waiting for deployments to become available..."
  local timeout="${K8S_WAIT_TIMEOUT:-600s}"
  if ! kubectl -n "$NAMESPACE" wait --for=condition=available deployment --all --timeout="$timeout"; then
    echo "WARNING: Some deployments are not ready. Current state:" >&2
    kubectl -n "$NAMESPACE" get pods -o wide >&2 || true
    kubectl -n "$NAMESPACE" get events --sort-by=.lastTimestamp | tail -30 >&2 || true
    exit 1
  fi

  echo "==> Starting port-forwards"
  mkdir -p "$REPO_ROOT/run"
  for f in "$REPO_ROOT"/run/minikube-pf-*.pid; do
    [[ -f "$f" ]] || continue
    kill "$(cat "$f")" 2>/dev/null || true
    rm -f "$f"
  done
  start_port_forward() {
    local name="$1" mapping="$2"
    nohup kubectl -n "$NAMESPACE" port-forward "svc/$name" "$mapping" >"$REPO_ROOT/run/minikube-pf-$name.log" 2>&1 &
    echo $! > "$REPO_ROOT/run/minikube-pf-$name.pid"
  }
  start_port_forward frontend 14200:80
  start_port_forward api-gateway 18080:8080
  start_port_forward keycloak 8180:8080
  start_port_forward eureka1 18761:8761
  start_port_forward eureka2 18762:8762
  start_port_forward prometheus 9090:9090
  start_port_forward grafana 3001:3001

  echo "==> Waiting for Keycloak realm arene through port-forward..."
  local code=0
  for _ in $(seq 1 60); do
    code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8180/realms/arene/.well-known/openid-configuration 2>/dev/null || true)
    if [[ "$code" == "200" ]]; then break; fi
    sleep 2
  done
  if [[ "$code" != "200" ]]; then
    echo "WARNING: Keycloak realm not ready yet (HTTP $code); check 'kubectl -n arene logs deploy/keycloak'." >&2
  else
    configure_keycloak_idps
  fi

  echo
  echo "Mode '$MODE' is ready on Minikube."
  echo "Frontend:   http://localhost:14200"
  echo "Gateway:    http://localhost:18080"
  echo "Keycloak:   http://localhost:8180 (admin/admin)"
  echo "Eureka:     http://localhost:18761 and http://localhost:18762"
  echo "Prometheus: http://localhost:9090"
  echo "Grafana:    http://localhost:3001 (admin/admin)"
  echo "Stop:     scripts/minikube.sh stop [--delete]"
}

stop_app() {
  echo "==> Stopping Arène port-forwards"
  for f in "$REPO_ROOT"/run/minikube-pf-*.pid; do
    [[ -f "$f" ]] || continue
    kill "$(cat "$f")" 2>/dev/null || true
    rm -f "$f"
  done
  if command -v kubectl >/dev/null 2>&1; then
    kubectl delete namespace "$NAMESPACE" --ignore-not-found --wait=true --timeout=120s >/dev/null 2>&1 || true
  fi
  if (( DELETE_CLUSTER )); then
    need minikube
    echo "==> Deleting Minikube cluster"
    minikube delete
  else
    echo "Cluster kept. Use 'scripts/minikube.sh stop --delete' to remove it."
  fi
}

case "$ACTION" in
  start|up) start_app ;;
  stop|down)
    # Allow mode positional after stop but ignore it (namespace is shared)
    stop_app ;;
  status)
    need kubectl; kubectl -n "$NAMESPACE" get pods,svc ;;
  *) echo "Unknown action: $ACTION" >&2; usage; exit 2 ;;
esac
