---
title: Spécification technique — MS7 · Espace Entreprise & Modération
aliases:
  - MS7 · Comptes & Modération
  - Spécification MS7
tags:
  - arene
  - architecture
  - microservices
  - ms7
  - specification
module: "Applications Web Distribuées · MT-41"
status: "Proposition S5 — ADR-010"
date: 2026-11-29
cssclasses:
  - technical-doc
---

# Spécification technique — MS7 · Espace Entreprise & Modération

> [!abstract] En bref
> MS7 est le 7ᵉ microservice applicatif d'[[Document-technique|Arène]]. Il donne une source de
> vérité au profil métier de l'**entreprise** (aujourd'hui `<<external>>` dans MS1) et porte le
> workflow de **modération Admin** (acteur décrit en §2.1 et §7.2 du document technique, mais sans
> service ni endpoint). Il n'ajoute ni authentification ni notification et ne modifie aucun des
> 39 endpoints gelés en S4.

Ce document complète [[Document-technique]] (§4, §5.7, §8, §11, §12) et matérialise l'**ADR-010**.
Le contrat OpenAPI correspondant est fourni en [annexe A](#annexe-a--contrat-openapi-303).

## 1. Genèse et justification

| Constat dans le document technique | Conséquence | Réponse MS7 |
|---|---|---|
| §5.1 : `Enterprise` est `<<external>>`, aucun service ne le crée ; `enterpriseId` est obligatoire dans `ChallengeCreate` (FR-01). | Le commanditaire est un UUID sans profil maîtrisé, sur le chemin **Must**. | `EnterpriseAccount`, créé une fois par `keycloakId`. |
| §2.1 : Admin a « modération, litiges, gestion des comptes » ; §7.2 : droit exclusif ; aucun FR ni endpoint. | Responsabilité d'acteur non implémentable. | `Litige` + opérations `ADMIN` dédiées. |
| §7.1 / ADR-003 : Keycloak est une infrastructure (JWT, rôles, aucun mot de passe stocké côté service). | Keycloak ne peut pas porter de données métier ni de workflow. | Séparation nette : Keycloak = identité, MS7 = profil et modération. |
| §2.3 : notifications par e-mail = **Could**. | Aucun service de notification ne se justifie. | Aucun endpoint de notification dans MS7. |

### Exigences ajoutées

| ID | Exigence | Acteur | Priorité | Service |
|---|---|---|---|---|
| FR-13 | Créer et gérer le profil métier de l'entreprise commanditaire. | Entreprise / Admin | **Must** | MS7 |
| FR-14 | Ouvrir, instruire et résoudre un litige de modération. | Entreprise / Développeur / Expert / Admin | **Should** | MS7 |

> [!note] Hors périmètre
> Authentification (Keycloak), paiement (Won't), profils Développeur (MS2) et Expert (MS4),
> notifications (Could), journal d'audit détaillé (Could), vérification et notation.

## 2. Positionnement architectural

```mermaid
flowchart LR
    KC["Keycloak<br/>sub + rôles"] -. "JWT" .-> GW["API Gateway :8080"]
    GW --> MS7["MS7 :8088<br/>comptes + litiges"]
    GW --> MS1["MS1 :8081<br/>défis"]
    MS7 --> DB7[("H2 · comptes")]
    MS7 -->|"GET /ms1/api/challenges/{id} (Feign)"| MS1
    MS7 -. "enterprise.registered · litige.resolved" .-> MQ["RabbitMQ"]
    MQ -. "challenge.published" .-> MS7
```

| Responsabilité | Keycloak | MS7 |
|---|:---:|:---:|
| Authentification OIDC / JWT | ✅ | ❌ |
| Rôles `ENTERPRISE`, `ADMIN` | ✅ | consommés depuis le jeton |
| Profil entreprise (`displayName`, `contactEmail`, `status` métier) | ❌ | ✅ |
| Litiges et décisions de modération | ❌ | ✅ |
| Stockage de mot de passe | ✅ (côté Keycloak) | ❌ jamais |

**Principes appliqués** : ADR-001 (base dédiée, zéro FK inter-services), ADR-002 (Gateway +
Eureka + OpenFeign), ADR-003 (Keycloak reste infrastructure), ADR-004 (effets de bord via RabbitMQ,
consommateurs idempotents), ADR-010 (nouveau).

> [!warning] Conflit de port
> Le port **8087 est déjà utilisé** par une seconde instance `ms4-evaluation-2` dans
> `start-all.sh`, `scripts/compose.ps1 start test` et `Backend/README.md` (E-01 de `docs/ms5-plan.md`).
> MS7 utilise donc le port **8088** ; le contrat MS4 reste inchangé.

## 3. Modèle de domaine

```mermaid
classDiagram
    class EnterpriseAccount {
        +UUID id
        +UUID keycloakId
        +String displayName
        +String contactEmail
        +EnterpriseStatus status
        +Instant createdAt
        +Instant verifiedAt
        +register(sub, displayName)$ EnterpriseAccount
        +updateProfile(displayName, contactEmail) void
        +verify() void
        +suspend() void
        +reactivate() void
    }
    class Litige {
        +UUID id
        +LitigeType type
        +UUID reportedBy
        +UUID reportedEntityId
        +UUID challengeId
        +String reason
        +LitigeStatus status
        +UUID assignedAdminKeycloakId
        +String decision
        +Instant openedAt
        +Instant resolvedAt
        +open() Litige
        +assign(adminSub) void
        +resolve(decision) void
        +reject(decision) void
    }
    class AdminAction {
        +UUID id
        +UUID actorKeycloakId
        +String action
        +UUID targetId
        +Instant occurredAt
    }
    class ChallengeRef {
        +UUID challengeId
        +String title
        +Instant publishedAt
    }
    class EnterpriseStatus {
        <<enumeration>>
        ACTIVE
        SUSPENDED
    }
    class LitigeStatus {
        <<enumeration>>
        OPEN
        INVESTIGATING
        RESOLVED
        REJECTED
    }
    class LitigeType {
        <<enumeration>>
        COMPTE
        DEFI
        SOUMISSION
        EVALUATION
    }
    EnterpriseAccount "1" --> "0..*" Litige : signale
    ChallengeRef "1" --> "0..*" Litige : contexte
```

| Classe | Attributs clés | Comportements |
|---|---|---|
| `EnterpriseAccount` | `id`, `keycloakId`, `displayName`, `contactEmail`, `status`, `createdAt`, `verifiedAt` | `register`, `updateProfile`, `verify`, `suspend`, `reactivate` |
| `Litige` | `id`, `type`, `reportedBy`, `reportedEntityId`, `challengeId?`, `reason`, `status`, `assignedAdminKeycloakId`, `decision`, `openedAt`, `resolvedAt` | `open`, `assign`, `resolve`, `reject` |
| `AdminAction` (journal local) | `id`, `actorKeycloakId`, `action`, `targetId`, `occurredAt` | — |
| `ChallengeRef` (read model) | `challengeId`, `title`, `publishedAt` | — |
| `EnterpriseStatus` / `LitigeStatus` / `LitigeType` (enums) | `ACTIVE`, `SUSPENDED` / `OPEN`, `INVESTIGATING`, `RESOLVED`, `REJECTED` / `COMPTE`, `DEFI`, `SOUMISSION`, `EVALUATION` | — |

**Règles métier** :

1. `register()` est idempotent sur `keycloakId` (409 si un profil existe déjà) — même convention que
   MS2 sur `Developer`.
2. `displayName` ≤ 140 caractères ; `contactEmail` au format e-mail valide.
3. `status` suit `ACTIVE → SUSPENDED → ACTIVE` ; `suspend()` et `reactivate()` sont réservés à
   `ADMIN` ; suspendre un compte déjà `SUSPENDED` renvoie 409.
4. `Litige` suit `OPEN → INVESTIGATING → RESOLVED | REJECTED` ; `resolve()` et `reject()` sont
   réservés à `ADMIN` ; un litige clos ne peut plus être modifié (409).
5. `reportedEntityId` et `challengeId` sont des **UUID** : aucune clé étrangère inter-services
   (ADR-001). `challengeId` est obligatoire si `type = DEFI`, sinon nullable.
6. `ChallengeRef` est une projection de `challenge.published`, jamais une source de vérité.
7. `AdminAction` est un journal local léger ; il ne remplace pas le « journal d'audit détaillé »
   classé *Could* en §2.3 du document technique.

## 4. API — 7 endpoints

Base path `/api`, préfixe Gateway `/ms7/api/**`, port direct 8088.

| Méthode | Route | Rôle requis | Effet | Codes |
|---|---|---|---|---|
| `POST` | `/api/enterprises` | `ENTERPRISE`, `ADMIN` | Crée le profil depuis le `sub` du JWT (409 si doublon). | 201, 400, 401, 409 |
| `GET` | `/api/enterprises/{id}` | `ENTERPRISE`, `ADMIN`, interne | Lit le profil entreprise. | 200, 404 |
| `PUT` | `/api/enterprises/{id}` | propriétaire ou `ADMIN` | Met à jour `displayName` / `contactEmail`. | 200, 403, 404 |
| `POST` | `/api/enterprises/{id}/suspend` | `ADMIN` | Suspend le compte (409 si déjà suspendu). | 200, 403, 404, 409 |
| `POST` | `/api/litiges` | tout rôle authentifié | Ouvre un litige ; `status = OPEN`. | 201, 400, 401 |
| `GET` | `/api/litiges` | `ADMIN` | Liste paginée, filtrable par `status` et `type`. | 200 |
| `POST` | `/api/litiges/{id}/resolve` | `ADMIN` | Clôt le litige avec une décision (`RESOLVED` / `REJECTED`). | 200, 403, 404, 409 |

Conventions transverses identiques aux contrats S4 : `Authorization: Bearer <JWT>`
(`bearerAuth`), enveloppe `ErrorResponse` (`timestamp`, `status`, `error`, `message`, `path`),
pagination `Page<T>` (`content`, `totalElements`, `totalPages`, `number`, `size`), JSON.

> [!success] Gel des contrats
> Les 39 endpoints S4 restent **inchangés**. Les 7 opérations MS7 portent le total à **46** et
> font l'objet d'une révision formelle en S5 (ADR-010), avec revue obligatoire avant coding.

## 5. Événements RabbitMQ

| Événement | Producteur | Consommateurs | Effet | Idempotence |
|---|---|---|---|---|
| `challenge.published` | MS1 | MS2, MS5, **MS7** | Construit le `ChallengeRef` utilisé comme contexte des litiges. | `challengeId` |
| `enterprise.registered` | **MS7** | MS1 | Valide l'existence du commanditaire avant publication d'un défi (FR-01). | `keycloakId` |
| `account.status-changed` | **MS7** | MS1, MS2, MS4 | Blocage des nouvelles publications / affectations pour un compte suspendu. | `(keycloakId, status)` |
| `litige.resolved` | **MS7** | MS1, MS3, MS4 | Applique la décision de modération (annulation de défi, retrait de soumission, etc.). | `litigeId` |

> [!important] Pas de notification
> Aucun événement `notification.*` n'est introduit : les notifications par e-mail restent *Could*
> et relèveraient d'un adaptateur SMTP dans un service existant, pas de MS7.

Publication via **outbox transactionnelle** (table locale + dispatcheur), cohérente avec ADR-004.
Les consommateurs tolèrent doublons et arrivées hors ordre ; la réconciliation se fait via les API
de lecture.

## 6. Sécurité

| Action | Entreprise | Développeur | Expert | Admin |
|---|:---:|:---:|:---:|:---:|
| Créer / modifier son compte entreprise | ✅ | ❌ | ❌ | ✅ |
| Lire un profil entreprise | ✅ | ✅ | ✅ | ✅ |
| Suspendre / réactiver un compte | ❌ | ❌ | ❌ | ✅ |
| Ouvrir un litige | ✅ | ✅ | ✅ | ✅ |
| Instruire / résoudre un litige | ❌ | ❌ | ❌ | ✅ |

- Le `keycloakId` est toujours dérivé du `sub` du JWT ; un `keycloakId` fourni dans le corps est
  ignoré (ou rejeté par 400 en cas de désaccord) : aucun client ne peut usurper un profil.
- Le JWT est revalidé dans MS7 comme dans les six autres services (principe §3.1 du document
  technique) ; les rôles sont lus depuis le jeton, jamais depuis la base MS7.
- Aucun mot de passe n'est stocké (ADR-003) ; `suspend`, `resolve` et `GET /api/litiges` répondent
  403 pour un jeton sans rôle `ADMIN`.

## 7. Données et cohérence

| Table (H2 · comptes) | Clé d'idempotence | Contenu |
|---|---|---|
| `enterprise_account` | `keycloak_id` (unique) | Profil métier, statut, dates. |
| `litige` | `id` | Type, références UUID, statut, décision, dates. |
| `admin_action` | `id` | Traçabilité locale des actions ADMIN. |
| `challenge_ref` | `challenge_id` | Projection de `challenge.published`. |
| `outbox_event` | `event_id` | Événements à publier (ADR-004). |

- **Aucune FK inter-services** (ADR-001) : MS1 conserve son `enterpriseId` UUID existant ; MS7
  conserve `challengeId`, `reportedEntityId` et `targetId` sous forme d'UUID.
- **Données répliquées minimales** : `displayName` de l'entreprise peut être mis en cache dans MS1
  pour l'affichage ; la source de vérité reste MS7. Aucun champ du contrat `Challenge` gelé n'est
  modifié.
- Le frontend affiche le profil via `GET /ms7/api/enterprises/{id}` ; MS1 utilise un appel Feign
  interne pour la validation avant publication.

## 8. Configuration et livraison

| Élément | Valeur |
|---|---|
| Port direct | 8088 (8087 occupé par `ms4-evaluation-2`) |
| Gateway | route `/ms7/api/**` vers `ms7-comptes-moderation` |
| Eureka | service-id `ms7-comptes-moderation` |
| Base | H2 dédiée · `jdbc:h2:file:./data/ms7-comptes` (profil dev) |
| Authentification | `KEYCLOAK_ISSUER_URI=http://keycloak:8080/realms/arene` |
| Messagerie | `SPRING_RABBITMQ_HOST=rabbitmq`, échange topic `arene.events` |

```yaml
  ms7-comptes-moderation:
    build: ./Backend/ms7-comptes-moderation
    container_name: ms7-comptes-moderation
    environment:
      - SERVER_PORT=8088
      - KEYCLOAK_ISSUER_URI=http://keycloak:8080/realms/arene
      - SPRING_RABBITMQ_HOST=rabbitmq
    depends_on: [eureka, rabbitmq, keycloak]
```

Le service est ajouté au `docker-compose.yml` et au `Backend/README.md` (table des ports) ; les
scripts `start-all.sh` / `.ps1` reçoivent une entrée `ms7-comptes-moderation` sur 8088.

## 9. Planning et responsabilité

| Sprint | Tâche MS7 |
|---|---|
| S5 | Squelette Spring Boot, H2, Eureka, route Gateway, mapping Keycloak, contrat revu. |
| S6 | `EnterpriseAccount` + `POST/GET/PUT /api/enterprises` + `enterprise.registered` (FR-13). |
| S7 | inchangé (MS3 + MS5). |
| S8 | inchangé (MS4). |
| S9 | `Litige`, droits ADMIN, `account.status-changed`, `litige.resolved` (FR-14) + écran Admin. |
| S10 | Durcissement, tests de contrat, démonstration. |

**Référent** : M1 (déjà responsable de MS1 et du parcours entreprise). L'Équipe reste concentrée sur
MS5, l'infrastructure et le frontend ; il n'y a pas de 7ᵉ référent disponible en §11.1.

## 10. Critères d'acceptation

- [ ] Les 7 endpoints répondent au contrat de l'annexe A ; les 39 endpoints S4 sont inchangés.
- [ ] `POST /api/enterprises` est idempotent (409 au second appel avec le même jeton).
- [ ] Un appel `POST /api/enterprises/{id}/suspend` sans rôle `ADMIN` renvoie 403 ; un appel ADMIN
      sur un profil déjà suspendu renvoie 409.
- [ ] Le cycle `OPEN → INVESTIGATING → RESOLVED` est respecté et un litige clos renvoie 409.
- [ ] Les 4 événements sont publiés via outbox et consommés de façon idempotente.
- [ ] Aucune clé étrangère inter-services ; références par UUID uniquement.
- [ ] JWT revalidé dans MS7 ; aucun mot de passe stocké.
- [ ] `ms7-comptes-moderation` démarre dans Docker Compose et passe son healthcheck sur 8088.

## Annexe A — contrat OpenAPI 3.0.3

```yaml
openapi: 3.0.3
info:
  title: Arène · MS7 Espace Entreprise & Modération
  version: 1.0.0
  description: Profils entreprise et modération Admin (ADR-010, 7 opérations).
servers:
  - url: http://localhost:8080/ms7
  - url: http://localhost:8088
paths:
  /api/enterprises:
    post:
      tags: [Entreprises]
      summary: Créer le profil entreprise du commanditaire authentifié
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/EnterpriseCreate' }
      responses:
        '201':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/EnterpriseAccount' }
        '400': { description: Données invalides }
        '401': { description: Jeton absent ou invalide }
        '409': { description: Profil déjà existant pour ce keycloakId }
  /api/enterprises/{id}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
    get:
      tags: [Entreprises]
      summary: Lire un profil entreprise
      security: [{ bearerAuth: [] }]
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/EnterpriseAccount' }
        '404': { description: Introuvable }
    put:
      tags: [Entreprises]
      summary: Mettre à jour le profil (propriétaire ou ADMIN)
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/EnterpriseUpdate' }
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/EnterpriseAccount' }
        '403': { description: Rôle insuffisant }
        '404': { description: Introuvable }
  /api/enterprises/{id}/suspend:
    post:
      tags: [Moderation]
      summary: Suspendre un compte entreprise (ADMIN)
      security: [{ bearerAuth: [] }]
      parameters:
        - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/EnterpriseAccount' }
        '403': { description: Rôle ADMIN requis }
        '404': { description: Introuvable }
        '409': { description: Compte déjà suspendu }
  /api/litiges:
    post:
      tags: [Moderation]
      summary: Ouvrir un litige
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/LitigeCreate' }
      responses:
        '201':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Litige' }
        '400': { description: Données invalides }
    get:
      tags: [Moderation]
      summary: Liste paginée des litiges (ADMIN)
      security: [{ bearerAuth: [] }]
      parameters:
        - { name: status, in: query, schema: { $ref: '#/components/schemas/LitigeStatus' } }
        - { name: type, in: query, schema: { $ref: '#/components/schemas/LitigeType' } }
        - { name: page, in: query, schema: { type: integer, default: 0 } }
        - { name: size, in: query, schema: { type: integer, default: 20 } }
      responses:
        '200':
          content:
            application/json:
              schema:
                type: object
                properties:
                  content: { type: array, items: { $ref: '#/components/schemas/Litige' } }
                  totalElements: { type: integer }
                  totalPages: { type: integer }
                  number: { type: integer }
                  size: { type: integer }
        '403': { description: Rôle ADMIN requis }
  /api/litiges/{id}/resolve:
    post:
      tags: [Moderation]
      summary: Clôturer un litige avec une décision (ADMIN)
      security: [{ bearerAuth: [] }]
      parameters:
        - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/LitigeResolution' }
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Litige' }
        '403': { description: Rôle ADMIN requis }
        '404': { description: Introuvable }
        '409': { description: Litige déjà clos }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
  schemas:
    EnterpriseStatus:
      type: string
      enum: [ACTIVE, SUSPENDED]
    LitigeStatus:
      type: string
      enum: [OPEN, INVESTIGATING, RESOLVED, REJECTED]
    LitigeType:
      type: string
      enum: [COMPTE, DEFI, SOUMISSION, EVALUATION]
    EnterpriseCreate:
      type: object
      required: [displayName, contactEmail]
      properties:
        displayName: { type: string, maxLength: 140 }
        contactEmail: { type: string, format: email }
    EnterpriseUpdate:
      type: object
      properties:
        displayName: { type: string, maxLength: 140 }
        contactEmail: { type: string, format: email }
    EnterpriseAccount:
      type: object
      properties:
        id: { type: string, format: uuid }
        keycloakId: { type: string, format: uuid, description: "Issu du sub du JWT" }
        displayName: { type: string, maxLength: 140 }
        contactEmail: { type: string, format: email }
        status: { $ref: '#/components/schemas/EnterpriseStatus' }
        createdAt: { type: string, format: date-time }
        verifiedAt: { type: string, format: date-time, nullable: true }
    LitigeCreate:
      type: object
      required: [type, reason]
      properties:
        type: { $ref: '#/components/schemas/LitigeType' }
        reportedEntityId: { type: string, format: uuid, description: "UUID de l'entité visée" }
        challengeId: { type: string, format: uuid, nullable: true }
        reason: { type: string, minLength: 10 }
    LitigeResolution:
      type: object
      required: [outcome, decision]
      properties:
        outcome: { type: string, enum: [RESOLVED, REJECTED] }
        decision: { type: string, minLength: 10 }
    Litige:
      type: object
      properties:
        id: { type: string, format: uuid }
        type: { $ref: '#/components/schemas/LitigeType' }
        reportedBy: { type: string, format: uuid }
        reportedEntityId: { type: string, format: uuid }
        challengeId: { type: string, format: uuid, nullable: true }
        reason: { type: string }
        status: { $ref: '#/components/schemas/LitigeStatus' }
        assignedAdminKeycloakId: { type: string, format: uuid, nullable: true }
        decision: { type: string, nullable: true }
        openedAt: { type: string, format: date-time }
        resolvedAt: { type: string, format: date-time, nullable: true }
    ErrorResponse:
      type: object
      properties:
        timestamp: { type: string, format: date-time }
        status: { type: integer }
        error: { type: string }
        message: { type: string }
        path: { type: string }
```

## Liens

- [[Document-technique]] — architecture globale, ADR-001 à ADR-006 et ADR-010.
- [Contrats OpenAPI S4](../contracts/) — 39 endpoints inchangés.
- [`docs/ms5-plan.md`](ms5-plan.md) — référentiel des écarts d'implémentation (E-01, E-08).
