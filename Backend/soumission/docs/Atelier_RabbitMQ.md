

<!-- Start of picture text -->
Année Universitaire : 2026-2027<br>esprt-rmer autrement<br>Applications Web Distribuées<br>UP_WEB<br>Workshop - Communication Asynchrone entre_les Micro-services<br>RabbitMQ<br><!-- End of picture text -->

# **Objectif** 

Mettre en œuvre une communication asynchrone entre les microservices Job et Candidat à l’aide de RabbitMQ. Lorsqu’un nouveau Job est créé et sauvegardé dans MySQL, le service Job publie un message texte. Le service Candidat reçoit ce message et affiche une notification dans sa console. 

Prérequis : les projets Job MS (MySQL) et Candidat MS (H2) sont déjà réalisés et fonctionnels avec Spring Boot 4 et Java 17. Le contrôleur de création de Job et la méthode JobService.create() existent déjà. 

**1. Mise en œuvre de RabbitMQ pour les microservices : étapes et tests** 

## **<u>Étape 1 : Installation & Configuration de RabbitMQ</u>** 

### **1.  Installer Erlang** : 

Erlang est un environnement d'exécution conçu pour créer des systèmes distribués, tolérants aux pannes, et hautement concurrentiels. De plus, le code source de RabbitMQ est écrit en Erlang, et il utilise les fonctionnalités de l'environnement d'exécution Erlang pour sa propre exécution. 

- Téléchargez l'installateur Erlang pour Windows depuis votre espace blackboard ou bien <u>le site officiel d'Erlang.</u> 

- Exécutez l'installateur et suivez les instructions à l'écran. 

**<u>NB :</u>** RabbitMQ nécessite impérativement Erlang pour fonctionner. **Si Erlang n'est pas installé, RabbitMQ ne pourra pas démarrer** . Voici les raisons : 

- **Absence de l'Environnement d'Exécution :** RabbitMQ dépend de l'environnement d'exécution d'Erlang pour exécuter ses processus et gérer les messages. Sans Erlang, cet environnement n'existe pas. 

- **Échecs de Démarrage :** Lors du démarrage de RabbitMQ, il cherchera à utiliser les bibliothèques et les services fournis par Erlang. Si Erlang n'est pas installé, RabbitMQ échouera à démarrer et générera des erreurs indiquant que l'environnement Erlang est manquant. 

1 

### **2.  Installer RabbitMQ** : 

Une fois Erlang installé, vous pouvez installer RabbitMQ en respectant les instructions suivantes : 

- Téléchargez l'installateur RabbitMQ pour Windows depuis votre espace blackboard ou bien <u>le site officiel de RabbitMQ.</u> 

- Exécutez l'installateur et suivez les instructions à l'écran. 

