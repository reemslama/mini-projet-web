#!/usr/bin/env bash
# Arrête un environnement Arène sur Minikube. Usage: ./scripts/stop-minikube.sh [dev|test|prod] [--delete]
set -euo pipefail

ENV_NAME="dev"
DELETE_CLUSTER=false
for arg in "$@"; do
  case "$arg" in
    dev|test|prod) ENV_NAME="$arg" ;;
    --delete) DELETE_CLUSTER=true ;;
    -h|--help) echo "Usage: $0 [dev|test|prod] [--delete]"; exit 0 ;;
    *) echo "Arg inconnu: $arg" >&2; exit 1 ;;
  esac
done

case "$ENV_NAME" in
  dev)  NAMESPACE="arene-dev" ;;
  test) NAMESPACE="arene-test" ;;
  prod) NAMESPACE="arene-prod" ;;
esac

command -v kubectl >/dev/null 2>&1 || { echo "ERREUR: kubectl introuvable." >&2; exit 1; }

echo "==> Suppression du namespace ${NAMESPACE}"
kubectl delete namespace "$NAMESPACE" --ignore-not-found

if [ "$DELETE_CLUSTER" = true ]; then
  command -v minikube >/dev/null 2>&1 || { echo "ERREUR: minikube introuvable." >&2; exit 1; }
  echo "==> Suppression du cluster minikube"
  minikube delete
else
  echo "==> Cluster minikube conservé (utilise --delete pour le supprimer)"
fi
