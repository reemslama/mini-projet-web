---
title: Atelier 3 — Communication synchrone avec Eureka et OpenFeign
date: 2026-12-06
tags:
  - arene
  - atelier-3
  - openfeign
  - eureka
  - soumission
  - verification
aliases:
  - OpenFeign MS3 MS5
  - Communication synchrone
status: done
---

# Atelier 3 — Communication synchrone (MS3 et MS5)

> [!abstract] Objectif
> Reproduire le pattern **Eureka + OpenFeign** de l'atelier : les microservices sont appelés **par leur nom Eureka**, sans URL ni port écrits en dur, le JSON distant est converti en DTO, et les erreurs distantes sont traduites en `404`, `409`, `502` et `503`.

## 1. Architecture mise en place

```mermaid
graph LR
    MS3[ms3-soumissions<br/>:8083] -->|OpenFeign<br/>ms1-challenges| MS1[ms1-challenges<br/>:8081]
    MS3 -->|OpenFeign<br/>participants| MS2[participants<br/>:8082]
    MS5[ms5-verification<br/>:8085] -->|OpenFeign<br/>ms3-soumissions| MS3
    MS1 -.-> E[Eureka<br/>:8761 / :8762]
    MS2 -.-> E
    MS3 -.-> E
    MS5 -.-> E
```

| Consommateur | Fournisseur (nom Eureka) | Appel | Usage |
|---|---|---|---|
| MS3 `soumission` | `ms1-challenges` | `GET /api/challenges/{id}` | Vérifier que le défi existe et accepte les soumissions |
| MS3 `soumission` | `participants` | `GET /api/users/{id}` | Vérifier que le candidat existe |
| MS5 `verification` | `ms3-soumissions` | `GET /api/submissions/{id}` | Enrichir une vérification depuis la soumission |

## 2. MS3 — consommateur de MS1 et MS2

### Fichiers ajoutés

- `Backend/soumission/src/main/java/tn/arene/soumission/clients/ChallengeClient.java`
- `Backend/soumission/src/main/java/tn/arene/soumission/clients/ParticipantClient.java`
- `Backend/soumission/src/main/java/tn/arene/soumission/dto/remote/ChallengeDto.java`
- `Backend/soumission/src/main/java/tn/arene/soumission/dto/remote/ParticipantDto.java`
- `Backend/soumission/src/main/java/tn/arene/soumission/services/RemoteSubmissionValidator.java`

### Clients OpenFeign

```java
@FeignClient(name = "ms1-challenges", url = "${ms1.feign.url:}", path = "/api/challenges")
public interface ChallengeClient {

	@GetMapping("/{id}")
	ChallengeDto findById(@PathVariable("id") UUID id);
}
```

```java
@FeignClient(name = "participants", url = "${ms2.feign.url:}", path = "/api/users")
public interface ParticipantClient {

	@GetMapping("/{id}")
	ParticipantDto findById(@PathVariable("id") UUID id);
}
```

> [!info] Résolution Eureka
> `url` est vide par défaut : Feign demande l'instance à Spring Cloud LoadBalancer, qui lit le cache local d'Eureka. La console affiche `---> GET http://ms1-challenges/api/challenges/...`.
> `ms1.feign.url` / `ms2.feign.url` servent uniquement à viser la Gateway ou un mock.

### Règles de validation à la création

`SubmissionServiceImpl.create(...)` appelle le validateur avant toute persistance :

| Situation | Résultat MS3 |
|---|---|
| Défi absent dans MS1 | `404 Not Found` |
| Candidat absent dans MS2 | `404 Not Found` |
| Défi dans un statut non ouvert (`DRAFT`, `CLOSED`, `JUDGING`, `CANCELLED`) | `409 Conflict` |
| Date limite du défi dépassée | `409 Conflict` |
| MS1/MS2 arrêté ou absent d'Eureka | `503 Service Unavailable` |
| JSON distant illisible ou incomplet | `502 Bad Gateway` |

> [!warning] Désactivée par défaut
> `ms3.validation.remote.enabled=false` pour que les tests isolés et les parcours e2e puissent créer des brouillons avec des UUID arbitraires.
> Pour la démonstration :
> ```bash
> cd Backend/soumission
> mvn spring-boot:run -Dspring-boot.run.arguments=--ms3.validation.remote.enabled=true
> ```

## 3. MS5 — consommateur de MS3

### Fichiers ajoutés

- `Backend/ms5-verification/src/main/java/tn/arene/ms5/adapter/integration/SubmissionFeignClient.java`
- `Backend/ms5-verification/src/main/java/tn/arene/ms5/adapter/integration/FeignSubmissionGateway.java`
- `Backend/ms5-verification/src/main/java/tn/arene/ms5/adapter/integration/dto/SubmissionDto.java`

`RestClientSubmissionGateway` est remplacé par `FeignSubmissionGateway`, activé par :

```properties
ms5.enrichment.mode=feign
ms3.feign.url=
```

- `ms3.feign.url` vide → résolution Eureka par `ms3-soumissions`.
- Renseigner `http://localhost:8088/ms3` pour passer par la Gateway.
- `ms5.enrichment.mode=stub` (défaut) conserve le fonctionnement local sans MS3.

