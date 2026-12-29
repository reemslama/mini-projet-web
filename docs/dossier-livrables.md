---
title: Dossier des livrables — Atelier Microservices (MS3 Soumissions + MS5 Vérification)
date: 2026-12-29
tags:
  - microservices
  - docker
  - keycloak
  - api-gateway
  - livrables
  - soumission
  - verification
aliases:
  - Dossier livrables
---

# Dossier des livrables — Partie 1 à 4

> [!abstract] Ce dossier
> Preuve complète des 4 parties de l'atelier, avec les **commandes exactes**, les
> **liens de preuve** (screenshots + evidence) et la **checklist de soumission**.
> Les 2 microservices portés par ce binôme sont **MS3-Soumissions** et **MS5-Vérification** ;
> l'infrastructure (compose, Keycloak, Gateway) est partagée par le groupe.

## 1. Carte des livrables

| Partie | Sujet | Fichiers clés | Preuve |
| --- | --- | --- | --- |
| 1 | Docker / Docker Compose | `docker-compose.yml`, `Backend/*/Dockerfile`, `scripts/push-to-dockerhub.sh` | §2, `docs/docker-resources/Atelier-docker-compose-VF.md` |
| 2 | Keycloak & sécurité | `keycloak/arene-realm.json`, `Backend/{soumission,ms5-verification}/config` | §3 |
| 3 | Fonctionnalités métier MS3/MS5 | `Backend/soumission`, `Backend/ms5-verification` | §4, `docs/verdict-e2e.md` |
| 4 | API Gateway (LB, Swagger, Circuit Breaker) | `Backend/api-gateway` | §5, [[api-gateway]], `docs/evidence/*` |

## 2. Partie 1 — Docker & Docker Compose

### 2.1 Dockerfile par microservice

Chaque microservice (Eureka, MS1..MS6, Gateway, Frontend) possède son propre
`Dockerfile` multi-stage (build Maven → image JRE Alpine) :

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

### 2.2 Build & publication Docker Hub

> [!tip] Fait en 2 commandes
> ```bash
> docker build -t arene-ms3-soumissions:1.0 Backend/soumission
> docker build -t arene-ms5-verification:1.0 Backend/ms5-verification
> ```

Publication vers Docker Hub (les 9 images) :

```bash
export DOCKERHUB_USER=monlogin          # ou Docker Hub
docker login --username "$DOCKERHUB_USER"
scripts/push-to-dockerhub.sh            # tag par défaut : 1.0
scripts/push-to-dockerhub.sh 2.0        # tag personnalisé
```

Le script tagge chaque image locale `arene-*:1.0` en `$DOCKERHUB_USER/arene-*:<tag>`
puis `docker push`. Repos Docker Hub : `$DOCKERHUB_USER/arene-ms3-soumissions`,
`$DOCKERHUB_USER/arene-ms5-verification`, etc.

### 2.3 Structure du docker-compose

> [!warning] Les 6 exigences Partie 1
> 1. **Base de données par MS** : MySQL 8.4 (`ms3-db`, `ms4-db`, `ms2-db`), Postgres 16
>    (`ms5-db` pgvector), Postgres (`keycloak-db`) — MS1 et MS6 utilisent une base H2
>    **dédiée en mémoire** dans leur propre conteneur (choix documenté, commenté dans
>    `docker-compose.yml`).
> 2. **Réseau partagé** : `arene-network` (driver bridge) déclaré une fois, joint par tous.
> 3. **Volume Docker sur chaque image** : `*_logs` (eureka1/2, ms1_1/2, ms2_1/2, ms3_1/2,
>    ms4_1/2, ms5_1/2, gateway, frontend) + volumes de données `*_db_data`, `rabbitmq_data`.
> 4. **Ordre de démarrage explicite** : `depends_on` en cascade —
>    `keycloak-db → keycloak`, `ms3-db/rabbitmq/eureka1/eureka2/keycloak → ms3-*`,
>    `ms5-db/rabbitmq/eureka1/eureka2/keycloak → ms5-*`, puis `api-gateway` attend tous les MS,
>    et `frontend` attend `api-gateway`.
> 5. **Eureka multi-pairs** : `eureka1` (8761) et `eureka2` (8762) se découvrent mutuellement
>    (`defaultZone` croisée) — voir `docs/screenshots/reputation/eureka_peer1.png` et `eureka_peer2.png`.
> 6. **Plusieurs instances MS** : MS3 × 2 et MS5 × 2 en standard ; profil `--profile lb`
>    ajoute MS1 × 2 (Header Hash) et MS2 × 2 (Random) pour la démonstration de load balancing (§5.4).

