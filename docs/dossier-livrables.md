---
title: Dossier des livrables — Atelier Microservices (MS3 Soumissions + MS5 Vérification)
date: 2026-12-29
tags:
  - microservices
  - dossier
  - index
aliases:
  - Dossier livrables
---

# Dossier des livrables — 4 parties

> [!abstract] Index
> Les livrables sont **séparés par partie** (fichier dédié chacun). MS3-Soumissions et
> MS5-Vérification sont les microservices portés par ce binôme ; l'infrastructure est
> partagée par le groupe.

## Livrables

| Partie | Document | Contenu |
| --- | --- | --- |
| 1 | [[partie1-docker]] | Dockerfiles, Docker Hub, compose (DB par MS, réseau, volumes, ordre, Eureka 2 pairs, instances multiples, frontend via Gateway) |
| 2 | [[partie2-keycloak-securite]] | Keycloak, realm, rôles → Spring, `iss`, propagation JWT async, tokens & droits |
| 3 | [[partie3-fonctionnalites-ms3-ms5]] | MS3 : 2+1 sync, 3 async ; MS5 : 2 sync + 2 async (outbox, listener Rabbit) |
| 4 | [[partie4-api-gateway]] | Gateway/Eureka, point d'entrée unique, Swagger unifié, LB Random + Header Hash, Circuit Breaker MS6 |

## Preuves transverses

- Tests Maven : **MS3 = 47 tests / 0 échec**, **MS5 = 44 tests / 0 échec**.
- Preuves existantes : `docs/evidence/` (load-balancing, circuit-breaker, postman-run,
  openfeign-e2e, verdict-e2e-evidence) et `docs/screenshots/`.
- Docs d'appui : [[api-gateway]], [[verdict-e2e]], [[postman-tests-soumission-verification]],
  [[postman-tests-api-gateway-verification]], [[Atelier-docker-compose-VF]].

## Démarrage

```bash
cp .env.example .env
docker compose up -d                 # pile complète (infra + MS + gateway + frontend)
docker compose --profile lb up -d    # + répliques MS1/MS2 (démo load balancing)
scripts/compose.sh start test                 # variante avec logs et vérifications
```

Ports utiles : Keycloak `8180`, RabbitMQ `15672`, Eureka `18761/18762`, Gateway `18080`,
Frontend `14200`.

## Checklist de soumission

- [x] Dockerfile par MS ; images `arene-*:1.0` construites
- [ ] Publication Docker Hub manuelle (`docker compose push` après `docker login`) — l'ancien script `push-to-dockerhub.sh` a été retiré lors du nettoyage des scripts
- [x] Compose : DB par MS, réseau partagé, volume sur chaque image, ordre explicite
- [x] Eureka 2 pairs ; MS3 × 2 + MS5 × 2 (MS1/MS2 × 2 via `--profile lb`)
- [x] Frontend conteneurisé, appels uniquement via la Gateway
- [x] Keycloak ordonné, realm importé, rôles → Spring, `iss` vérifié
- [x] JWT propagé Feign/RestClient/AMQP (MS3 ↔ MS5)
- [x] MS3 : 2 sync × 1 MS + 1 sync × 2 MS + 3 async
- [x] MS5 : 2 sync + 2 async (outbox + RabbitMQ listener)
- [x] Gateway/Eureka, Swagger unifié, Postman via 18080
- [x] Random (MS2) + Header Hash (MS1) + Round Robin (MS3/MS5)
- [x] Circuit breaker MS6 + fallback (`docs/evidence/circuit-breaker.txt`)
- [x] Screenshots de la pile démarrée (`docs/screenshots/` : eureka, swagger, keycloak, rabbitmq, frontend + `docs/evidence/*`)
- [ ] Publier les images sur Docker Hub (`docker compose push`, compte `ameen969`)

> [!warning] Mise à jour 2026-12-30
> Le périmètre courant de MS5 est réduit aux endpoints de similarité (voir `contracts/ms5-verification.openapi.yaml`). Les mentions ci-dessous de 44 tests MS5 / vérification / outbox correspondent à la version historique antérieure à cette réduction.

> [!warning] Mise à jour 2026-12-30
> Le périmètre courant de MS5 est réduit aux endpoints de similarité (voir `contracts/ms5-verification.openapi.yaml`). Les mentions ci-dessous de 44 tests MS5 / vérification / outbox correspondent à la version historique antérieure à cette réduction.

## 9. Fichiers livrés / corrigés dans cette passe

- `keycloak/arene-realm.json` : rôles `SERVICE_MS3`/`SERVICE_MS5`, compte de service.
- `Backend/soumission/.../config/SecurityConfig.java` : ACL + rôles service + `ms3.security.enabled`.
- `Backend/soumission/.../messaging/` : `SubmissionCommandConsumer` (JWT AMQP → SecurityContext),
  `SubmissionEventProducer` (header `Authorization` + publication résiliente + `publishCloseSubmissions`),
  `SubmissionRestController` (endpoint `POST .../challenge/{id}/close`).
- `Backend/ms5-verification/.../adapter/web/SecurityConfig.java` : `iss` + ACL + rôles.
- `Backend/ms5-verification/.../adapter/integration/` : `KeycloakTokenProvider` (token service-à-service),
  `FeignSecurityConfig` (JWT sur Feign MS5→MS3), `RestClientVerdictPublisher` (header `Authorization`).
- `Backend/ms5-verification/.../adapter/messaging/` : `Ms5RabbitConfig`, `SubmissionSubmittedListener`
  (nouveaux), `OutboxDispatcher` (publication RabbitMQ réelle + JWT).
- `docker-compose.yml` : volumes frontend, `depends_on` Keycloak MS3/MS4/MS5, répliques MS1/MS2 (`lb`),
  env MS3/MS5 (JWT, messagerie), alias réseau `ms3-soumissions`, `MS3_URL: http://ms3-soumissions:8083`.
- `Backend/api-gateway/.../application.properties` : CORS `localhost:14200`.
- `.env.example` (étendu) ; scripts de lancement standardisés dans `scripts/` (Compose + Minikube, Linux/Windows).