> [!note] Restitution du verdict
> `RestClientVerdictPublisher` reste inchangé : il porte la logique d'idempotence, de retry et de détection de verdict manuel. Seule la lecture de la soumission passe par OpenFeign.

## 4. Traduction des erreurs distantes

| Exception Feign | Exception métier | Réponse |
|---|---|---|
| `FeignException.NotFound` | `ResourceNotFoundException` | `404 Not Found` |
| `FeignException.Conflict` | `ConflictException` | `409 Conflict` |
| `feign.codec.DecodeException` | `BadGatewayException` | `502 Bad Gateway` |
| `RetryableException` / `FeignException` | `RemoteServiceUnavailableException` | `503 Service Unavailable` |

Les deux `GlobalExceptionHandler` renvoient l'enveloppe `ErrorResponse` habituelle (`timestamp`, `status`, `error`, `message`, `path`).

## 5. Démonstration locale

### 5.1 Démarrer avec les intégrations actives

```bash
SPRING_APPLICATION_JSON='{
  "ms3":{"validation":{"remote":{"enabled":true}}},
  "ms5":{"enrichment":{"mode":"feign"}}
}' scripts/compose.sh start test
```

### 5.2 Créer un défi publié dans MS1

```bash
CHALLENGE_ID=$(curl -fsS -X POST http://localhost:8081/api/challenges \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Défi OpenFeign",
    "description": "Validation synchrone MS3",
    "enterpriseId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    "deadline": "2030-12-31T23:59:59",
    "tags": ["spring", "feign"]
  }' | jq -r .id)

curl -fsS -X POST "http://localhost:8081/api/challenges/$CHALLENGE_ID/publish" >/dev/null
echo "CHALLENGE_ID=$CHALLENGE_ID"
```

### 5.3 Créer un candidat dans MS2

```bash
APPLICANT_ID=$(curl -fsS -X POST http://localhost:8082/api/users \
  -H 'Content-Type: application/json' \
  -d '{
    "prenom": "Badia",
    "nom": "Abouhdid",
    "email": "badia.feign@example.com",
    "pseudo": "badia-feign",
    "githubUsername": "badia",
    "pays": "Tunisie",
    "ville": "Tunis"
  }' | jq -r .id)

echo "APPLICANT_ID=$APPLICANT_ID"
```

### 5.4 Créer la soumission dans MS3

```bash
SUBMISSION_ID=$(curl -fsS -X POST http://localhost:8083/api/submissions \
  -H 'Content-Type: application/json' \
  -d "{
    \"challengeId\": \"$CHALLENGE_ID\",
    \"applicantId\": \"$APPLICANT_ID\",
    \"repoUrl\": \"https://github.com/example/arena-solution.git\",
    \"branch\": \"main\"
  }" | jq -r .id)

echo "SUBMISSION_ID=$SUBMISSION_ID"
```

> [!success] Preuve de l'appel Feign
> `tail -f scripts/logs/ms3-soumission.log` affiche les deux appels :
> `---> GET http://ms1-challenges/api/challenges/...` puis
> `---> GET http://participants/api/users/...`.

### 5.5 Lancer une vérification dans MS5

```bash
curl -i -X POST http://localhost:8085/api/verifications \
  -H 'Content-Type: application/json' \
  -d "{\"submissionId\":\"$SUBMISSION_ID\"}"
```

`scripts/logs/ms5-verification.log` affiche `---> GET http://ms3-soumissions/api/submissions/...`.

### 5.6 Vérifier les cas d'erreur

```bash
# 404 : défi inconnu
curl -i -X POST http://localhost:8083/api/submissions \
  -H 'Content-Type: application/json' \
  -d '{"challengeId":"00000000-0000-0000-0000-000000000000",
       "applicantId":"22222222-2222-2222-2222-222222222222",
       "repoUrl":"https://github.com/example/solution.git"}'

# 503 : arrêter MS2, attendre son retrait d'Eureka, puis rejouer la requête
kill "$(cat scripts/run/ms2-participants.pid 2>/dev/null || true)"
```

> [!tip] Délai Eureka
> Après l'arrêt d'un fournisseur, attendre l'expiration du bail (`lease-expiration-duration-in-seconds`) avant de conclure au `503`.

## 6. Configuration ajoutée

| Propriété | Service | Défaut | Effet |
|---|---|---|---|
| `ms3.validation.remote.enabled` | MS3 | `false` | Active la validation Feign à la création |
| `ms1.feign.url` | MS3 | vide | Force l'URL MS1 (sinon Eureka) |
| `ms2.feign.url` | MS3 | vide | Force l'URL MS2 (sinon Eureka) |
| `ms5.enrichment.mode` | MS5 | `stub` | `feign` active `FeignSubmissionGateway` |
| `ms3.feign.url` | MS5 | vide | Force l'URL MS3 (sinon Eureka) |
| `spring.cloud.openfeign.client.config.default.logger-level` | MS3/MS5 | `basic` | Journalise chaque appel Feign |

## 7. Vérification

```bash
cd Backend/soumission && mvn -q test
cd Backend/ms5-verification && mvn -q test
```

Les tests couvrent la conversion 404/409/502/503, l'absence d'écriture si la validation échoue, et le mapping `SubmissionDto` → `Snapshot`.

## 8. Voir aussi

- [[postman-tests-soumission-verification]]
- [[postman-tests-api-gateway-verification]]
- [[api-gateway]]
