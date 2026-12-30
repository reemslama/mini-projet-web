#!/usr/bin/env bash
# Démarre Arène sur Minikube. Usage: ./scripts/start-minikube.sh [dev|test|prod]
set -euo pipefail

ENV_NAME="${1:-test}"
case "$ENV_NAME" in
  dev|test|prod) ;;
  -h|--help)
    echo "Usage: $0 [dev|test|prod]"
    echo "  dev   = ms3-soumission + ms5-verification + frontend + mcp (+ required infra), no replicas"
    echo "  test  = full stack (infra + services + db), no replicas (default)"
    echo "  prod  = full stack (infra + services + db), with replicas"
    exit 0 ;;
  *) echo "ERREUR: env inconnu '$ENV_NAME' (attendu: dev|test|prod)" >&2; exit 1 ;;
esac

NAMESPACE="arene"
MEMORY="${MINIKUBE_MEMORY:-4096}"
CPUS="${MINIKUBE_CPUS:-4}"
OVERLAY="k8s/overlays/${ENV_NAME}"

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERREUR: '$1' introuvable." >&2; exit 1; }; }
need minikube
need kubectl

cleanup() {
  echo ""
  echo "==> Arrêt des port-forwards"
  jobs -p | xargs -r kill 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "==> Démarrage Minikube (memory=${MEMORY}MB, cpus=${CPUS})"
minikube start --memory="$MEMORY" --cpus="$CPUS"

echo "==> Application des manifests (${OVERLAY})"
kubectl apply -k "$OVERLAY"

echo "==> Attente des déploiements (cela peut prendre quelques minutes)..."
kubectl -n "$NAMESPACE" wait --for=condition=available deployment --all --timeout=600s || {
  echo "ATTENTION: certains déploiements ne sont pas prêts. État actuel:" >&2
  kubectl -n "$NAMESPACE" get pods >&2
}

echo "==> Port-forward (services présents dans l'env '$ENV_NAME')"
if kubectl -n "$NAMESPACE" get svc frontend >/dev/null 2>&1; then
  kubectl -n "$NAMESPACE" port-forward svc/frontend 14200:80 >/tmp/arene-pf-frontend.log 2>&1 &
  echo "  UI       : http://localhost:14200"
fi
if kubectl -n "$NAMESPACE" get svc api-gateway >/dev/null 2>&1; then
  kubectl -n "$NAMESPACE" port-forward svc/api-gateway 18080:8080 >/tmp/arene-pf-gateway.log 2>&1 &
  echo "  API      : http://localhost:18080"
fi
if kubectl -n "$NAMESPACE" get svc keycloak >/dev/null 2>&1; then
  kubectl -n "$NAMESPACE" port-forward svc/keycloak 8180:8080 >/tmp/arene-pf-keycloak.log 2>&1 &
  echo "  Keycloak : http://localhost:8180 (admin/admin)"
fi
sleep 2

echo ""
echo "Env '$ENV_NAME' prêt. Laisse ce terminal ouvert (Ctrl+C pour arrêter les port-forwards)."
wait