- Ajoutez le chemin **C:\Program Files\RabbitMQ Server\rabbitmq_server-x.x.x\sbin** (ou l'emplacement où RabbitMQ a été installé) à la variable d'environnement PATH. 

Modifier la variable d'environnement 



<!-- Start of picture text -->
C:\Program Files\RabbitMQ Server\rabbitmq_server-3.13.5\sbin Nouveau<br>C:\Python311Scripts\<br>Modier<br>path<br>C:Proqram Fiies (x8o)Common Fiies\OracleJava\javaopath Parcourir...<br><!-- End of picture text -->

### **3.  Démarrer RabbitMQ** : 

- Ouvrez une invite de commande en tant qu'administrateur. 

- Exécutez **<mark>rabbitmq-plugins enable rabbitmq_management</mark>** pour activer le plugin de gestion web. 

- Exécutez **<mark>rabbitmq-service start</mark>** pour démarrer le service RabbitMQ. 

- Pour avoir des informations sur l'état de RabbitMQ et les processus actifs, exécutez **<mark>rabbitmqctl status</mark>** . 

### **4.  Accéder à l'Interface de Gestion Web :** 

- Assurez-vous que le service RabbitMQ est en cours d'exécution et accessible via l'interface de gestion à l'adresse <u>http://localhost:15672. Le port</u> **15672** est utilisé par défaut pour l'interface web d'administration de RabbitMQ. 

- Les identifiants par défaut sont : **Username** : `guest` et **Password** : `guest` 

- Si vous avez rencontré un problème d'accès à la page web de Rabbit : 

   - **Vérifier si le plugin rabbitmq_management est Activé** via cette commande : 

### **<mark>rabbitmq-plugins list</mark>** 

Recherchez rabbitmq_management dans la liste. Il devrait être précédé d'un `E` (Enabled) : 

## E*1 rabbitmq_management 

- **Activer le plugin si nécessaire :** **<mark>rabbitmq-plugins enable rabbitmq_management</mark>** 

Redémarrez RabbitMQ après avoir activé le plugin : 

- **<mark>rabbitmq-service.bat stop</mark>** 

- **<mark>rabbitmq-service.bat start</mark>** 

2 

# **2. Configuration & implémentation du scénario de notification** 

Scénario étudié : l’utilisateur crée une offre d’emploi via l’API REST du service Job. JobService sauvegarde l’entité en MySQL, puis JobProducer publie le texte « Nouvelle offre disponible : <nom du Job> » dans la queue jobQueue. JobConsumer, dans Candidat MS, consomme le message et l’affiche dans la console. 

Ce premier atelier utilise un message String (texte), sans DTO RabbitMQ supplémentaire, sans conversion JSON personnalisée et sans nouveau contrôleur REST. Les DTO JobRequest / JobResponse et les entités existantes restent inchangés. 

## **A. Ajouter la dépendance Spring AMQP — dans les DEUX projets** 

Emplacement : Job/pom.xml et Candidat/pom.xml ; ajouter dans la balise <dependencies>. 

```
<!-- Spring AMQP : communication avec RabbitMQ -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-amqp</artifactId>
</dependency>
```

- **spring-boot-starter-amqp :** ajoute Spring AMQP, RabbitTemplate, les listeners RabbitMQ et l’auto-configuration du client 

- **Version :** aucune version n’est à indiquer ici : elle est gérée par Spring Boot 

Dans IntelliJ IDEA, rechargez les projets Maven après cette modification. 

## **B. Configurer la connexion — dans les DEUX projets** 

Emplacement : src/main/resources/application.properties de Job et de Candidat. Ajouter ces lignes à la configuration existante : 

```
# Communication AMQP avec RabbitMQ
spring.rabbitmq.host=localhost
spring.rabbitmq.port=5672
spring.rabbitmq.username=guest
spring.rabbitmq.password=guest
```

- **host :** ordinateur hébergeant RabbitMQ 

- **port 5672 :** port AMQP utilisé pour publier ou consommer des messages 

- **username / password :** identifiants de connexion au broker 

**<u>Important :</u>** ne supprimez pas les propriétés MySQL, H2, Eureka et server.port de vos projets. 

## **C. Déclarer la queue — Microservice Candidat (Consumer)** 

Dans Candidat, le package config existe déjà. Créez la classe RabbitMQConfig.java dans src/main/java/com/esprit/microservice/candidat/config/. 

```
package com.esprit.microservice.candidat.config;
```

3 

```
import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
```

```
@Configuration
public class RabbitMQConfig {
    public static final String JOB_QUEUE = "jobQueue";
    @Bean
    public Queue jobQueue() {
        return new Queue(JOB_QUEUE, true);
    }
}
```

- **@Configuration :** désigne une classe de configuration détectée par Spring 

- **@Bean :** déclare l’objet retourné comme un bean géré par Spring 

- **Queue :** représente la file d’attente qui reçoit les messages 

- **JOB_QUEUE :** constante qui évite de répéter le nom de la queue 

- **new Queue(JOB_QUEUE, true) :** déclare une queue durable, dont la définition survit normalement au redémarrage du broker 

On démarre Candidat en premier pour que jobQueue soit déjà déclarée avant la publication côté Job. Une queue durable n’implique pas, à elle seule, la garantie de conservation de tous les messages. 

## **D. Écouter la queue — Microservice Candidat (Consumer)** 

Créez le package consumer sous com.esprit.microservice.candidat, puis JobConsumer.java. 

```
package com.esprit.microservice.candidat.consumer;
import com.esprit.microservice.candidat.config.RabbitMQConfig;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
@Service
public class JobConsumer {
    @RabbitListener(queues = RabbitMQConfig.JOB_QUEUE)
    public void recevoirNotification(String message) {
        System.out.println("===========================");
        System.out.println("    NOUVELLE NOTIFICATION   ");
        System.out.println("===========================");
        System.out.println(message);
        System.out.println("===========================");
    }
}
```

- **@Service :** enregistre JobConsumer comme composant métier géré par Spring 

- **@RabbitListener :** crée un consommateur qui écoute la file désignée 

- **queues = RabbitMQConfig.JOB_QUEUE :** lie la méthode à la queue jobQueue 

- **String message :** reçoit le texte publié par Job MS, sans nouveau DTO 

- **System.out.println :** simule une notification affichée dans la console du microservice Candidat 

4 

Aucune modification de CandidatService, de ses contrôleurs REST ou de la base H2 n’est nécessaire. 

## **E. Créer le producteur — Microservice Job (Producer)** 

Créez le package producer sous com.esprit.microservice.job, puis JobProducer.java. 

```
package com.esprit.microservice.job.producer;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
@Service
public class JobProducer {
    private final RabbitTemplate rabbitTemplate;
    public JobProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }
    public void envoyerNotification(String message) {
        rabbitTemplate.convertAndSend("jobQueue", message);
        System.out.println("Notification envoyée à RabbitMQ : " + message);
    }
}
```

- **@Service :** permet à Spring d’injecter JobProducer dans JobService 

- **RabbitTemplate :** composant Spring AMQP qui publie les messages 

- **private final :** conserve la dépendance injectée et interdit sa réaffectation après construction 

- **constructeur JobProducer(...) :** injection de dépendance : Spring fournit RabbitTemplate 

- **convertAndSend("jobQueue", message) :** convertit le texte en message AMQP et le publie via l’exchange par défaut vers la queue désignée 

- **System.out.println :** affiche une confirmation locale de l’appel de publication, pas une preuve de consommation 

Dans cette version texte, il n’est pas nécessaire de créer un RabbitMQConfig côté Job : Spring Boot configure RabbitTemplate automatiquement. La queue est créée côté Candidat. 

## **F. Intégrer l’envoi dans la méthode create() de JobService** 

Ouvrez src/main/java/com/esprit/microservice/job/service/JobService.java. Conservez vos champs, votre constructeur existant, JobMapper, CategoryService et vos autres méthodes. 

- 1) Ajoutez cet import dans JobService.java : 

