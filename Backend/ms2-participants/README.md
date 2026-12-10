# Arène — Plateforme de hackathons & bounties (MT-41)

Architecture Web Distribuée · ESPRIT · 2026-2027
Atelier : **Eureka Server (2 instances) + Observabilité avec Spring Boot Actuator**

## 👥 Équipe

| Membre | Microservice | Technologie | Port(s) |
|---|---|---|---|
| _Nom Prénom_ (M1) | MS1 · Challenges | Spring Boot + mysql | 8081 |
| _Naima …_ (M2) | **MS2 · Participants** | Spring Boot + mysql | **8082 / 8092** |
| _Nom Prénom_ (M3) | MS3 · Soumissions | Spring Boot + mysql | 8083 |
| _Nom Prénom_ (M4) | MS4 · Évaluation | Spring Boot + MySQL | 8084 |
| _Nom Prénom_ (M5) | MS6 · Réputation | Spring Boot + mysql | 8086 |
| Équipe | Eureka Server | Spring Cloud Netflix | **8761 / 8762** |

## 🏗️ Architecture

```
                 ┌──────────────────────┐  réplication  ┌──────────────────────┐
                 │ Eureka peer1 :8761   │ ◄───────────► │ Eureka peer2 :8762   │
                 │ (hostname localhost) │               │ (hostname 127.0.0.1) │
                 └──────────▲───────────┘               └──────────▲───────────┘
                            │ register + heartbeat (10 s)          │ (bascule si peer1 tombe)
   ┌───────────┬────────────┼──────────────┬─────────────┬─────────┴──────┐
 MS1 :8081  MS2 :8082   MS2 :8092      MS3 :8083     MS4 :8084     ...
                                                                     MS6 :8086
```

- Chaque client déclare **les deux** serveurs : `defaultZone=http://localhost:8761/eureka/,http://127.0.0.1:8762/eureka/`.
- Il s'enregistre sur le 1er ; le 1er **réplique** vers le 2e → les deux dashboards montrent tous les services.
- Les deux pairs ont des noms d'hôte différents (`localhost` / `127.0.0.1`), sinon Eureka pense que son pair est lui-même et ne réplique pas.
- Actuator : `/actuator/health` est transmis à Eureka (`eureka.client.healthcheck.enabled=true`) → un service malade passe **DOWN** dans le dashboard.

## 📦 MS2 · Participants — modèle de données (corrigé)

![Diagramme de classes MS2](docs/ms2-diagramme-classes.png)

- **Utilisateur** : une personne (développeur, rôle Keycloak `DEVELOPER`) avec identité, contact, GitHub, niveau, compétences.
- **Equipe** : un groupe d'utilisateurs, avec un **chef** (Utilisateur) et une taille maximale.
- **MembreEquipe** : classe d'association N..N Utilisateur ↔ Equipe (rôle CHEF/MEMBRE + date d'adhésion).
- **Candidature** : inscription à un défi, **SOLO** (un utilisateur) ou **EQUIPE** ; `challengeId` référence MS1 par identifiant (pas de FK inter-services).

### API MS2

| Méthode | Route | Rôle |
|---|---|---|
| POST / GET | `/api/users` | Créer / lister les utilisateurs |
| GET / PUT / DELETE | `/api/users/{id}` | Consulter / modifier / supprimer |
| GET | `/api/users/{id}/teams` | Équipes d'un utilisateur |
| POST / GET | `/api/candidatures` | **S1** S'inscrire à un défi / lister (`?challengeId=` `?deposantId=`) |
| GET / PUT / DELETE | `/api/candidatures/{id}` | Détail (avec le défi de MS1) / modifier / se désinscrire |
| GET | `/api/users/{id}/recommended-challenges` | **S2** Défis recommandés |
| GET | `/api/users/{id}/dashboard` | **S3** Tableau de bord du participant |
| GET | `/api/users/{id}/teammate-suggestions?challengeId=` | **S4** Coéquipiers suggérés |
| GET | `/api/users/{id}/notifications` | Notifications créées par les événements (A2, A3) |
| GET | `/api/participants/hello` | Indique quelle instance répond (port) |

