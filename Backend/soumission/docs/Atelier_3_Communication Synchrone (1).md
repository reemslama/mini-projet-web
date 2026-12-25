Se former autrement ~~esprit~~ HONORIS UNITED UNIVERSITIES 

Année Universitaire : 2026-2027 

# **AWD** 

## **Communication Synchrone avec Eureka et OpenFeign** 

### **Objectifs** 

- Comprendre les interactions synchrone entre les composants d’une architecture microservices : Eureka Server, microservices fournisseurs (candidat, job) et microservice consommateur (candidature). 

- Déclarer un client OpenFeign et appeler un microservice par son nom Eureka, sans URL ni port écrits en dur. 

- Convertir la réponse JSON d’un autre microservice en DTO Java. 

- Implémenter le microservice candidature et ses règles métier en s’appuyant sur candidat et job. 

- Gérer les erreurs d’une communication distante (404, 409, 502, 503). 

### **IContexte** 

Au Workshop 2, les microservices **candidat** et **job** ont été enregistrés dans le serveur **Eureka** . Ce workshop introduit le microservice **candidature** : il permet à un candidat de postuler à une offre d’emploi. 

Une candidature relie un candidat et un job. Ces deux objets n’appartiennent pas à candidature : ils sont stockés par leurs propres microservices, dans leurs propres bases. candidature doit donc les **demander par HTTP** , grâce à **OpenFeign** , en retrouvant les services **par leur nom dans Eureka** . 

|**Composant**|**Port**|**Nom Eureka**|**Rôle**|**Stockage**|
|---|---|---|---|---|
|**Eureka Server**|:8761|–|Annuaire des services|–|
|**candidat**|:8081|CANDIDAT|Fournisseur : renvoie un candidat par<br>id|H2|
|**job**|:8082|JOB|Fournisseur : renvoie une offre par id|<sup>MySQL</sup><br>(job_db)|
|**candidature**|:8085|CANDITATUR<br>E|Consommateur : appelle candidat et<br>job avec OpenFeign|sa propre base|





<!-- Start of picture text -->
① OpenFeign candidat<br>GET /mic1/candidates/{id} :8081·H2 register + heartbeat<br>Swagger UI / PostmanClient GET-/mic3/candidature/... candidature:8085 GET /api/jobs/{id}② OpenFeign :8082·MySQLjob register + heartbeat.. Eureka Server:8761<br>register + fetch registry<br><!-- End of picture text -->

_Figure 1 : architecture du système et interactions entre les composants_ 

**1** 

### **IIInteractions entre les composants** 

#### a. **Dialogue entre un microservice et Eureka** 

Chaque microservice client d’Eureka échange quatre types de messages avec le serveur (valeurs par défaut de Spring Cloud Netflix) : 

|**Interaction**|**Quand ?**|**Requête**|**Effet**|
|---|---|---|---|
|**Register**|Au démarrage|POST /eureka/apps/JOB|L’instance (nom, IP, port, statut<br>UP) est ajoutée au registre.|
|**Renew**<br>**(heartbeat)**|Toutes les 30 s|PUT /eureka/apps/JOB/…|L’instance signale qu’elle est<br>toujours vivante.|
|**Fetch registry**|Toutes les 30 s|GET /eureka/apps|Le client copie le registre dans<br>un cache local.|
|**Cancel**|À l’arrêt<br>propre|DELETE /eureka/apps/JOB/…|<sup>L’instance est retirée</sup><br>immédiatement.|



#### b. **Appel d’un microservice avec OpenFeign** 

Lorsque candidature appelle candidat, la requête suit quatre étapes : 

- **Appel Java :** le contrôleur appelle une méthode de l’interface candidatClient.findById(1). 

- **Feign :** Feign construit la requête HTTP avec le nom du service : GET http://CANDIDAT/mic1/candidates/1. 

- **Load balancer :** Spring Cloud LoadBalancer lit le cache local du registre Eureka et remplace CANDIDAT par l’adresse d’une instance (par exemple 192.168.1.10:8081). 

- **Appel direct :** la requête est envoyée directement à l’instance ; la réponse JSON est convertie en objet Java (DTO). 

