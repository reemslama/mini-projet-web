Année Universitaire : 2025-2026 

# espr t 

###### **Applications Web Distribuées** 

**UP_WEB** 

##### **Application multi-conteneurs** 

#### **Mise en situation** 

- Dans le cas d’une application qui répond à une montée en charge et dans le cas de plusieurs instances de chaque Microservice, il devient nécessaire d’automatiser les tâches de paramétrage, de builds des images et de run des différentes instances, de définir les dépendances entre les microservices… 

- Docker-Compose est un outil permettant de définir et d'exécuter des applications Docker multiconteneurs. Avec Docker-Compose, on utilise un fichier YAML pour configurer les services de notre application. Ensuite, avec une seule commande, nous créons et démarrons tous les services à partir de cette configuration. 

- Docker Compose permet en effet d'orchestrer les conteneurs, et ainsi de simplifier les déploiements sur de multiples environnements. Docker Compose est un outil écrit en Python qui permet de décrire, dans un fichier YAML, plusieurs conteneurs comme un ensemble de services. 

### **Objectifs** 

- Créer un fichier **docker-compose.yml** et écrire le  script docker-compose. 

- Lancer l’application multi-conteneurs **localement** 

- Pousser l’application multi-conteneurs vers **le Hub** puis la lancer sur **le cloud** en utilisant l’environnement cloud temporaire **KillerCoda.** 

Page **1** sur **11** 

###### **Etape 1: Ecrire le script de configuration** 

Dans un fichier nommé **docker-compose.yml** , ajouter le script d’automatisation. Ce script permet de faire le build, le run … et d’autres configurations relatives aux conteneurs Docker. Ci-après un exemple de script qui fait le build des 2 microservices déjà développés dans l’atelier précédent (candidate-service et job-service) ainsi que le discovery-service, l’Api gateway et le serveur de configuration.  Il fait aussi le run d’une instance de chacun des service 

```
version: '3.9'
services:
  config-server:
    build: ./ConfigServer5SE4
    image: inesmjd/configserver:1.0
    container_name: configServer5se4
    ports:
      - "8888:8888"
    depends_on:
      - eureka-server
    environment:
      - EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
  job:
    build: ./Job
    image: inesmjd/job:1.0
    container_name: job5se4
    ports:
      - "8081:8081"
    depends_on:
      - mysqldb
      - eureka-server
      - config-server
    environment:
      - EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
      - SPRING_CONFIG_IMPORT=optional:configserver:http://config-server:8888
      -
SPRING_DATASOURCE_URL=jdbc:mysql://mysqldb:3306/jobTest?createDatabaseIfNotExist=true&useSSL=
false&max_allowed_packet=15728640
      - SPRING_DATASOURCE_USERNAME=root
      - SPRING_DATASOURCE_PASSWORD=root
  candidat:
    build: ./Candidat5SAE2
    image: inesmjd/candidat:1.0
    container_name: candidat5se4
    ports:
```

Page **2** sur **11** 

```
      - "8082:8080"
    depends_on:
      - eureka-server
      - config-server
    environment:
      - EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
```

- <mark>`SPRING_CONFIG_IMPORT=optional:configserver:http://config-server:8888`</mark> 

```
  eureka-server:
    build: ./EurekServer5SE4
    image: inesmjd/eureka:1.0
    container_name: eureka5se4
    ports:
      - "8761:8761"
    environment:
      - EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
```

```
  API-gateway:
    build: ./ApiGateway5SE4
    image: inesmjd/apigateway:1.0
    container_name: gateway5se4
    ports:
      - "9999:9999"
    depends_on:
      - eureka-server
      - config-server
      - candidat
      - job
    environment:
      - EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
      - SPRING_CONFIG_IMPORT=optional:configserver:http://config-server:8888
      -
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=http://localhost:8099/realms/Job_Board_R
ealm_ApprocheA
```

```
      -
```

```
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=http://keycloak:8099/realms/Job_Board_R
ealm_ApprocheA/protocol/openid-connect/certs
```

```
  mysqldb:
    image: mysql:5.6
    container_name: db
    ports:
      - "3306:3306"
    restart: unless-stopped
    environment:
      - MYSQL_ROOT_PASSWORD=root
      - MYSQL_DATABASE=jobTest
```

Page **3** sur **11** 

