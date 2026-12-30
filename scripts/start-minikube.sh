#!/usr/bin/env bash
# Démarre Arène sur Minikube (local/dev). Usage: ./scripts/start-minikube.sh [dev|test|prod]
set -euo pipefail

ENV_NAME="${1:-dev}"
case "$ENV_NAME" in
  dev)  NAMESPACE="arene-dev"  ; MEMORY_DEFAULT=4096 ;;
  test) NAMESPACE="arene-test" ; MEMORY_DEFAULT=6144 ;;
  prod) NAMESPACE="arene-prod" ; MEMORY_DEFAULT=8192 ;;
  -h|--help) echo "Usage: $0 [dev|test|prod]"; exit 0 ;;
  *) echo "Env inconnu: $ENV_NAME (attendu: dev|test|prod)" >&2; exit 1 ;;
esac

MEMORY="${MINIKUBE_MEMORY:-$MEMORY_DEFAULT}"
CPUS="${MINIKUBE_CPUS:-4}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
P="$ROOT/k8s/base/parts"

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERREUR: '$1' introuvable." >&2; exit 1; }; }
need minikube
need kubectl

cleanup() {
  echo ""
  echo "==> Arrêt des port-forwards"
  jobs -p | xargs -r kill 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "==> Démarrage Minikube (env=${ENV_NAME}, memory=${MEMORY}MB, cpus=${CPUS})"
minikube start --memory="$MEMORY" --cpus="$CPUS"

echo "==> Namespace ${NAMESPACE}"
kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

echo "==> Config/Secrets/Infra"
kubectl -n "$NAMESPACE" apply \
  -f "$P/arene-config-configmap.yaml" \
  -f "$P/arene-secrets-secret.yaml" \
  -f "$P/eureka1-deployment.yaml" -f "$P/eureka1-service.yaml" \
  -f "$P/eureka2-deployment.yaml" -f "$P/eureka2-service.yaml" \
  -f "$P/rabbitmq-deployment.yaml" -f "$P/rabbitmq-service.yaml" \
  -f "$P/ms3-db-deployment.yaml" -f "$P/ms3-db-service.yaml" \
  -f "$P/ms5-db-deployment.yaml" -f "$P/ms5-db-service.yaml" \
  -f "$P/keycloak-db-deployment.yaml" -f "$P/keycloak-db-service.yaml" \
  -f "$P/keycloak-deployment.yaml" -f "$P/keycloak-service.yaml"

apply_svc() { kubectl -n "$NAMESPACE" apply -f "$P/$1-deployment.yaml" -f "$P/$1-service.yaml"; }

echo "==> Services (${ENV_NAME})"
if [ "$ENV_NAME" = "dev" ]; then
  for s in ms3-soumissions ms5-verification ms8-mcp-server api-gateway frontend; do apply_svc "$s"; done
else
  for s in ms1-challenges ms2-participants ms3-soumissions ms4-evaluation ms5-verification ms6-reputation ms8-mcp-server api-gateway frontend; do apply_svc "$s"; done
fi

if [ "$ENV_NAME" = "prod" ]; then
  echo "==> Scale replicas (prod)"
  for d in ms1-challenges ms2-participants ms3-soumissions ms4-evaluation ms5-verification ms6-reputation ms8-mcp-server api-gateway frontend; do
    kubectl -n "$NAMESPACE" scale deployment "$d" --replicas=2
  done
fi

echo "==> Attente des déploiements (quelques minutes)..."
kubectl -n "$NAMESPACE" wait --for=condition=available deployment --all --timeout=600s || {
  echo "ATTENTION: certains déploiements ne sont pas prêts. État actuel:" >&2
  kubectl -n "$NAMESPACE" get pods >&2
}

echo "==> Port-forward (frontend/gateway/keycloak)"
kubectl -n "$NAMESPACE" port-forward svc/frontend 14200:80 >/tmp/arene-pf-frontend.log 2>&1 &
kubectl -n "$NAMESPACE" port-forward svc/api-gateway 18080:8080 >/tmp/arene-pf-gateway.log 2>&1 &
kubectl -n "$NAMESPACE" port-forward svc/keycloak 8180:8080 >/tmp/arene-pf-keycloak.log 2>&1 &
sleep 2

echo ""
echo "Plateforme prête (env=${ENV_NAME}, namespace=${NAMESPACE})."
echo "  UI       : http://localhost:14200"
echo "  API      : http://localhost:18080"
echo "  Keycloak : http://localhost:8180 (admin/admin)"
echo ""
echo "Laisse ce terminal ouvert (Ctrl+C pour arrêter les port-forwards)."
wait