**2** 



<!-- Start of picture text -->
candidature :8085 Eureka :8761 candidat :8081<br>Client<br>Au démarrage, puis toutes les 30 s<br>Récupérer le registre (fetch registry)<br>CANDIDAT → 192.168.1.10:8081 2<br>GET /mic3/candidature/candidat/1<br>3<br>candidatClient.findByld(1) → GET/mic1/candidates/1<br>alt [candidat inexistant]<br>404<br>404 Not Found<br>[candidat trouvé]<br>200 {"id":1, "firstname":"Badia",..<br>JSON → record Candidate<br>200 Candidate (JSON)<br>candidature :8085 Eureka :8761 candidat :8081<br>Client<br><!-- End of picture text -->

_Figure 2 : séquence de l’appel de démonstration (candidature → candidat)_ 

### **III- Démonstration guidée : récupérer un candidat par son id** 

Cette partie est réalisée en séance. Elle met en place la communication candidature → candidat. 

#### a. **Configuration du projet** 

Le projet candidature utilise **Spring Boot 3.2.5** et **Spring Cloud 2023.0.4** (mêmes versions que job). 

Dépendances du pom.xml : 

<parent>  spring-boot-starter-parent  3.2.5  </parent> <mark><spring-cloud.version>2023.0.4</spring-cloud.version> spring-boot-starter-web spring-cloud-starter-netflix-eureka-client</mark> spring-cloud-starter-openfeign 

application.properties : 

spring.application.name=canditature <mark>server.port=8085 eureka.client.service-url.defaultZone=http://localhost:8761/eureka eureka.instance.prefer-ip-address=true # afficher chaque appel Feign dans la console spring.cloud.openfeign.client.config.default.logger-level=basic</mark> logging.level.esprit.canditature.feignClient=DEBUG 

**3** 

#### b. **Activer OpenFeign** 

@SpringBootApplication <mark>@EnableDiscoveryClient @EnableFeignClients   // active les clients Feign</mark> public class CanditatureApplication { … } 

#### c. **Créer le DTO distant** 

candidat renvoie le JSON suivant pour GET /mic1/candidates/1 : 

{ <mark>"id": 1, "firstname": "Badia", "lastname": "Abouhdid", "email": "badia@example.com", "address": { "id": 1, "street": "Avenue Habib Bourguiba", "houseNumber": "12B", "zipCode": "1001", "candidateId": 1 }</mark> } 

Le DTO de candidature reprend exactement les clés du JSON : 

public record Candidate(Long id, String firstname, String lastname, <mark>String email, Address address) {} public record Address(Long id, String street, String houseNumber,</mark> String zipCode, Long candidateId) {} 

#### d. **Déclarer le client OpenFeign** 

// name = nom du service dans Eureka <mark>@FeignClient(name = "CANDIDAT") public interface CandidatClient { // chemin exact du contrôleur de candidat @GetMapping("/mic1/candidates/{id}") Candidate findById(@PathVariable("id") int id);</mark> } 

#### e. **Exposer l’endpoint et tester** 

// dans le contrôleur @RequestMapping("/mic3/candidature") <mark>@GetMapping("/candidat/{id}") public Candidate getCandidat(@PathVariable("id") int id) { return candidatClient.findById(id);</mark> } 

Démarrer Eureka, puis candidat, puis candidature, et appeler GET http://localhost:8085/mic3/candidature/candidat/1. La réponse doit contenir le candidat complet, adresse comprise. La console de candidature affiche la ligne ---> GET http://CANDIDAT/mic1/candidates/1. 

### **IVTravail demandé** 

À partir de la démonstration, compléter le microservice candidature pour gérer les candidatures. 

**4** 

#### a. **Client OpenFeign vers job** 

- Créer le DTO JobDto (id, name, description, available, date) à partir du JSON renvoyé par job. 

- Créer l’interface JobClient annotée @FeignClient(name = "JOB") avec la méthode GET /api/jobs/{id}. 

#### b. **Entité Application et repository** 

Ajouter spring-boot-starter-data-jpa et une base (H2 ou MySQL), puis créer l’entité **Application** : 

|**Champ**|**Type**|**Remarque**|
|---|---|---|
|id|Long|Cléprimaire|
|candidateId|Long|Identifiant d’un candidat de CANDIDAT (pas de<br>@ManyToOne)|
|jobId|Long|Identifiant d’unjob de JOB(pas de@ManyToOne)|
|motivation|String|Obligatoire|
|applicationDate|LocalDate|Facultative, date dujourpar défaut|



Ajouter une contrainte d’unicité sur le couple (candidateId, jobId). 

#### c. **Service métier : règles à respecter lors d’une création** 

- **Règle 1 :** le candidat doit exister (appel CandidatClient), sinon **404** . 

- **Règle 2 :** le job doit exister (appel JobClient), sinon **404** . 

- **Règle 3 :** le job doit être disponible (available = true), sinon **409 Conflict** . 

- **Règle 4 :** un candidat ne peut postuler qu’une seule fois au même job, sinon **409 Conflict** . 

- **Règle 5 :** applicationDate ne peut pas être dans le futur, sinon **400 Bad Request** . 

#### d. **API REST à exposer** 

|**Méthode**|**URL**|**Description**|
|---|---|---|
|**GET**|/mic3/candidature/applications|Liste des candidatures (filtres optionnels<br>candidateId,jobId)|
|**GET**|/mic3/candidature/applications/{id}|Une candidature enrichie avec le candidat et<br>lejob (2 appels Feign)|
|**POST**|/mic3/candidature/applications|Postuler à unjob (règles 1 à 5)|
|**PUT**|/mic3/candidature/applications/{id}|Modifier la motivation ou la date|
|**DELETE**|/mic3/candidature/applications/{id}|Retirer une candidature|



#### e. **Gestion des erreurs distantes** 

Implémenter le traitement des exceptions suivantes: 

|**Situation**|**Exception**|**Réponse de candidature**|
|---|---|---|
|Candidat oujob introuvable|FeignException.NotFound|**404 Not Found**|



**5** 

|**Situation**|**Exception**|**Réponse de candidature**|
|---|---|---|
|Service arrêté ou absent<br>d’Eureka|RetryableException / FeignException|**503 Service Unavailable**|
|Réponse JSON illisible pour le<br>DTO|DecodeException|**502 Bad Gateway**|



### **VTests à réaliser** 

Ordre de démarrage : MySQL (pour job), Eureka Server, candidat et job, puis candidature. Attendre que CANDIDAT et JOB apparaissent dans le dashboard Eureka (jusqu’à 30 s). 

|**N°**|**Scénario**|**Résultat attendu**|
|---|---|---|
|1|Postuler avec un candidat et unjob existants|**201 Created**|
|2|Postuler une deuxième fois au mêmejob|**409 Conflict**|
|3|Fermer le job (PATCH /api/jobs/{id}/availability?available=false<br>surjob)puispostuler|**409 Conflict**|
|4|Postuler avec un candidateId inexistant|**404 Not Found**|
|5|Arrêter candidat, attendre son retrait d’Eureka, puis postuler|**503 Service**<br>**Unavailable**|
|6|Observer dans la console de candidature les lignes ---> GET<br>http://CANDIDAT/…|Appels Feign visibles|



### **VILivrables** 

- Le microservice candidature fonctionnel et enregistré dans Eureka. 

- Les clients CandidatClient et JobClient, sans aucune URL en dur. 

- Les endpoints /mic3/candidature/applications avec les règles métier et les codes d’erreur. 

- Des captures : dashboard Eureka (CANDIDAT, JOB et CANDITATURE), un POST réussi (201) et un cas 409. 

- Le projet sur GitHub, avec un README claire. 

### **VII- Bonus** 

- Lancer deux instances de candidat (ports 8081 et 8091), les voir dans Eureka et montrer que les appels Feign sont répartis entre les deux (round robin). 

- Ajouter Resilience4j et un fallback Feign lorsque job est indisponible. 

- Écrire un ErrorDecoder Feign personnalisé qui transforme les erreurs distantes en exceptions métier. 

**6** 