```
import com.esprit.microservice.job.producer.JobProducer;
```

- 2) Ajoutez ce champ dans JobService : 

```
private final JobProducer jobProducer;
```

5 

3) Dans le constructeur existant de JobService, ajoutez le paramètre JobProducer jobProducer et affectez-le : 

```
this.jobProducer = jobProducer;
```

4) Remplacez uniquement le corps de votre méthode create() par la version ci-dessous : 

```
public JobResponse create(JobRequest request) {
    // 1. Création de l'entité
    Job job = new Job();
    // 2. Mapping et association à la catégorie existante
    JobMapper.updateEntity(
        job,
        request,
        categoryService.getCategory(request.categoryId())
    );
    // 3. Sauvegarde en MySQL
    Job savedJob = jobRepository.save(job);
    // 4. Construction d'un message simple
    String message = "Nouvelle offre disponible : "
            + savedJob.getName();
    // 5. Publication asynchrone dans RabbitMQ
    jobProducer.envoyerNotification(message);
    // 6. Réponse REST habituelle
    return JobMapper.toResponse(savedJob);
}
```

- **JobMapper.updateEntity :** conserve le mapping existant des données entrantes et la catégorie 

- **jobRepository.save :** enregistre l’offre dans la base MySQL 

- **savedJob.getName :** récupère le nom du Job sauvegardé 

- **envoyerNotification :** déclenche la publication d’un message dans RabbitMQ 