Communication **synchrone** (OpenFeign + Eureka) et **asynchrone** (RabbitMQ) :
voir §4 pour le détail MS3/MS5.

### 2.4 Frontend 100 % via la Gateway

`Frontend/src/index.ts` proxy tous les appels (`/ms1`…`/ms6`, `/api`) vers
`http://api-gateway:8080`. Le frontend conteneurisé (`Frontend/Dockerfile`, Bun :3000)
est exposé sur `localhost:14200` et n'appelle **jamais** un microservice en direct.
La Gateway ajoute `http://localhost:14200` à sa liste CORS.

## 3. Partie 2 — Keycloak & sécurité

### 3.1 Conteneur Keycloak

`keycloak` (quay.io/keycloak/keycloak:26.8.3) tourne après `keycloak-db`
(Postgres dédiée) et **avant** MS3/MS4/MS5 (`depends_on`). Import automatique du realm
au premier démarrage via le volume `/opt/keycloak/data/import/arene-realm.json`.

### 3.2 Realm `arene`

`keycloak/arene-realm.json` définit :

| Rôle | Titulaires |
| --- | --- |
| `DEVELOPER` | `test/test`, `demo/demo1234`, `dev/dev1234` |
| `ADMIN` | `test`, `demo`, `admin/admin1234` |
| `EXPERT` | `test`, `demo`, `expert/expert1234` |
| `COMPANY` | `test`, `demo`, `company/company1234` |
| `SERVICE_MS3` / `SERVICE_MS5` | compte de service `service-account-arene-service` (client `arene-service`, secret `arene-service-secret`) |

Clients : `arene-frontend` (public, redirects `localhost:3000/*`, `localhost:14200/*`)
et `arene-service` (confidentiel, `serviceAccountsEnabled=true`, `use.jwt=true`) pour les
appels service-à-service MS3 ↔ MS5.

### 3.3 Intégration Spring (MS3 et MS5)