Swagger : http://localhost:8082/swagger-ui.html

## 🔗 Communication inter-services (homework)

### Synchrone (OpenFeign + Eureka)

| # | Fonctionnalité | Services appelés | Logique métier |
|---|---|---|---|
| S1 | Créer une candidature | MS1 | Le défi doit exister, être `PUBLISHED` et sa date limite ne doit pas être dépassée ; pas de doublon ; une candidature d'équipe doit être déposée par un membre de l'équipe |
| S2 | Défis recommandés | MS1 | Défis publiés dont les tags correspondent aux compétences, hors défis déjà candidatés et hors dates dépassées, triés par nombre de compétences communes puis par échéance |
| S3 | Tableau de bord | MS1 + MS6 | Candidatures enrichies du titre/statut/échéance du défi, répartition par statut, prochaine échéance, réputation et badges. **Si MS6 ou MS1 est arrêté, la réponse reste 200** avec une liste `warnings` |
| S4 | Coéquipiers suggérés | MS1 + MS6 | Compétences du défi que je n'ai pas, puis pour chacune les 3 utilisateurs disponibles les mieux classés par MS6 (hors personnes déjà engagées sur ce défi) |

### Asynchrone (RabbitMQ, exchange `arene.events`, type topic)

| # | Fonctionnalité | Sens | Événement |
|---|---|---|---|
| A1 | Annoncer une inscription | MS2 → RabbitMQ | publie `application.registered` **après le commit** de la base |
| A2 | Alerter les participants compatibles | RabbitMQ → MS2 (+ appel MS1) | consomme `challenge.published`, notifie les utilisateurs disponibles dont les compétences correspondent (sans doublon) |
| A3 | Clôturer les candidatures | RabbitMQ → MS2 | consomme `winners.declared` : candidatures gagnantes → `GAGNANTE`, notifications `WINNER` / `NOT_SELECTED` (tous les membres d'une équipe sont notifiés) |

Formats : `application.registered` `{candidatureId, challengeId, applicantType (DEVELOPER|TEAM), applicantId, registeredAt}` ·
`challenge.published` `{challengeId, title, tags[]}` · `winners.declared` `{challengeId, winners:[{rank, submissionId, applicantId, score, prizeAmount}]}`.
Le `content_type` du message doit être `application/json`. Un message en échec est retenté 3 fois puis abandonné.

### Tests rapides (async, depuis http://localhost:15672)

1. **Démarrage** : *Exchanges* contient `arene.events` (topic) ; *Queues* contient `ms2.challenge.published` et `ms2.winners.declared` (1 consommateur chacune).
2. **A1** : créer une queue `test.application.registered`, la lier à `arene.events` avec la routing key `application.registered`, faire `POST /api/candidatures`, puis *Get messages*.
3. **A2** : *Publish message* sur `arene.events`, routing key `challenge.published`, payload `{"challengeId":"<id d'un défi PUBLISHED>"}`, puis `GET /api/users/{id}/notifications`.
4. **A3** : même chose avec la routing key `winners.declared` et `{"challengeId":"<id>","winners":[{"rank":1,"applicantId":"<id développeur ou équipe>"}]}`.

### Configuration RabbitMQ (identifiants)

Les identifiants ne sont pas dans le dépôt. Par défaut `guest/guest`. Pour utiliser les tiens :
copier `src/main/resources/application-local.properties.example` en `application-local.properties` (ignoré par Git) et y mettre ton utilisateur et ton mot de passe, ou définir les variables d'environnement `RABBITMQ_USER` et `RABBITMQ_PASSWORD`.

## ▶️ Lancement (ordre)

1. Eureka peer1 : `cd eureka-server && mvn spring-boot:run -Dspring-boot.run.profiles=peer1`
2. Eureka peer2 : `cd eureka-server && mvn spring-boot:run -Dspring-boot.run.profiles=peer2`
3. MS2 instance 1 : `cd ms2-participants && mvn spring-boot:run`
4. MS2 instance 2 : `cd ms2-participants && mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8092`
5. Les autres MS de l'équipe.

Dashboards : http://localhost:8761 et http://localhost:8762


