---
title: Communication Synchrone avec Eureka et OpenFeign — MS1 & MS2 (Arène)
date: 2026-12-07
tags:
  - arene
  - openfeign
  - eureka
  - resilience4j
  - microservices
  - ms1
  - ms2
aliases:
  - OpenFeign MS1 MS2 Candidatures
status: done
---

# Communication Synchrone avec Eureka et OpenFeign — MS1 & MS2

> [!abstract] Résultat
> **MS2 (`participants`)** implémente le module **Candidatures** et communique de façon synchrone
> via **OpenFeign** avec **MS1 (`ms1-challenges`)** en le résolvant dynamiquement par son nom
> dans **Eureka**, sans aucune URL ni port écrits en dur.
> Voir aussi [docs/atelier-3-openfeign-eureka.md](atelier-3-openfeign-eureka.md) pour la
> communication OpenFeign de **MS3 (`soumission`)** et **MS5 (`ms5-verification`)**.

## 1. Architecture & Composants

| Composant | Port(s) | Nom Eureka | Rôle dans la communication synchrone | Stockage |
| --- | --- | --- | --- | --- |
| Eureka Server | `:8761` / `:8762` | `EUREKA-SERVER` | Annuaire des services | – |
| **MS1 Challenges** | `:8081` / `:8091` | `MS1-CHALLENGES` | Fournisseur : détail d'un défi (`GET /api/challenges/{id}`), changement de statut (`PATCH /api/challenges/{id}/status`), identité d'instance (`GET /api/challenges/instance`) | H2 (`challengesdb`) |
| **MS2 Participants** | `:8082` / `:8092` | `PARTICIPANTS` | Consommateur (`Candidature` → appelle `MS1-CHALLENGES` via `ChallengeClient`) et fournisseur (`GET /api/users/{id}`) | MySQL (`participantsdb`) / profil `h2` |

```mermaid
flowchart LR
    Client["Client / Swagger / Postman"]
    MS2["MS2 Participants :8082"]
    MS1a["MS1 Challenges :8081"]
    MS1b["MS1 Challenges :8091"]
    Eureka["Eureka Server :8761"]

    Client -->|"POST /api/applications"| MS2
    MS2 -->|"Feign: http://ms1-challenges/api/challenges/{id}"| MS1a
    MS2 -->|"Feign (Round Robin)"| MS1b
    MS1a -.->|"register + heartbeat"| Eureka
    MS1b -.->|"register + heartbeat"| Eureka
    MS2 -.->|"register + fetch registry"| Eureka
```

## 2. Client OpenFeign & DTO (sans URL en dur)

Dans `Backend/ms2-participants` :
- **DTO** : [`ChallengeDto`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/client/ChallengeDto.java) (record Java miroir de `ChallengeResponse` exposé par MS1).
- **Client Feign** : [`ChallengeClient`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/client/ChallengeClient.java) annoté `@FeignClient(name = "ms1-challenges")` appelant `GET /api/challenges/{id}`.
- **Activation** : `@EnableFeignClients` sur [`ParticipantsApplication`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/ParticipantsApplication.java).

Journalisation des appels Feign dans [`Backend/ms2-participants/src/main/resources/application.properties`](../Backend/ms2-participants/src/main/resources/application.properties) :

```properties
spring.cloud.openfeign.client.config.default.logger-level=basic
logging.level.tn.esprit.arene.participants.client=DEBUG
```

## 3. Règles métier & API REST des Candidatures (MS2)

### Règles de validation appliquées à la création (`CandidatureService.creer`)
1. **Existence du candidat** (`deposant` et, si `type = EQUIPE`, `equipe` + appartenance du déposant) → sinon **404 Not Found** (`ResourceNotFoundException`).
2. **Existence du défi** dans `MS1-CHALLENGES` via `ChallengeClient.findById` → sinon **404 Not Found**.
3. **Ouverture du défi** (`status == PUBLISHED` ou `IN_PROGRESS` et `deadline` non dépassée) → sinon **409 Conflict** (`BusinessException`).
4. **Unicité** : un utilisateur (`SOLO`) ou une équipe (`EQUIPE`) ne peut postuler qu'une seule fois au même défi → sinon **409 Conflict** (`BusinessException`).
5. **Date de candidature** (`applicationDate` optionnelle, date du jour par défaut) : ne peut pas être dans le futur → sinon **400 Bad Request** (`BadRequestException`).

