#!/usr/bin/env bash
# Démarre Arène sur Minikube (local/dev, petites ressources). Pas pour la prod.
set -euo pipefail

NAMESPACE="arene"
MEMORY="${MINIKUBE_MEMORY:-4096}"
CPUS="${MINIKUBE_CPUS:-4}"

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERREUR: '$1' introuvable." >&2; exit 1; }; }
need minikube
need kubectl

echo "==> Démarrage Minikube (memory=${MEMORY}MB, cpus=${CPUS})"
minikube start --memory="$MEMORY" --cpus="$CPUS"

echo "==> Application des manifests k8s/"
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.example.yaml
kubectl apply -f k8s/infra.yaml
kubectl apply -f k8s/apps.yaml

echo "==> Attente des pods (Ctrl+C pour arrêter l'attente, les pods continuent)"
kubectl -n "$NAMESPACE" get pods
echo ""
echo "Pour suivre:  kubectl -n $NAMESPACE get pods -w"
echo ""
echo "Pour accéder (terminaux séparés):"
echo "  kubectl -n $NAMESPACE port-forward svc/frontend 14200:80"
echo "  kubectl -n $NAMESPACE port-forward svc/api-gateway 18080:8080"
echo "  kubectl -n $NAMESPACE port-forward svc/keycloak 8180:8080"
echo ""
echo "UI: http://localhost:14200  |  API: http://localhost:18080  |  Keycloak: http://localhost:8180"
