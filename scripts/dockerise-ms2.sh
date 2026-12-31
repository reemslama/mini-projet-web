#!/usr/bin/env bash
# Atelier « Dockerisation d'un MS » appliqué à MS2 Participants (microservice Candidat).
# Construit le JAR, l'image Docker, démarre un conteneur autonome (profil standalone)
# et vérifie une route REST.
#
# Usage:
#   scripts/dockerise-ms2.sh                    # image arene-ms2-participants:1.0, port 18082
#   IMAGE=monuser/arene-ms2-participants:1.0 scripts/dockerise-ms2.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MS2="$ROOT/Backend/ms2-participants"
IMAGE="${IMAGE:-arene-ms2-participants:1.0}"
CONTAINER="${CONTAINER:-demoContainer}"
HOST_PORT="${HOST_PORT:-18082}"

if ! docker info >/dev/null 2>&1; then
  echo "ERREUR: le daemon Docker n'est pas accessible." >&2
  exit 1
fi

echo "==> 1/4 mvn clean install (JAR exécutable)"
(cd "$MS2" && mvn -B clean install -DskipTests)

echo "==> 2/4 docker build -t $IMAGE ."
docker build -t "$IMAGE" "$MS2"

echo "==> 3/4 docker run -d -p $HOST_PORT:8082 --name $CONTAINER $IMAGE --spring.profiles.active=standalone"
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d -p "$HOST_PORT:8082" --name "$CONTAINER" \
  "$IMAGE" --spring.profiles.active=standalone

echo "==> 4/4 attente de /actuator/health puis test de /api/participants/hello"
for i in $(seq 1 60); do
  if curl -fsS "http://localhost:$HOST_PORT/actuator/health" >/dev/null 2>&1; then
    curl -fsS "http://localhost:$HOST_PORT/api/participants/hello"
    echo ""
    echo "OK : $CONTAINER répond sur http://localhost:$HOST_PORT"
    exit 0
  fi
  sleep 2
done

echo "ERREUR: $CONTAINER n'a pas répondu à temps (voir docker logs $CONTAINER)." >&2
exit 1