| Élément | MS3 | MS5 |
| --- | --- | --- |
| Dépendances | `spring-boot-starter-oauth2-resource-server`, `spring-security-oauth2-jose` | identiques |
| Issuer vérifié | `spring.security.oauth2.resourceserver.jwt.issuer-uri=${KEYCLOAK_ISSUER_URI}` | `ms5.issuer-uri` + `JwtValidators.createDefaultWithIssuer(...)` |
| JWK | `jwk-set-uri` → `http://keycloak:8080/realms/arene/protocol/openid-connect/certs` | identique |
| Rôles Keycloak → Spring | `JwtAuthenticationConverter` : `realm_access.roles` → `ROLE_*` | `JwtAuthenticationConverter` : idem (`adapter/web/SecurityConfig.java`) |
| ACL | `GET /api/submissions/**` (DEVELOPER/ADMIN/EXPERT/COMPANY/**SERVICE_MS5**), `PUT .../verdict` (ADMIN/EXPERT/**SERVICE_MS3**), `POST .../challenge/*/close` (ADMIN/COMPANY/EXPERT) | GET (5 rôles), POST vérifications (…/**SERVICE_MS3**), POST `/api/ai/**` (EXPERT/ADMIN) |
| Porte d'entrée | `ms3.security.enabled` (défaut **true** en prod) | `ms5.security.enabled` (défaut false en local, **true** profil prod) |

### 3.4 Propagation JWT dans les appels asynchrones

1. MS3 → Rabbit : `RabbitSecurityConfig.propagateJwtToRabbit` ajoute le header
   `Authorization` (JWT courant) à chaque message AMQP.
2. MS3 consomme `CLOSE_SUBMISSIONS` : `SubmissionCommandConsumer` décode le JWT du header,
   le convertit (`JwtAuthenticationConverter`) et restaure le `SecurityContext`
   (**mêmes rôles que les appels HTTP**), puis exécute le retrait des brouillons.
3. MS5 → MS3 : `KeycloakTokenProvider` propage le JWT utilisateur s'il existe, sinon obtient
   un **token de compte de service** (`client_credentials` sur `arene-service`, mis en cache).
   Utilisé par le Feign `SubmissionFeignClient` (`FeignSecurityConfig`) et par
   `RestClientVerdictPublisher` (PUT verdict).
4. MS5 outbox → Rabbit : `OutboxDispatcher` publie sur `arene.exchange` avec le header
   `Authorization`.
5. MS5 reçoit `SUBMISSION_SUBMITTED` : `SubmissionSubmittedListener` restaure le contexte
   depuis le header AMQP avant de relancer la vérification (donc l'enrichissement Feign vers
   MS3 repart avec un JWT valide).

> [!bug] Correctif livré (bloquant)
> En Docker, MS5 appelait MS3 **sans `Authorization`** → MS3 répondait 401 → MS5 répondait
> 503. Résolu : propagation Feign/RestClient/AMQP + rôle `SERVICE_MS3`/`SERVICE_MS5` +
> compte de service Keycloak.

### 3.5 Obtenir un token et tester les droits

```bash
TOKEN=$(curl -s -X POST http://localhost:8180/realms/arene/protocol/openid-connect/token \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'client_id=arene-frontend' -d 'grant_type=password' -d 'username=test' -d 'password=test' \
  | jq -r .access_token)

curl -i http://localhost:18080/ms3/api/submissions \
  -H "Authorization: Bearer $TOKEN"          # 200 (DEVELOPER)
curl -i -X POST http://localhost:18080/ms5/api/verifications \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"submissionId":"11111111-1111-1111-1111-111111111111"}'   # 202 (DEVELOPER)
# Sans token → 401 ; user « company » sur POST /ms3/api/submissions → 403.
```

## 4. Partie 3 — Fonctionnalités métier (MS3 + MS5)

### 4.1 MS3-Soumissions — 2 sync × 1 MS, 1 sync × 2 MS, 3 async

| # | Type | Feature | Endpoint | Appels distants |
| --- | --- | --- | --- | --- |
| S1 | sync (1 MS) | Éligibilité d'un défi | `GET /api/submissions/challenge/{id}/eligibility` | MS1-Challenges |
| S2 | sync (1 MS) | Profil candidat | `GET /api/submissions/applicant/{id}/profile` | MS2-Participants |
| S3 | sync (≥2 MS) | Contexte d'une soumission | `GET /api/submissions/{id}/context` | MS1 + MS2 |
| A1 | async | Notification création | `submission.created.queue` (`SUBMISSION_CREATED:<id>\|challenge=…\|applicant=…`) | — |
| A2 | async | Soumission figée → vérification | `submission.submitted.queue` (`SUBMISSION_SUBMITTED:<id>\|challenge=…\|applicant=…\|commit=…`) | MS5 (listener) |
| A3 | async | Clôture d'un défi | `POST /api/submissions/challenge/{id}/close` → `submission.command.queue` (`CLOSE_SUBMISSIONS:<challengeId>`) | MS3 lui-même (retrait des brouillons) |

Validation métier à la création : `RemoteSubmissionValidator` lit le défi (MS1) et le
candidat (MS2) via OpenFeign avant de persister — 404 distant → 404, MS injoignable → 503,
conflit deadline → 409.

### 4.2 MS5-Vérification — 2 sync + 2 async (technologie différente)

| # | Type | Feature | Endpoint / transport |
| --- | --- | --- | --- |
| S1 | sync | Lancer une vérification (idempotent, 202/409) | `POST /api/verifications` — enrichit depuis MS3 (Feign) |
| S2 | sync | Consulter une vérification + rapport | `GET /api/verifications/{id}` |
| A1 | async | Consommation `SUBMISSION_SUBMITTED` (RabbitMQ listener) | `submission.submitted.queue` → lance la vérification |
| A2 | async | Outbox → RabbitMQ (pattern **outbox**, polling DB + broker) | `arene.exchange` (routing key par événement), `VerificationWorker` (scheduler, poll 1 s) |

> [!example] Technologie différente de MS3
> MS3 utilise Feign/RabbitTemplate directs. MS5 s'appuie sur le **pattern Outbox**
> (`OutboxEventJpaRepository`, `OutboxDispatcher` toutes les 500 ms) et un
> **worker planifié** (`VerificationWorker`, `ms5.worker.poll-ms=1000`) qui fait transiter
> les verdicts par la base avant publication broker — ordre « DB puis broker » et idempotence.

Logique métier non triviale : politique de verdict déterministe (`VerdictPolicy`),
analyse de similarité (`AnalyzeSimilarity`), commandes validées (`CommandPolicy`),
retry de publication verdict vers MS3 (`RestClientVerdictPublisher`,
`ms5.verdict.publish.retry-delays-ms=2000,10000,60000`).

Preuve bout-en-bout : `docs/verdict-e2e.md` et `docs/evidence/verdict-e2e-evidence.txt`.

## 5. Partie 4 — API Gateway

### 5.1 Point d'entrée unique

La Gateway (`arene-api-gateway:1.0`, port publié **18080**) est enregistrée dans Eureka et
aiguille via `lb://<serviceId>` avec `StripPrefix` :

| Route | Service cible | Exemple via Gateway |
| --- | --- | --- |
| `/ms1/**` | `lb://ms1-challenges` | `GET http://localhost:18080/ms1/api/challenges` |
| `/ms2/**` | `lb://participants` | `GET http://localhost:18080/ms2/api/participants` |
| `/ms3/**` | `lb://ms3-soumissions` | §4.1 (MS3) |
| `/ms4/**` | `lb://ms4-evaluation` | `GET http://localhost:18080/ms4/api/evaluations` |
| `/ms5/**` | `lb://ms5-verification` | §4.2 (MS5) |
| `/ms6/**` | `lb://ms6-reputation` | `GET http://localhost:18080/ms6/api/reputation` |

Postman via la Gateway uniquement : [[postman-tests-soumission-verification]] et
[[postman-tests-api-gateway-verification]].

### 5.2 Preuves (Eureka + Swagger unifié)

- Registre Eureka : `http://localhost:18761`, `http://localhost:18762` —
  screenshots `docs/screenshots/api-gateway-eureka.png`,
  `docs/screenshots/reputation/eureka_peer1.png`, `eureka_peer2.png`,
  export XML `docs/evidence/openfeign-eureka-apps.xml`.
- Portail Swagger unifié (agrégation springdoc des 6 MS) :
  `http://localhost:18080/swagger-ui.html` — screenshot `docs/screenshots/api-gateway-swagger.png`.

### 5.3 Tests Postman par MS via la Gateway

`docs/evidence/postman-run.txt` et `docs/screenshots/api-gateway-postman.png`.
Reproduction rapide (token §3.5) :

```bash
curl -i http://localhost:18080/ms3/api/submissions -H "Authorization: Bearer $TOKEN"
curl -i -X POST http://localhost:18080/ms5/api/verifications \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"submissionId":"11111111-1111-1111-1111-111111111111"}'
```

### 5.4 Load balancing : Random + algorithme non-RR

- **MS2 — Random** : `ParticipantLoadBalancerConfig` (`RandomLoadBalancer`).
- **MS1 — Header Hash (ni RR ni Random)** : `ChallengeHashLoadBalancer` hache le header
  `X-Route-Key` → même requête, même instance.
- **MS3/MS5 — Round Robin** (Spring Cloud LoadBalancer par défaut) sur 2 instances.

Démarrage avec les répliques :

```bash
docker compose --profile lb up -d
# MS1 x2 (18081/18091), MS2 x2 (18082/18092), MS3 x2, MS5 x2
```

Preuve : `docs/evidence/load-balancing.txt` (extrait du journal de routage
`RoutingAuditFilter`), `docs/api-gateway.md`.

### 5.5 Circuit breaker (Resilience4j) sur MS6

`spring-cloud-starter-circuitbreaker-reactor-resilience4j`, route `/ms6/**` avec filtre
`CircuitBreaker` → `fallbackUri=forward:/fallback/ms` (`/fallback/ms` renvoie
« Service indisponible, veuillez réessayer plus tard »).

**Vérification (preuve `docs/evidence/circuit-breaker.txt`) :**

1. MS6 up : `curl http://localhost:18080/ms6/api/reputation` → 200.
2. `docker stop arene-ms6-reputation-1` (ou compose scale MS6 à 0).
3. Même requête → l'état OPEN bascule sur le fallback (200 avec message de secours).
4. `docker start arene-ms6-reputation-1` → retour à la normale après `waitDurationInOpenState`.

## 6. Démarrage rapide

```bash
cp .env.example .env                       # ajuster les secrets
docker compose build                        # ou : scripts/start-all.sh --build
docker compose up -d                        # infra + MS + gateway + frontend
docker compose --profile lb up -d           # + répliques MS1/MS2 (démo LB)
scripts/start-all.sh                        # variante avec logs et vérifications
```

Pile complète (conteneurs sains) sur ~2,4 Go RAM. Ports utiles : Keycloak `18180`,
RabbitMQ `15672`, Eureka `18761/18762`, Gateway `18080`, Frontend `14200`.

## 7. Preuve des tests Maven

| Module | Résultat |
| --- | --- |
| `Backend/soumission` | **47 tests, 0 échec** (`mvn test`) |
| `Backend/ms5-verification` | **44 tests, 0 échec** (`mvn test`) |

## 8. Checklist de soumission

- [x] Dockerfile par MS + images `arene-*:1.0` construites localement
- [x] Script `scripts/push-to-dockerhub.sh` prêt (à exécuter après `docker login`)
- [x] Compose : DB par MS, réseau partagé, volume sur chaque image, ordre explicite
- [x] Eureka 2 pairs + 2 instances MS3/MS5 (et MS1/MS2 via `--profile lb`)
- [x] Frontend conteneurisé, appels uniquement via la Gateway
- [x] Keycloak dans le compose + ordre + realm importé + rôles → Spring
- [x] JWT propagé dans les appels Feign, RestClient et AMQP (MS3 ↔ MS5)
- [x] `iss` vérifié sur MS3 et MS5
- [x] MS3 : 2 sync × 1 MS + 1 sync × 2 MS + 3 async
- [x] MS5 : 2 sync + 2 async (outbox + RabbitMQ listener)
- [x] Gateway dans Eureka, portail Swagger unifié, Postman via 18080
- [x] Random (MS2) + Header Hash (MS1) + Round Robin (MS3/MS5)
- [x] Circuit breaker MS6 + fallback vérifié (`docs/evidence/circuit-breaker.txt`)
- [ ] Publier les images sur Docker Hub (action manuelle, compte requis)
- [ ] Capturer les screenshots frais de la pile démarrée (Keycloak, Eureka, Swagger, Postman)

## 9. Fichiers livrés/corrigés dans cette passe

- `keycloak/arene-realm.json` : rôles `SERVICE_MS3`/`SERVICE_MS5`, compte de service.
- `Backend/soumission/.../config/SecurityConfig.java` : ACL + rôles service + `ms3.security.enabled`.
- `Backend/soumission/.../messaging/SubmissionCommandConsumer.java` : JWT AMQP → SecurityContext.
- `Backend/soumission/.../messaging/SubmissionEventProducer.java` : publication résiliente + `publishCloseSubmissions`.
- `Backend/soumission/.../controllers/SubmissionRestController.java` : endpoint `POST .../challenge/{id}/close`.
- `Backend/ms5-verification/.../adapter/web/SecurityConfig.java` : `iss` + ACL + rôles.
- `Backend/ms5-verification/.../adapter/integration/KeycloakTokenProvider.java` (nouveau) : token service-à-service.
- `Backend/ms5-verification/.../adapter/integration/FeignSecurityConfig.java` (nouveau) : JWT sur Feign MS5→MS3.
- `Backend/ms5-verification/.../adapter/integration/RestClientVerdictPublisher.java` : header `Authorization` sur le PUT verdict.
- `Backend/ms5-verification/.../adapter/messaging/Ms5RabbitConfig.java` + `SubmissionSubmittedListener.java` (nouveaux) : broker MS5.
- `Backend/ms5-verification/.../adapter/messaging/OutboxDispatcher.java` : publication RabbitMQ réelle + JWT.
- `Backend/api-gateway/.../application.properties` : CORS `localhost:14200`.
- `docker-compose.yml` : volumes frontend, `depends_on` Keycloak MS3/MS4/MS5, répliques MS1/MS2 (`lb`), env MS3/MS5 (JWT, messagerie), `KEYCLOAK_CLIENT_SECRET`.
- `scripts/push-to-dockerhub.sh` + `.env.example` (nouveaux/étendus).