```
  keycloak:
    image: quay.io/keycloak/keycloak:26.3.1
    container_name: keycloak
    restart: always
    command: start-dev --http-port=8099
    environment:
      - KC_BOOTSTRAP_ADMIN_USERNAME=admin
      - KC_BOOTSTRAP_ADMIN_PASSWORD=admin
      - KC_HOSTNAME_STRICT=false  #désactive la vérification stricte du hostname et autorise
                      #les requêtes provenant d’autres hôtes (comme localhost depuis Postman)
```

```
    ports:
      - "8099:8099"
    volumes:
      - ./data/keycloak:/opt/keycloak/data  # volume local sur le systeme
      #- keycloak_data:/opt/keycloak/data   # volume Docker nommé
```

- **port:** permet d’exposer plusieurs ports de conteneurs à une machine parente. Par exemple ports: "3000:8080". 

Elle permet d’exposer le port 8080 au port 3000 de la machine parente. Nous naviguerons ici vers localhost:3000. 

- **build :** permet de définir le lien vers le dossier racine contenant le Dockerfile pour réaliser 

- le  build 

- **image :** permet de définir le nom de l’image à générer 

- **depends_on :** permet de définir les autres services dont le service dépend. Nous avons supposé ici que le service candidat dépend du service job. Ceci permet de contrôler l’ordre de démarrage et d’arrêt du service. 

