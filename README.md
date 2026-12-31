# Arène — Plateforme de hackathons & bounties

Module **Applications Web Distribuées · MT-41**.

## Sujet

**Arène** est une plateforme de hackathons et de challenges à bounties. Une entreprise publie un
défi (cahier des charges, tests d’acceptation, prime) ; des développeurs soumettent un dépôt GitHub ;
un moteur de vérification exécute les tests ; les experts notent et désignent les gagnants.

## Architecture

6 microservices + infrastructure partagée :

- **MS1 · Challenges** (M1) — publication de défis, cycles de vie, primes. ->  ## Chaima dahdouh
- **MS2 · Participants** (M2) — développeurs, équipes, candidatures. -> ## Naima Hadwej
- **MS3 · Soumissions** (M3) — dépôt GitHub, soumission, verdict. -> ## Amine ichaoui
- **MS4 · Évaluation** (M4) — jury, grilles, scores, classement, gagnants. -> ## Rim slama
- **MS5 · Similarité** (équipe) — anti-plagiat par embeddings/pgvector (le volet bac à sable/vérification reste à réintégrer).
- **MS6 · Réputation** (M5) — profils, badges, classements. -> ## Jihed ramedi

Infrastructure partagée : API Gateway, Keycloak, Eureka, Docker / Compose, Frontend React 19 + Bun. **MS8 · MCP Server** expose les outils Arène aux agents (route `/ms8/**`). MS7 (entreprise/modération) reste une spécification non implémentée.

## Stack

Java 21 + Spring Boot, Spring Cloud Gateway, Eureka, Keycloak (OIDC / JWT), OpenFeign, Spring AMQP / RabbitMQ,
H2 / MySQL / PostgreSQL + pgvector, Docker / Compose, React 19 + Bun (TypeScript).

## Équipe

| Membre | Responsabilité |
| --- | --- |
| Chaima Dahdouh | MS1 · Challenges |
| Naima Hadwej | MS2 · Participants |
| Amine Ichaoui | MS3 · Soumissions |
| Rim Slama | MS4 · Évaluation |
| Jihed Ramedi | MS6 · Réputation |
| Toute l'équipe | MS5 · Vérification, Eureka, Gateway, Keycloak, Docker, Frontend |

## Découverte de services (Eureka) — 2 pairs répliqués

| Composant | Port(s) | Nom dans Eureka |
| --- | --- | --- |
| API Gateway | 8080 (`$GATEWAY_PORT`) | API-GATEWAY |
| Eureka peer1 | 8761 (`localhost`) | EUREKA-SERVER |
| Eureka peer2 | 8762 (`127.0.0.1`) | EUREKA-SERVER |
| MS1 Challenges (x2) | 8081 / 8091 | MS1-CHALLENGES |
| MS2 Participants (x2) | 8082 / 8092 | PARTICIPANTS |
| MS3 Soumissions (x2) | 8083 / 8093 | MS3-SOUMISSIONS |
| MS4 Évaluation (x2) | 8084 / 8087 | MS4-EVALUATION |
| MS5 Vérification (x2) | 8085 / 8095 | MS5-VERIFICATION |
| MS6 Réputation (x2) | 8086 / 8096 | MS6-REPUTATION |

- Les deux serveurs forment une **paire répliquée** : peer1 (`localhost`) et peer2 (`127.0.0.1`)
  ont des hostnames différents, s'enregistrent l'un auprès de l'autre et échangent leur registre.
- Chaque MS s'enregistre directement auprès des deux zones :
  `eureka.client.service-url.defaultZone=http://localhost:8761/eureka/,http://localhost:8762/eureka/`
  → les deux dashboards affichent tous les MS et toutes leurs instances.
- Les MS les plus sollicités tournent en deux instances sur des ports différents.

### Lancement

```bash
scripts/compose.sh start test      # Linux / macOS (or dev/prod)
scripts/compose.ps1 start test      # Windows (PowerShell)
scripts/minikube.sh start test     # Linux / macOS Minikube
scripts/minikube.ps1 start test    # Windows Minikube
```

Ou dans IntelliJ : lancer `EurekaServerApplication` deux fois avec les profils `peer1` puis `peer2`,
puis chaque microservice (2e instance : *VM options* `-Dserver.port=8096`).

Dashboards : http://localhost:8761 et http://localhost:8762

API Gateway : http://localhost:8080 (`/ms1/**` … `/ms6/**`), portail Swagger unifié :
http://localhost:8080/swagger-ui.html. Voir [`docs/api-gateway.md`](docs/api-gateway.md).
Si le port 8080 est déjà pris, la Gateway peut être lancée sur un autre port avec
`GATEWAY_PORT=8088 scripts/compose.sh start test`.

