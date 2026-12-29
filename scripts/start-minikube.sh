#!/usr/bin/env bash
# Démarre Arène sur Minikube (local/dev). Ouvre ensuite http://localhost:14200
set -euo pipefail

NAMESPACE="arene"
MEMORY="${MINIKUBE_MEMORY:-4096}"
CPUS="${MINIKUBE_CPUS:-4}"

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

echo "==> Application des manifests k8s/"
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.example.yaml
kubectl apply -f k8s/infra.yaml
kubectl apply -f k8s/apps.yaml

echo "==> Attente des déploiements (cela peut prendre quelques minutes)..."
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
echo "Plateforme prête."
echo "  UI       : http://localhost:14200"
echo "  API      : http://localhost:18080"
echo "  Keycloak : http://localhost:8180 (admin/admin)"
echo ""
echo "Laisse ce terminal ouvert (Ctrl+C pour arrêter les port-forwards)."
wait
