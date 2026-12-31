---
title: Livrable 1 — Docker & Docker Compose
date: 2026-12-29
tags:
  - livrable
  - docker
  - docker-compose
  - partie1
aliases:
  - Partie 1 Docker
---

# Livrable 1 — Docker & Docker Compose

> [!abstract] Périmètre
> Dockerfile par microservice, publication Docker Hub, orchestration `docker-compose.yml` :
> base de données par MS, réseau partagé, volume sur chaque image, ordre de démarrage
> explicite, communication sync + async, frontend via Gateway uniquement, Eureka multi-pairs,
> instances multiples pour le load balancing.

## 1.1 Dockerfile par microservice

Chaque service a un `Dockerfile` multi-stage (build Maven → image JRE Alpine) :

| Image | Dockerfile |
| --- | --- |
| `arene-eureka-server:1.0` | `Backend/eureka-server/Dockerfile` |
| `arene-ms1-challenges:1.0` | `Backend/ms1-challenges/Dockerfile` |
| `arene-ms2-participants:1.0` | `Backend/ms2-participants/Dockerfile` |
| `arene-ms3-soumissions:1.0` | `Backend/soumission/Dockerfile` |
| `arene-ms4-evaluation:1.0` | `Backend/ms4-evaluation/Dockerfile` |
| `arene-ms5-verification:1.0` | `Backend/ms5-verification/Dockerfile` |
| `arene-ms6-reputation:1.0` | `Backend/ms6-reputation/Dockerfile` |
| `arene-api-gateway:1.0` | `Backend/api-gateway/Dockerfile` |
| `arene-frontend:2.0` | `Frontend/Dockerfile` |

## 1.2 Build & publication Docker Hub

```bash
# Build local (exemple MS3 / MS5, nos microservices)
docker build -t arene-ms3-soumissions:1.0 Backend/soumission
docker build -t arene-ms5-verification:1.0 Backend/ms5-verification

# Publication (les 9 images)
export DOCKERHUB_USER=ameen969
docker login --username "$DOCKERHUB_USER"
# Publication manuelle : docker login puis docker compose push
# (les images locales sont taguées arene-*:1.0 / arene-frontend:2.0)
```

Repos Docker Hub : `ameen969/arene-ms3-soumissions`, `ameen969/arene-ms5-verification`, etc.
Les images locales sont taguées `arene-*:1.0` (et `arene-frontend:2.0`) ; utilisez `docker tag`/`docker compose push` pour les publier.
puis `docker push`.

## 1.3 Structure du docker-compose

> [!success] Les 6 exigences
> 1. **Base de données par MS** : `ms3-db` (MySQL 8.4), `ms4-db` (MySQL 8.4), `ms2-db`
>    (MySQL 8.4), `ms5-db` (pgvector/pg16), `keycloak-db` (Postgres 16).
>    MS1/MS6 : base H2 **dédiée en mémoire** dans leur conteneur (choix documenté en commentaire).
> 2. **Réseau partagé** : `arene-network` (bridge), joint par tous les conteneurs.
> 3. **Volume sur chaque image** : logs `*_logs` (eureka1/2, ms1_1/2, ms2_1/2, ms3_1/2, ms4_1/2,
>    ms5_1/2, gateway, frontend) + données `*_db_data`, `rabbitmq_data`.
> 4. **Ordre de démarrage explicite** (`depends_on`) :
>    `keycloak-db → keycloak` ; `ms3-db + rabbitmq + eureka1/2 + keycloak → ms3-*` ;
>    `ms5-db + rabbitmq + eureka1/2 + keycloak → ms5-*` ; `api-gateway` attend tous les MS ;
>    `frontend` attend `api-gateway`.
> 5. **Eureka multi-pairs** : `eureka1` (8761) ↔ `eureka2` (8762), `defaultZone` croisée.
> 6. **Instances multiples** : MS3 × 2, MS5 × 2 par défaut ; `--profile lb` ajoute MS1 × 2
>    (Header Hash) et MS2 × 2 (Random) pour la démonstration de load balancing (voir
>    [[partie4-api-gateway]]).

## 1.4 Preuves

> [!note] Preuves (pile démarrée)
> - `docs/evidence/docker-compose-ps.txt` — 21 conteneurs, tous Up.
> - `docs/evidence/docker-images.txt` — les 9 images `arene-*:1.0`.
> - `docs/evidence/docker-network.txt` — 20 conteneurs sur le réseau partagé `arene-network`.
> - `docs/evidence/docker-volumes.txt` — volumes logs + données.

## 1.5 Frontend 100 % via la Gateway

`Frontend/src/index.ts` proxy `/ms1`…`/ms6` et `/api` vers `http://api-gateway:8080`.
Le frontend conteneurisé (Bun :3000, publié sur `localhost:14200`) n'appelle jamais un
microservice en direct ; la Gateway ajoute `http://localhost:14200` à ses origines CORS.

Détail pédagogique complet : [[Atelier-docker-compose-VF]] (dossier `docs/docker-resources/`).