- **JobMapper.toResponse :** renvoie le même type de réponse REST qu’avant l’atelier 

**<u>NB :</u>** RabbitMQ transporte le message de manière asynchrone vers le consommateur. L’appel de publication lui-même s’effectue au cours du traitement REST ; il ne rend pas la transaction MySQL et la livraison RabbitMQ atomiques. 

**3. Tester l’application et vérifier les résultats obtenus** 

## **<u>Étape 1 — Démarrer dans le bon ordre</u>** 

1. RabbitMQ ; 2. Eureka Server ; 3. Candidat MS (qui déclare jobQueue) ; 4. Job MS. Vérifiez que les deux microservices sont bien démarrés et connectés au broker. 

6 

## **<u>Étape 2 — Créer un Job depuis Postman</u>** 

Utilisez le POST de création déjà implémenté dans votre JobController. Le corps de la requête doit respecter votre JobRequest ; par exemple, si le contrôleur attend categoryId : 

```
{
  "name": "Développeur Java",
  "description": "Développement de microservices",
  "available": true,
  "date": "2026-11-16",
  "categoryId": 1
}
```

Une catégorie de cet identifiant doit exister dans MySQL. L’URL exacte est celle de votre contrôleur Job déjà fonctionnel. 

## **<u>Étape 3 — Résultats attendus</u>** 

Console Job MS : Notification envoyée à RabbitMQ : Nouvelle offre disponible : Développeur Java. Console Candidat MS : NOUVELLE NOTIFICATION puis « Nouvelle offre disponible : Développeur Java ». 

#### NOUVELLE NOTIFICATION 

C-------- 

Nouvelle offre disponible : Java Spring Boot Developer 

888888888888 

Interface RabbitMQ : 1 queue et 1 consommateur lorsque Candidat est démarré. Après réception et acquittement, le compteur des messages en attente peut rester à zéro : cela est normal. 



<!-- Start of picture text -->
RabbitMQ RabbitMQ 4.2.4 Erlang 28.3.1<br>A All stable feature flags must be enabled after completing an upgrade. [Learn more]<br>Overview Connections Channels Exchanges Queues and Streams Admin<br>:44:40 23:44:50 23:45:00 23:45:10 23:45:20 23:45:30 Publisher(manualconrmDeliver ■ 0.00/s 0.00/s RedeliveredConsumerack 0.00/s0.00/s Get (autoak)ack) ■ 0.0<br>ack) Get  0.0<br>(empty)<br>Global counts<br>Connections: 2 Channels: 2 Exchanges: 8 Queues: 1 Consumers: 1<br>Nodes<br>Name File descriptors Erlang processes Memory Disk space Uptime Cores Info Reset stats<br>rabbit@Ons 0 455 94 MiB 24 GiB 4d 14h 20 basic rss This node All nodes<br>65536 available 1048576 available 14 GiB high watermark 48 MiB low watermark<br><!-- End of picture text -->

7 

Interface RabbitMQ 

## **<u>Étape 4 — Test de la communication asynchrone</u>** 

Arrêtez Candidat MS uniquement, puis créez un nouveau Job avec Postman. Dans Queues and Streams > jobQueue, vérifiez la présence du message en attente (Ready). Redémarrez Candidat et observez la notification ainsi que la diminution du nombre de messages Ready. 

Overview Messages Message rates Virtual host Name Type Features State Ready Unacked Total incomingdeliver / getack jobQueue classic D Args idle 0 0.00/s 0.00/s 0.00/s 

**<u>Attention :</u>** ce test suppose que jobQueue a déjà été déclarée et qu’elle existe toujours. Publier vers une queue inexistante via l’exchange par défaut peut entraîner un message non routé sans erreur directe côté producteur. 

# **Bilan du workshop** 

Le microservice Job crée une offre et publie un message texte dans RabbitMQ. Le microservice Candidat consomme ce message et affiche une notification, sans appel REST direct entre les deux microservices. Le test avec arrêt puis redémarrage du consommateur permet d’observer l’intérêt de la file d’attente. 

8 