Captures de l’atelier Gateway :

![Eureka avec les ports de la Gateway et des instances](docs/screenshots/api-gateway-eureka.png)
![Portail Swagger unifié des six microservices](docs/screenshots/api-gateway-swagger.png)
![Test Postman via la Gateway](docs/screenshots/api-gateway-postman.png)

Vérification : `curl -s http://localhost:8761/eureka/apps` et
`curl -s http://localhost:8762/eureka/apps` doivent lister les mêmes applications.

### Captures

![Dashboard Eureka](docs/screenshots/eureka-peer1.png)

Actuator (MS6) :

![health](docs/screenshots/actuator-health.png)
![info](docs/screenshots/actuator-info.png)
![metrics](docs/screenshots/actuator-metrics.png)

## Documentation

- `docs/Document-technique.md` — document technique (voir la note de statut d'implémentation en tête).
- `docs/api-gateway.md` — routage, load balancing, Swagger et Postman via la Gateway.
- `docs/openfeign-communication.md` — communication synchrone Eureka + OpenFeign (MS1 & MS2 Candidatures), règles métier, ErrorDecoder et Resilience4j.
- `Frontend/` — client React 19 + Bun + React Router 7 (design system Canva dans `Frontend/src/styles/arena.css`, `Frontend/src/app/ui.tsx`).
- `Frontend/docs/design-spec/CONTRACT.md` — contrat de design de l'interface actuelle.
- `docs/Presentation/` — présentation S4 (React + reveal.js).
- `docs/Diagrams/` — diagrammes PlantUML (SVG).
- `contracts/` — contrats OpenAPI par microservice (copie synchronisée dans `docs/contracts/`).
- `docs/audit/` — audit de conformité aux exigences (2026-12-30).

## Déploiement Docker Compose (local)

Toutes les images sont construites par `docker-compose.yml` et partagent le réseau `arene-network` ;
chaque conteneur est attaché à un volume Docker (données pour les bases, logs pour les services Java/Nginx).

```bash
cp .env.example .env          # optionnel : valeurs par défaut déjà dans le compose
docker compose up --build -d  # démarre dans l'ordre : DB/RabbitMQ -> Eureka x2 -> MS3/MS4/MS5 x2 -> Gateway -> Frontend
docker compose ps
```

| Service | URL locale | Volume |
| --- | --- | --- |
| Frontend Angular | http://localhost:14200 | `frontend_logs` |
| API Gateway (unique point d'entrée API) | http://localhost:18080 | `gateway_logs` |
| Eureka 1 / 2 | http://localhost:18761 / 18762 | `eureka1_logs` / `eureka2_logs` |
| MS3 Soumissions x2 | http://localhost:18083 / 18093 | `ms3_1_logs` / `ms3_2_logs` |
| MS5 Vérification x2 | http://localhost:18085 / 18095 | `ms5_1_logs` / `ms5_2_logs` |
| MS4 Évaluation x2 | http://localhost:18084 / 18087 | `ms4_1_logs` / `ms4_2_logs` |
| RabbitMQ Management | http://localhost:15672 | `rabbitmq_data` |
| Keycloak | http://localhost:8180 | `keycloak_data` + `keycloak_db_data` |

Bases de données : `ms3-db` (MySQL 8.4, `ms3_db_data`), `ms5-db` (PostgreSQL 16 + pgvector pour les
migrations Flyway, `ms5_db_data`), `ms4-db` (MySQL 8.4, `ms4_db_data`), `keycloak-db` (PostgreSQL 16).

### Tester le backend (JWT Keycloak)

Keycloak importe au démarrage `keycloak/arene-realm.json` (`start-dev --import-realm`) : realm `arene`,
client public `arene-frontend` et utilisateur de test `test` / `test` avec les rôles
`DEVELOPER`, `ADMIN`, `EXPERT`, `COMPANY`.

```bash
TOKEN=$(curl -s -X POST http://localhost:8180/realms/arene/protocol/openid-connect/token \
  -d client_id=arene-frontend -d username=test -d password=test -d grant_type=password \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')

# Via la Gateway (ou http://localhost:14200/api/... via le frontend)
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:18080/ms3/api/submissions?challengeId=11111111-1111-1111-1111-111111111111"
curl -X POST http://localhost:18080/ms3/api/submissions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"challengeId":"11111111-1111-1111-1111-111111111111","applicantId":"22222222-2222-2222-2222-222222222222","repoUrl":"https://github.com/example/test","branch":"main"}'
```

Swagger par MS via la Gateway : `http://localhost:18080/ms3/v3/api-docs`, `/ms4/v3/api-docs`, `/ms5/v3/api-docs`.

La Gateway est un **OAuth2 Resource Server** (`Backend/api-gateway/.../config/SecurityConfig.java`) :
elle vérifie la signature, l'émetteur (`KEYCLOAK_ISSUER_URI`, par défaut `http://localhost:8180/realms/arene`)
et l'expiration du JWT Keycloak avant de router vers `/ms1/**` … `/ms8/**`, `/ms-notif/**`
et transmet `Authorization: Bearer ...` aux microservices. Sans token, une requête vers un service
renvoie `401 Unauthorized` ; `/eureka/**`, `/actuator/health` et la documentation Swagger restent publics.
Pour les tests locaux sans Keycloak, désactiver la vérification avec `--gateway.security.enabled=false`
(ou `GATEWAY_SECURITY_ENABLED=false`).

Flux *Client Credentials* de l'atelier (Postman → Authorization → OAuth 2.0 → Client Credentials) :
client `gateway`, secret `arene-gateway-secret` (pré-importé dans `keycloak/arene-realm.json`, rôle
`DEVELOPER` pour le compte de service), URL du token
`http://localhost:8180/realms/arene/protocol/openid-connect/token`, Client Authentication :
*Send as Basic Auth header*, scope vide.

#### Atelier « Sécurisation d'un microservice avec Keycloak » (MS2 Participants)

`Backend/ms2-participants` est aussi un **OAuth2 Resource Server** (`.../config/SecurityConfig.java`) :
`@EnableMethodSecurity` + `@PreAuthorize` appliquent les rôles Keycloak sur les méthodes
(lecture : `ADMIN`, `USER`, `DEVELOPER`, `EXPERT`, `COMPANY`, `SERVICE_MS1/MS3/MS5` ;
écriture : `ADMIN`, `DEVELOPER`, `COMPANY`, `SERVICE_MS1`). Sans JWT, `/api/**` renvoie `401` ;
`/actuator/**` et Swagger restent publics. Pour les tests locaux sans Keycloak :
`--ms2.security.enabled=false` (ou `MS2_SECURITY_ENABLED=false`).

Client confidentiel `candidat-service` (secret `candidat-service-secret`), rôles de client `admin` et
`user`, utilisateurs `ahmed` / `ahmed1234` (`admin`) et `amine` / `amine1234` (`user`), tous pré-importés
dans `keycloak/arene-realm.json`. Flux Postman : Authorization → OAuth 2.0 → *Password Credentials*,
Access Token URL `http://localhost:8180/realms/arene/protocol/openid-connect/token`,
Client ID `candidat-service`, Client Secret `candidat-service-secret`, Username `ahmed` (ou `amine`),
Password `ahmed1234` (ou `amine1234`), Scope `openid`, Client Authentication *Send as Basic Auth header*.

```bash
# Sans token -> 401 ; avec le token ahmed (admin) -> 200 ; avec amine (user) -> 200 en GET, 403 en POST
curl -i "http://localhost:18082/api/participants/hello"
curl -H "Authorization: Bearer $CANDIDAT_TOKEN" "http://localhost:18082/api/participants/hello"
```

La Gateway transmet l'en-tête `Authorization` et MS1 propage le JWT dans ses appels OpenFeign
(avec repli `client_credentials` sur `arene-service` pour les appels sans contexte HTTP).

Le frontend appelle uniquement des chemins same-origin `/msN/...` (proxy Bun) vers `api-gateway:8080`, puis la Gateway
résout `lb://msN-...` via les deux pairs Eureka (2 instances par MS = round robin). MS3/MS4/MS5 communiquent
aussi en asynchrone via `rabbitmq` et en synchrone via OpenFeign + Eureka.

### Empreinte mémoire (idle)

Les images exécutent uniquement le JAR (build Maven multi-étapes, pas de JDK dans l'image finale)
et chaque conteneur est plafonné (`mem_limit`) avec une JVM réglée pour petits heaps :
`-Xms32/48m -Xmx96/112m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:CICompilerCount=2`.
Pas de `MaxMetaspaceSize` (le metaspace Spring JPA/Swagger dépasse 80 Mo au démarrage) :
c'est `mem_limit` qui borne heap + metaspace + mémoire native.
Sans ces réglages, la JVM réserve 25 % de la RAM de l'hôte par conteneur (d'où > 4 Go au repos).
Plafond total des 16 conteneurs : **4 352 Mio (4,25 Gio)** ; consommation réelle mesurée au repos :
**2 425 Mio (2,37 Gio)** (`docker stats --no-stream`).

| Groupe | Limite | Réglage |
| --- | --- | --- |
| MS3 / MS4 / MS5 (x2) | 352 Mo | JVM Boot 4 : `-Xms48m -Xmx112m` |
| Eureka (x2), Gateway | 240 Mo | JVM Boot 3 : `-Xms32m -Xmx96m` |
| Keycloak | 384 Mo | `JAVA_OPTS_APPEND` : `-Xms64m -Xmx128m` (G1 conservé) |
| RabbitMQ | 240 Mo | `+P 65536`, pool IO 16 |
| MySQL x2 | 256 Mo | `innodb_buffer_pool=16M`, `performance_schema=OFF` |
| PostgreSQL x2 | 160 Mo | `shared_buffers=16MB`, `max_connections=50` |
| Frontend Nginx | 64 Mo | `worker_processes 2`, statique |

Tester un sous-ensemble sans lancer toute la stack :

```bash
docker compose up --build -d ms3-db rabbitmq eureka1 eureka2 ms3-soumissions-1
docker compose up --build -d ms5-db ms5-verification-1
```

### Push des images sur Docker Hub

```bash
docker login
# Remplacer <user> par votre identifiant Docker Hub dans docker-compose.yml (clés `image:`), puis :
docker compose build
docker compose push
```

Sur KillerCoda (cloud), supprimer les lignes `build:` du compose et lancer `docker compose up -d` :
les images sont alors tirées depuis Docker Hub.

### Compose dédié au cloud

Le fichier [`docker-compose.cloud.yml`](docker-compose.cloud.yml) ne contient aucun bloc `build:`
et peut être utilisé directement après publication des images sur Docker Hub.

```bash
export DOCKERHUB_USER=<username>
docker compose -f docker-compose.cloud.yml pull
docker compose -f docker-compose.cloud.yml up -d
docker compose -f docker-compose.cloud.yml ps
```

Sur KillerCoda, récupérer le fichier puis lancer :

```bash
export DOCKERHUB_USER=<username>
docker compose -f docker-compose.cloud.yml up -d
docker compose -f docker-compose.cloud.yml ps
```

Ports cloud publics : Eureka `8761`, Gateway `18080`, Frontend `14200`, Keycloak `8180`,
RabbitMQ `15672`, MS1 `8081`, MS2 `8082`, MS3 `8083`, MS4 `8084`, MS5 `8085`, MS6 `8086`.

### Atelier « Dockerisation d'un MS » (MS2 Participants / « Candidat »)

`Backend/ms2-participants/Dockerfile` suit le même principe que le Dockerfile de l'atelier
(`FROM eclipse-temurin:17`, `EXPOSE 8082`, `ENTRYPOINT ["java", "-jar", "app.jar"]`), en
multi-stage : `docker build` compile le JAR avec Maven puis ne copie que le JAR dans l'image JRE.

**Partie I — Build & exécution locale :**

```bash
cd Backend/ms2-participants
mvn -B clean install -DskipTests               # target/ms2-participants-1.0.0.jar
docker build -t arene-ms2-participants:1.0 .
docker run -d -p 18082:8082 --name demoContainer \
  arene-ms2-participants:1.0 --spring.profiles.active=standalone
curl http://localhost:18082/api/participants/hello
curl http://localhost:18082/api/users
```

Le profil `standalone` (`application-standalone.properties`, embarqué dans l'image) replace MySQL
par H2 en mémoire et désactive Keycloak, Eureka et RabbitMQ : le conteneur démarre seul, comme le
projet `Candidat` de l'atelier. Dans la pile `docker compose`, MS2 garde MySQL/Keycloak/Eureka
et la sécurité activée.

**Partie II — Docker Hub & KillerCoda :**

```bash
docker login
docker tag arene-ms2-participants:1.0 <username>/arene-ms2-participants:1.0
docker push <username>/arene-ms2-participants:1.0
# Pour publier les 10 images : DOCKERHUB_USER=<username> scripts/push-to-dockerhub.sh 1.0

# Sur KillerCoda (Playgrounds → Ubuntu) :
docker pull <username>/arene-ms2-participants:1.0
docker run -d -p 8082:8082 --name candidat1 \
  <username>/arene-ms2-participants:1.0 --spring.profiles.active=standalone
curl http://localhost:8082/api/participants/hello
# Puis exposer le port 8082 via Traffic / Ports
```

## Rapport

Validation S4 : conception, contrats d’API, communication, sécurité, données.
