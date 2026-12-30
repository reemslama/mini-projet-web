#!/usr/bin/env bash
# Arrête le déploiement Arène sur Minikube. Usage: ./scripts/stop-minikube.sh [dev|test|prod] [--delete]
set -euo pipefail

NAMESPACE="arene"
DELETE_CLUSTER=false
ENV_NAME="test"

for arg in "$@"; do
  case "$arg" in
    --delete) DELETE_CLUSTER=true ;;
    dev|test|prod) ENV_NAME="$arg" ;;
    -h|--help)
      echo "Usage: $0 [dev|test|prod] [--delete]"
      echo "  --delete  supprime aussi le cluster minikube"
      exit 0 ;;
    *) echo "Arg inconnu: $arg" >&2; exit 1 ;;
  esac
done

OVERLAY="k8s/overlays/${ENV_NAME}"
command -v kubectl >/dev/null 2>&1 || { echo "ERREUR: kubectl introuvable." >&2; exit 1; }

echo "==> Suppression des ressources k8s (${OVERLAY})"
kubectl delete -k "$OVERLAY" --ignore-not-found || true

if [ "$DELETE_CLUSTER" = true ]; then
  command -v minikube >/dev/null 2>&1 || { echo "ERREUR: minikube introuvable." >&2; exit 1; }
  echo "==> Suppression du cluster minikube"
  minikube delete
else
  echo "==> Cluster minikube conservé (utilise --delete pour le supprimer)"
fi