Il existe d’autres configurations possibles, telles que volumes, links, command…. [https://github.com/compose-spec/compose-spec/blob/master/spec.md ] [https://docs.docker.com/compose/ ] 

Il faudrait d’autre part changer dans le fichier application.properties du microservice à enregistrer localhost par le nom attribué au serveur de découverte comme suit : 

```
eureka.client.server-url.default-zone=http://eureka:8761/eureka/
```

Page **4** sur **11** 

###### **Etape 2: Lancer l’application multi-containers** 

Pour lancer l’application multi-containers, il suffit d’accéder à l’emplacement du fichier dockercompose.yml et par la suite il faut lancer la commande : 

```
docker-compose up
```

**_<u>NB</u>_** : Si la commande ci-dessus ne fonctionne pas, vous pouvez utiliser la commande « **dockercompose up -- build** . », 

- C’est la même commande, mais avec le  --build on demande d’exécuter les fichiers Dockerfile des micro-services avant d’exécuter le fichier docker_compose. 

Il faut avoir le résultat ci-dessous, qui confirme que tous les conteneurs ont été créés. 



<!-- Start of picture text -->
=> [api-gateway internal] load .dockerignore 0.0s<br>=> => transferring context: 2B 0.0s<br>=> [api-gateway internal] load build context 0.0s<br>=> => transferring context: 83B 0.0s<br>Ae B--  [ - e ar 0.0s<br>=> [api-gateway] exporting to image 0.5s<br>=> => exporting layers 0.0s<br>=> => exporting manifest_sha256:115cb1ce1fdc5ce862a39ece4916d695761b9a4cf981559bcecb5f6c4290c67c 0.0s<br>=> => exporting config sha256:0ae06e24291c722e4e520c9daf02cf6e51fd82a94aed5179a01be035560411c5 0.0s<br>=> => exporting attestation manifest sha256:de1d62d6ec8c8dca9a6793ebe73901928139f4a692bb5a3046decce4178fcaa7 0.0s<br>=> => exporting manifest 1ist sha256:7e73559aa3aef7bbc4e9627c492e2e3004ccdad5aa7189d6c08d820ed7597886 0.0s<br>=> => naming to docker.io/library/apigatewayms:1.0 0.0s<br>-> => unpacking to docker.io/library/apigatewayms:1.0 0.4s<br>=> [api-gateway] resolving provenance for metadata file 0.0s<br>[+] Running 13/13<br>√ api-gateway Built 0.0s<br>√ candidat Built 0.0s<br>√ config-server Built 0.0s<br>√ eureka Built 0.0s<br>√ job Built 0.0s<br>√Network microservicealternance_default Created 0.3s<br>√ Container eureka Created 1.5s<br>√ Container mysq1 Created 1.5s<br>√ Container keycloak Created 1.5s<br>√ Container configserver Created 0.2s<br>√ Container job Created 0.2s<br>√ Container candidat Created 0.2s<br>√ Container apigateway Created 0.2s<br><!-- End of picture text -->

Vous pouvez aussi vérifier que toutes les images ont été créées sur Docker desktop. 

||Name|Tag|Image ID|Created<br>|Size|Actions|
|---|---|---|---|---|---|---|
||quay.io/keycloak/keycloak|26.3.1|d9b4b8ff16270|3 months ago|706.13 MB|△|
||mysql|5.6|20575ecebe62|4 years ago|421.86 MB||
||eurekams|1.0|937c5d81141f|3 months ago|835.94 MB|△|
||configserverms|1.0|e6634c82c98f|3 months ago|826.42 MB|△|
||candidatsms|1.0|f43f0247ca7b|3 months ago|880.31 MB|△|
|●|jobms|1.0|1aeb21649a66|4 months ago|879.07 MB|△|
|●|apigatewayms|1.0|7e73559aa3ae|3 months ago|825.46 MB||



Showing 7 items 

Page **5** sur **11** 

|||Name|Container ID|Image|Port(s)<br>|Actions||
|---|---|---|---|---|---|---|---|
|V|●|microservicealternance|||||回|
||●|mysql|cde562abffb5|mysql5.6|3306:3306|||
||●|keycloak|dc508bd571b3|keycloak/keycloak:2|6.8080:8080|||
|□|●|eureka|ff60195b519c|eurekams:1.0|8761:8761|||
||●|configserver|db25094df02e|configserverms:1.0|8070:8070||回|
||●|candidat|0d07b6a92785|candidatsms:1.0|8071:8071||回|
||●|job|6147aad47aa2|jobms:1.0|8083:8083|||
|□|●|apigateway|301f971dee02|apigatewayms:1.0|0006:0006||亩|
|||||||Showi|ng 8 items|



Pour appeler les différents services lancés, consulter les liens : 

<u>http://localhost:8761/ http://localhost:9000/candidats/ http://localhost:9000/jobs http://localhost:8080/</u> 

###### **Etape 3 : Exportez votre propre relam et l’ajouter dans le keyclock de docker :** 

Pour exporter un realm en JSON, **Keycloak doit être arrêté complètement** : 

soit fermer la fenêtre soit utiliser : CTRL + C 

Lancer l’invite de commande dans le dossier bin de votre répertoire keyclock local  et taper cette commande : **kc.bat export – realm  nomdevotrerealm --file nomdevotrerealm-export.json** C:\Windows\System32\cmd.exe □ × Microsoft Windows [version 10.0.19045.6456] (c) Microsoft Corporation. Tous droits réservés. C:\Users\azer\Downloads\keycloak-26.3.1\keycloak-26.3.1\bin>kc.sh export --realm JobBoardKeycloack5SE2 --file JobBoardKe ycloack5SE2-export.json C:\Users\azer\Downloads\keycloak-26.3.1\keycloak-26.3.1\bin> 



<!-- Start of picture text -->
/usr/bin/bash --login-i C:Users\azer\Downloads\keycloak-26.3.1\keycloak-2... □ ×<br>Changes detected in configuration. Updating the server image.<br>Updating the configuration and installing your custom providers, if any. Please<br>wait.<br><!-- End of picture text -->

Page **6** sur **11** 

Un fichier json sera créé sous le répertoire bin qui porte nom de votre realm.json : 

|←<br>个Ce PC<br>Accès rapide<br>Bureau<br>Téléchareme|Téléchargements  keycloak-26.3.1  keyc<br>□Nom<br>client<br>9federation-sssd-setup.sh<br>|loak-26.3.1  bin<br>Modifié le<br>09/07/2025 15:37<br>09/07/2025 15:28|Type<br>Dossier de fichiers<br>Shell Script<br>|Taille<br>1Ko<br>|
|---|---|---|---|---|
|g<br>Dt|0]JobBoardKeycloack5SE2-export.json<br>|31/10/2025 13:26|Fichier source JSON<br>|87 Ko<br>|
|ocumens<br>Images<br>★<br><br>|kc.bat<br>kc.sh<br>|09/07/2025 15:28<br>09/07/2025 15:28|Fichier de comma...<br>Shell Script<br>|8 Ko<br>7Ko<br>|
|G:|<br>★<br>|kcadm.bat|09/07/2025 15:28|<br>Fichier de comma...|1 Ko<br>|
|bin|kcadm.sh<br>|09/07/2025 15:28|Shell Script<br>|1Ko<br>|
|Cours twin|kcreg.bat<br>|09/07/2025 15:28<br>|Fichier de comma...<br>|1 Ko<br>|
|JobMS<br>Workspace-Dock|kcreg.sh|09/07/2025 15:28|Shell Script|1Ko|



Connectez-vous sur keyclock de docker via http://localhost:8080/ <u>et accéder via le compte :</u> 

Username : admin  password : admin 

Importez votre realm comme indiqué par cette figure create realm->Browse -> garder le même nom pour votre realm: 

> Keycloak Administration Console X 十 

C localhost:8080/admin/master/console/#/master/realms 

▲ You are logged in as a temporary admin user. To harden security, create a permanent admin account and delete the temporary one. 



<!-- Start of picture text -->
三 KEYCLOAK<br>KeycloakCurrent realm<br>Manage realms<br>Manage realms<br>Q Search ← Create realm Refresh<br>Manage<br>Clients Name Display name<br>Client scopes master Current realm Keycloak<br>Realm roles<br>Users<br>Groups<br>Sessions<br>Events<br><!-- End of picture text -->

Page **7** sur **11** 



<!-- Start of picture text -->
Keycloak Administration Console X 十<br>← localhost:8080/admin/master/console/#/master/realms ☆<br>You are logged in as a temporary admin user. To harden security, create a permanent admin account and delete the temporary one.<br>KEYCLOAK admin<br>Create realm ×<br>KeycloakCurrent realm A realm manages a set of users, credentials, roles, and groups. A user belongs to and logs into a realm.<br>Realms are isolated from one another and can only manage and authenticate the users that they control.<br>Manage realms<br>Resource file Drag a file here or browse to upload Browse... Clear<br>1-1<br>Manage<br>COuvrir<br>Clients ↑ > Ce PC > Téléchargements > keycloak-26.3.1 > keycloak-26.3.1 > bin ><br>Client scopes Organiser Nouveau dossier<br>Upload a JSON file JaxRS Nom Modifié le<br>Realm roles<br>JAXRSSecurity client 09/07/2025 15:37<br>Users Realm name * jd-eclipse-2.0.0 federation-sssd-setup.sh 09/07/2025 15:28<br>Jungle JobBoardKeycloack5SE2-export.json 31/10/2025 13:26<br>Groups Enabled On keycloak-12.0.0 09/07/2025 15:28<br>keycloak-22.0.3 5kc.sh 09/07/2025 15:28<br>Sessions keycloak-23.0.0 kcadm.bat 09/07/2025 15:28<br>kcadm.sh 09/07/2025 15:28<br>Events keycloak-24.0.1  kcreg.bat 09/07/2025 15:28<br>keycloak-26.3.1<br>Nom du fichier: kaurlnak-26 3.1 zin<br><!-- End of picture text -->

###### **Etape 4 : Exécuter le fichier docker-compose.yml directement sur docker hub :** 

On doit lancer les deux commandes 

###### 1- **docker compose build** : pour préparer les images. 



<!-- Start of picture text -->
● PS C:\Users\Oumeima\Desktop\WicroServiceAlternance> docker compose build<br>time="2025-10-05T10:30:18+01:00" level=warning msg="C:\\Users\\Oumeima\\Desktop\WMicroServiceAlternance\\docker-compose.yml: the attribute `version is obsolete, it wil1 be<br>ignored, please remove it to avoid potential confusion"<br>[+] Building 6.1s (33/33) FINISHED docker:desktop-linux<br>=> [eureka internal] load build definition from Dockerfile 0.1s<br>=> => transferring dockerfile: 155B 0.05<br>=> [api-gateway internal] load metadata for docker.io/library/openjdk:17 2.75<br>=>[eureka auth] library/openjdk:pull token for registry-1.docker.io 0.0s<br>=> [eureka internal] load .dockerignore 0.0s<br>=> => transferring context: 2B 0.05<br>=> [eureka internal] load build context 0.0s<br>=> > transferring context: 82B 0.0s<br>=> [api-gateway 1/2] FROM docker.io/1ibrary/openjdk:17@sha256:528707081fdb9562eb819128a9f85ae7fe000e2fbaeaf9f87662e7b3f38cb7d8 0.3s<br>=> => resolve docker.io/1ibrary/openjdk:17@sha256:528707081fdb9562eb819128a9f85ae7fe000e2fbaeaf9f87662e7b3f38cb7d8 0.15<br>ra --  [ ]  a 0.0s<br>=> [eureka] exporting to image 0.3s<br>=> => exporting layers 0.0s<br>=> => exporting manifest sha256:1b0b40ffb8ce1f96cd90b0d474d5d10f46e2178acf4e251eda76f96dbdc938ec 0.05<br>=> => exporting config sha256:9a0a5f874a00923b86dc1da8268ed0ba25976c422fed0943faeb555a13ea79b6 0.0s<br>=> => exporting attestation manifest sha256:412a073216661ad101a9ef7861fec13c484f7f15fc4c7d4e27992573a752906f 0.1s<br><!-- End of picture text -->

Page **8** sur **11** 

|□|O|oumeimaibnelfekih/eurekams|1.0|5a43a0991ff4|3 months ago|835.94 MB|△|
|---|---|---|---|---|---|---|---|
|□|O|oumeimaibnelfekih/configserverms|1.0|dd06b64a83f5|3 months ago|826.42 MB|△|
|□|O|oumeimaibnelfekih/candidatsms|1.0|a2b21032cd5c|3 months ago|880.31 MB|△|
|||oumeimaibnelfekih/jobms|1.0|67bc8a223a1d|4 months ago|879.07 MB|△|
|□|O|oumeimaibnelfekih/apigatewayms|1.0|65bd00fab73a|3 months ago|825.46 MB<br>ai|△|



2- **docker compose push** : pour pousser les images locales vers le Docker Hub 

**_<u>NB</u>_** : Il est possible que l'exécution de la deuxième commande soit plus longue que d'habitude ! En fin vous pouvez vérifier la création des images sur docker hub. 

###### **Exécuter toutes les instances avec KillerCoda :** 

- ✓ Vérifier que vous êtes bien connecté sur docker Hub 

- ✓ Ouvrer la plateforme via ce lien : <u>https://killercoda.com/</u> puis accéder à **Playgrounds** → **Ubuntu** 

- ✓ On obtient un terminal Linux Docker prêt à l’emploi . 

- ✓ Taper la commande : **<mark>vi docker-compose.yml</mark>** pour créer et ouvrir un fichier docker-compose.yml 

- ✓ Copier et coller le contenu de votre fichier docker-compose.yml comme suit : 

   - Appuyer sur **la touche** **_i_** pour passer en mode insertion et écrire dans le fichier ou bien taper la commande : **cat > docker-compose.yml** 

   - **Copier** le contenu de votre propre fichier docker-compose.yml **en supprimant toutes les lignes de commandes build :------** 

**<u>NB :</u>** Dans les plateformes de test cloud , on ne doit pas utiliser la commande build (pas d’images locales à créer). On doit donc modifier le docker-compose.yml pour utiliser **uniquement des images déjà poussées sur Docker Hub** . 

- **Pour coller** le contenu passer par : **<mark>ctrl +shift+ V</mark>** 

- Pour enregistrer et quitter, appuyer sur **<mark>Esc</mark>** <mark>,</mark> puis taper **<mark>:wq</mark>** et cliquer sur **<mark>Entrée</mark>** ou bien Terminer avec **Ctrl + D** . 

- Pour vérifier le contenu du fichier dockerj-compose, vous pouvez passer par la commande : **<mark>cat docker-compose.yml</mark>** 

Page **9** sur **11** 



<!-- Start of picture text -->
KLLRCODΛ Editor Tab1 +<br>root@ubuntu:~$ docker ps<br>CONTAINER ID IMAGE COMMAND CREATED STATUS PORTS NAMES<br>Ubuntu 24.04 root@ubuntu:~$ vi docker-compose.yml<br>root@ubuntu:~$cat docker-compose.yml<br>version: '3.9'<br>services:<br>config-server:<br>image: inesmjd/configserver:1.0<br>This playground is just plain Ubuntu. container_name: configServer<br>ports:<br>"8888:8888"<br>depends_on:<br>eureka-server<br>environment:<br>EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka<br>job:<br>image: inesmjd/job:1.0<br>container_name: job<br>ports:<br>"8081:8081"<br>depends_on:<br>mysq1db<br>eureka-server<br>config-server<br>environment:<br>EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka<br>SPRING_CONFIG_IMPORT=optional:configserver:http://config-server:8888<br>SPRING_DATASOURCE_URL=jdbc:mysq1://mysqldb:3306/jobTest?createDatabaseIfNo<br>se&max_allowed_packet=15728640<br>SPRING_DATASOURCE_USERNAME=root<br>START - SPRING_DATASOURCE_PASSWORD=root<br>candidat:<br>image: inesmjd/candidat:1.0<br><!-- End of picture text -->

- Lancer l’exécution via la commande : **<mark>docker-compose up -d</mark> .** Cette commande téléchargera les images depuis Docker Hub et démarrera les conteneurs. 

- Vérifier que les containers ont été bien démarré via la commande **<mark>docker ps</mark>** : 



<!-- Start of picture text -->
root@ubuntu:~$ docker ps<br>CONTAINER ID IMAGE COMMAND CREATED STATUS PORTS<br>d61814b61647 inesmjd/apigateway:1.0 "java -jar ApiGatewa..." 8 seconds ago Up 8 seconds 0.0.0.0:9999->9999/tcp, [::]:9999->9999/tcp<br>61d74224459e inesmjd/job:1.0 "java -jar Job.jar" 10 seconds ago Up 10 seconds 0.0.0.0:8081->8081/tcp, [::]:8081->8081/tcp<br>0aa330f14d87 inesmjd/candidat:1.0 "java -jar candidat." 10 seconds ago Up 10 seconds 0.0.0.0:8082->8080/tcp, [::]:8082->8080/tcp<br>ead8f1925991 inesmjd/configserver:1.0 "java -jar ConfigSer..." 11 seconds ago Up 11 seconds 0.0.0.0:8888->8888/tcp, [::]:8888->8888/tcp<br>fbde136dc1cf mysq1:5.6 "docker-entrypoint.s.." 13 seconds ago Up 12 seconds 0.0.0.0:3306->3306/tcp, [::]:3306->3306/tcp<br>42bd235f2d4c inesmjd/eureka:1.0 "java -jar EurekServ..." 13 seconds ago Up 12 seconds 0.0.0.0:8761->8761/tcp, [::]:8761->8761/tcp<br><!-- End of picture text -->

- Tester vos services via KillerCoda en utilisant les ports d’expositions des containers : 

   - Cliquer sur le menu (Haut droit), puis choisir **Traffic / Ports** : 



<!-- Start of picture text -->
KLLRCODΛ Editor Tab1 + 32m 日<br>version:<br>New Terminal Window<br>Ubuntu services:<br>New Editor Window<br>24.04 config-server:<br>image: inesmjd/configserver Traffic / Ports<br>container_name: configServer2<br>ports: Font Size: 1 2 3 4 5 6 7 8<br>"8888:8888"<br>depends_on:<br>eureka-server Help/ Support<br>environment:<br>This playground is just EUREKA_CLIENT_SERVICEUR<br>plain Ubuntu. Exit Scenario<br>job:<br><!-- End of picture text -->

Page **10** sur **11** 

- Indiquer le port de chaque container à tester via Custom port. Choisir par exemple le port 8761 pour tester l’accès à la page Eureka puis cliquer sur Access 

X日 PLUS Areas CODA 

## Traffic Port Accessor 

Access HTTP services which run in your environment 



<!-- Start of picture text -->
The services need to run on all interfaces (like 0.0.0.0) and not just localhost<br>Host 1<br>Common Ports Custom Ports<br>80 8080 8761 Access<br><!-- End of picture text -->

La page suivante s’affichera. Vérifier l’enregistrement des différents services démarrés dans le cloud: 

> ← C https://990d670ca0c8-10-244-6-206-8761spch.r.killercoda.com 瞄☆ Mettre à jour …… 

###### Instances currently registered with Eureka 

|Application|AMIs|Availability Zones|Status|
|---|---|---|---|
|APIGATEWAY5SE4|n/a (1)|(1)|UP(1) - d61814b61647:ApiGateway5SE4:9999|
|CANDIDAT-MS|n/a (1)|(1)|UP(1) - Oaa330f14d87:candidat-ms|
|CONFIGSERVER5SE4|n/a (1)|(1)|UP(1) - ead8f1925991:ConfigServer5SE4:8888|
|JOB|n/a (1)|(1)|UP(1)- 61d74224459e:Job:8081|



Page **11** sur **11** 

