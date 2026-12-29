---
title: Livrable 2 — Keycloak & Sécurité JWT
date: 2026-12-29
tags:
  - livrable
  - keycloak
  - securite
  - jwt
  - partie2
aliases:
  - Partie 2 Keycloak
---

# Livrable 2 — Keycloak & Sécurité

> [!abstract] Périmètre
> Conteneur Keycloak dans le compose (avec ordre), realm importé, intégration MS3/MS5
> (pom + properties + config), rôles Keycloak → Spring, propagation JWT dans les appels
> asynchrones, vérification du claim `iss`, obtention de token et test des droits.

## 2.1 Conteneur Keycloak

`quay.io/keycloak/keycloak:26.8.3`, démarré après sa base dédiée `keycloak-db`
(Postgres 16) et **avant** MS3/MS4/MS5 (`depends_on`). Import automatique du realm au
premier démarrage via le volume `/opt/keycloak/data/import/arene-realm.json`.

## 2.2 Realm `arene` (`keycloak/arene-realm.json`)

| Rôle | Titulaires |
| --- | --- |
| `DEVELOPER` | `test/test`, `demo/demo1234`, `dev/dev1234` |
| `ADMIN` | `test`, `demo`, `admin/admin1234` |
| `EXPERT` | `test`, `demo`, `expert/expert1234` |
| `COMPANY` | `test`, `demo`, `company/company1234` |
| `SERVICE_MS3` / `SERVICE_MS5` | compte de service `service-account-arene-service` (client `arene-service`, secret `arene-service-secret`) |

Clients :
- `arene-frontend` — public, redirects `localhost:3000/*`, `localhost:14200/*`, grant password.
- `arene-service` — confidentiel, `serviceAccountsEnabled=true`, `use.jwt=true`,
  réservé aux appels service-à-service MS3 ↔ MS5.

## 2.3 Intégration Spring (MS3 + MS5)

| Élément | MS3 (`Backend/soumission`) | MS5 (`Backend/ms5-verification`) |
| --- | --- | --- |
| Dépendances | `spring-boot-starter-oauth2-resource-server`, `spring-security-oauth2-jose` | identiques |
| Issuer vérifié | `spring.security.oauth2.resourceserver.jwt.issuer-uri=${KEYCLOAK_ISSUER_URI}` | `ms5.issuer-uri` + `JwtValidators.createDefaultWithIssuer(...)` |
| JWK | `jwk-set-uri` → `http://keycloak:8080/realms/arene/protocol/openid-connect/certs` | identique |
| Rôles → Spring | `JwtAuthenticationConverter` : `realm_access.roles` → `ROLE_*` | idem (`adapter/web/SecurityConfig.java`) |
| ACL clés | `GET /api/submissions/**` (DEVELOPER/ADMIN/EXPERT/COMPANY/**SERVICE_MS5**) ; `PUT .../verdict` (ADMIN/EXPERT/**SERVICE_MS3**) ; `POST .../challenge/*/close` (ADMIN/COMPANY/EXPERT) | GET (5 rôles) ; POST vérifications (…/**SERVICE_MS3**) ; `POST /api/ai/**` (EXPERT/ADMIN) |
| Activation | `ms3.security.enabled` (défaut **true** en prod) | `ms5.security.enabled` (défaut false local, **true** profil prod) |

## 2.4 Propagation JWT dans les appels asynchrones

1. **MS3 → Rabbit** : `RabbitSecurityConfig.propagateJwtToRabbit` ajoute le header
   `Authorization` (JWT courant) à chaque message AMQP.
2. **MS3 consomme `CLOSE_SUBMISSIONS`** : `SubmissionCommandConsumer` décode le JWT du header,
   le convertit (`JwtAuthenticationConverter`) et restaure le `SecurityContext`
   (**mêmes rôles que les appels HTTP**), puis exécute le retrait des brouillons.
3. **MS5 → MS3** : `KeycloakTokenProvider` propage le JWT utilisateur s'il existe, sinon obtient
   un token de compte de service (`client_credentials` sur `arene-service`, mis en cache).
   Branché sur le Feign `SubmissionFeignClient` (`FeignSecurityConfig`) et sur
   `RestClientVerdictPublisher` (PUT verdict).
4. **MS5 outbox → Rabbit** : `OutboxDispatcher` publie sur `arene.exchange` avec le header
   `Authorization`.
5. **MS5 reçoit `SUBMISSION_SUBMITTED`** : `SubmissionSubmittedListener` restaure le contexte
   depuis le header AMQP avant de relancer la vérification (l'enrichissement Feign vers MS3
   repart donc avec un JWT valide).

> [!bug] Correctif bloquant livré
> En Docker, MS5 appelait MS3 **sans `Authorization`** → MS3 répondait 401 → MS5 répondait
> 503. Résolu : propagation Feign/RestClient/AMQP + rôles `SERVICE_MS3`/`SERVICE_MS5` +
> compte de service Keycloak.

## 2.5 Obtenir un token et tester les droits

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

## 2.6 Preuves

> [!note] Preuves (pile démarrée)
> - Page de connexion Keycloak : `http://localhost:8180` —
>   `docs/screenshots/keycloak-login.png`.
> - Token + rôles du realm + compte de service (preuve API) :
>   `docs/evidence/keycloak-token.txt` (rôles `SERVICE_MS3`/`SERVICE_MS5`).
> - 401 sans token / 200 avec token : voir le parcours `docs/evidence/e2e-soumission-verification.txt`.
