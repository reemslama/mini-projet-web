#!/usr/bin/env bash
# Arrête le déploiement Arène sur Minikube (garde le cluster sauf --delete).
set -euo pipefail

NAMESPACE="arene"
DELETE_CLUSTER=false
for arg in "$@"; do
  case "$arg" in
    --delete) DELETE_CLUSTER=true ;;
    -h|--help) echo "Usage: $0 [--delete]"; echo "  --delete  supprime aussi le cluster minikube"; exit 0 ;;
    *) echo "Arg inconnu: $arg" >&2; exit 1 ;;
  esac
done

command -v kubectl >/dev/null 2>&1 || { echo "ERREUR: kubectl introuvable." >&2; exit 1; }

echo "==> Suppression des ressources k8s (namespace $NAMESPACE)"
kubectl delete -f k8s/apps.yaml --ignore-not-found
kubectl delete -f k8s/infra.yaml --ignore-not-found
kubectl delete -f k8s/configmap.yaml --ignore-not-found
kubectl delete -f k8s/secret.example.yaml --ignore-not-found
kubectl delete -f k8s/namespace.yaml --ignore-not-found

if [ "$DELETE_CLUSTER" = true ]; then
  command -v minikube >/dev/null 2>&1 || { echo "ERREUR: minikube introuvable." >&2; exit 1; }
  echo "==> Suppression du cluster minikube"
  minikube delete
else
  echo "==> Cluster minikube conservé (utilise --delete pour le supprimer)"
fi
