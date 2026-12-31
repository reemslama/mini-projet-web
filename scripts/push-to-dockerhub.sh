#!/usr/bin/env bash
# Publie toutes les images Arène vers Docker Hub.
#
# Usage:
#   DOCKERHUB_USER=votreuser scripts/push-to-dockerhub.sh
#   DOCKERHUB_USER=votreuser scripts/push-to-dockerhub.sh 1.0   # tag personnalisé
#
# Pré-requis : `docker login` effectué (ou DOCKERHUB_TOKEN défini, voir ci-dessous).
set -euo pipefail

DOCKERHUB_USER="${DOCKERHUB_USER:?DOCKERHUB_USER est requis (ex: export DOCKERHUB_USER=monlogin)}"
TAG="${1:-1.0}"

if ! docker info >/dev/null 2>&1; then
  echo "ERREUR: le daemon Docker n'est pas accessible." >&2
  exit 1
fi

if ! docker system info 2>/dev/null | grep -q "Username"; then
  echo "Vous n'êtes pas connecté à Docker Hub."
  if [[ -n "${DOCKERHUB_TOKEN:-}" ]]; then
    echo "$DOCKERHUB_TOKEN" | docker login --username "$DOCKERHUB_USER" --password-stdin
  else
    docker login --username "$DOCKERHUB_USER"
  fi
fi

IMAGES=(
  arene-eureka-server
  arene-ms1-challenges
  arene-ms2-participants
  arene-ms3-soumissions
  arene-ms4-evaluation
  arene-ms5-verification
  arene-ms6-reputation
  arene-ms8-mcp-server
  arene-api-gateway
  arene-frontend
)

for image in "${IMAGES[@]}"; do
  if [[ "$image" == "arene-frontend" ]]; then
    local_ref="${image}:2.0"
  else
    local_ref="${image}:1.0"
  fi
  hub_ref="${DOCKERHUB_USER}/${image}:${TAG}"
  echo "==> ${local_ref} -> ${hub_ref}"
  docker tag "$local_ref" "$hub_ref"
  docker push "$hub_ref"
done

echo ""
echo "Toutes les images sont publiées sous ${DOCKERHUB_USER}/arene-*:${TAG}"