### Endpoints exposés par [`CandidatureController`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/controller/CandidatureController.java)
| Méthode | URL | Description |
| --- | --- | --- |
| `GET` | `/api/applications/challenges/{challengeId}` | Démonstration guidée : appel direct `ChallengeClient.findById` |
| `GET` | `/api/applications` | Liste des candidatures (filtres optionnels `challengeId`, `deposantId`, `equipeId`) |
| `GET` | `/api/applications/{id}` | Candidature enrichie avec le défi MS1 via OpenFeign (protégée par Resilience4j) |
| `POST` | `/api/applications` | Postuler à un défi (règles 1 à 5 → `201 Created`) |
| `PUT` | `/api/applications/{id}` | Modifier motivation, date ou statut |
| `DELETE` | `/api/applications/{id}` | Retirer / supprimer une candidature (`204 No Content`) |
| `GET` / `POST` | `/api/challenges/{challengeId}/applications` | Routes hiérarchiques conformes à `contracts/ms2-participants.openapi.yaml` |

### Ajouts côté MS1 (`Backend/ms1-challenges`)
- `PATCH /api/challenges/{id}/status?status=...` dans [`ChallengeRestController`](../Backend/ms1-challenges/src/main/java/tn/arene/ms1challenges/controllers/ChallengeRestController.java) pour clôturer (`CLOSED`) ou rouvrir (`PUBLISHED`) un défi.
- `GET /api/challenges/instance` retournant le nom et le port de l'instance active.
- [`ChallengeDataInitializer`](../Backend/ms1-challenges/src/main/java/tn/arene/ms1challenges/config/ChallengeDataInitializer.java) initialisant un défi `PUBLISHED` et un défi `CLOSED` au démarrage si la base H2 est vide.

## 4. Gestion des erreurs distantes & Bonus

- **Mapping HTTP dans [`GlobalExceptionHandler`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/exception/GlobalExceptionHandler.java)** :
  - `FeignException.NotFound` / `RemoteResourceNotFoundException` → **404 Not Found**
  - `DecodeException` / `RemoteBadGatewayException` → **502 Bad Gateway**
  - `RetryableException` / `RemoteServiceUnavailableException` / `FeignException` / `CallNotPermittedException` → **503 Service Unavailable**
- **Bonus — `FeignErrorDecoder` personnalisé** :
  - [`FeignErrorDecoder`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/client/FeignErrorDecoder.java) convertit les codes HTTP distants `404`, `502`/`504` et `503` en exceptions métier typées (`RemoteResourceNotFoundException`, `RemoteBadGatewayException`, `RemoteServiceUnavailableException`).
- **Bonus — Resilience4j CircuitBreaker + Fallback** :
  - [`ChallengeEnrichmentService`](../Backend/ms2-participants/src/main/java/tn/esprit/arene/participants/service/ChallengeEnrichmentService.java) protège la lecture enrichie (`GET /api/applications/{id}`) avec `@CircuitBreaker(name = "ms1ChallengesCb", fallbackMethod = "fallbackChallenge")`.
- **Bonus — Load Balancing Round Robin sur 2 instances de MS1 (`8081` & `8091`)** :
  - Vérifié en conditions réelles avec Eureka.

## 5. Résultats des tests automatisés et E2E

### Tests unitaires et d'intégration (Maven)
- **MS1 Challenges** : `8` tests passés, `0` échec (`ChallengeServiceTests`, `ChallengeCustomHealthIndicatorTest`, `Ms1ChallengesApplicationTests`).
- **MS2 Participants** : `9` tests passés, `0` échec (`FeignErrorDecoderTest`, `CandidatureControllerTest`).
- **MS3 Soumissions** : `47` tests passés, `0` échec (`SubmissionRestControllerTest`, `RemoteSubmissionValidatorTest`, `SubmissionServiceImplTest`, `VerdictServiceImplTest`, `SubmissionTest`, `SoumissionApplicationTests`).

### Preuves E2E enregistrées (Eureka + MS1 ×2 + MS2 + MS3)
- Registre Eureka (`/eureka/apps`) : [docs/evidence/openfeign-eureka-apps.xml](evidence/openfeign-eureka-apps.xml)
- Scénarios E2E (201, 409 doublon, 409 défi clos, 404 inexistant, 503 service arrêté, logs Feign `---> GET http://...`, Round Robin sur 8081/8091) : [docs/evidence/openfeign-e2e.txt](evidence/openfeign-e2e.txt)
