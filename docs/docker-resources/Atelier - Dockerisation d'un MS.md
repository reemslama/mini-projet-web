

<!-- Start of picture text -->
espritSe former autrement<br>HONORIS UNITED UNIVERSITIES<br><!-- End of picture text -->

### **Applications web Distribuées** 

###### **Année universitaire 2025/2026 UP WEB** 

### **Atelier :      Micro Service avec Docker** 

##### **Objectifs** 

- Déployer un Micro service Spring Boot avec Docker. 

- Découvrir comment pousser une image docker d’un Micro service sur le Hub. 

- Utiliser l’outil de test Cloud « <u>KillerCoda</u> » pour tester l’image en ligne. 

#### **Partie I : Dockerisation d’une application MS sur Docker.** 

###### **1. Installation Docker** 

Avant de déployer l'application sur Docker, assurez-vous d'avoir installé Docker. Dans cet exemple, nous avons utilisé Docker Desktop pour Windows. 



<!-- Start of picture text -->
Docker Desktop Update to latest O Search for images, containers, volumes, extensions and more... Ctrl+K θ à Sign in<br>Containers Containers Give feedback<br>Images<br>Volumes<br>Dev Environments BETA<br>Docker Scout EARLY ACCESS<br>Learning Center<br>Your running containers show up here<br>Extensions *** A container is an isolated environment for your code, run a container to see it here<br>Add Extensions<br>What is a container? How do I run a container?<br>Hands-on guide (5 mins) Hands-on guide (6 mins)<br>Multi-container applications Persist your data between containers<br>Hands-on guide (6 mins) Hands-on guide (3 mins)<br>More samples and guides at the Learning Center<br>RAM 1.35 GB Not connected to Hub  v4.21.1<br><!-- End of picture text -->

###### **2. Déployer une application Spring Boot avec Docker** 

###### **a. Création du fichier Dockerfile** 

- Une image Docker représente un élément important du travail avec le moteur Docker. 

- Dans la structure de projet ci-dessous, nous avons créé un "Dockerfile". Docker lit les commandes / instructions de "Dockerfile" et construit l'image. 

1 

Nous commençons tout d’abord par la création d’un fichier « **dockerfile** » sous la racine du <u>projet.</u> 

Ce fichier contient les commandes permettant de créer l'image docker à partir de notre application locale : 

Dockerfile× Candidat 

#### FROM eclipse-temurin:17 EXP0SE 8080 

# ADD target/Candidat4SAE2-0.0.1-SNAPSHOT.jar candidat.jar ENTRYPOINT ["java", "-jar", "candidat.jar"] 

- **<u>FROM</u>** : Représente la première propriété dans le fichier Dockerfile. Cette commande va créer  un calque à partir de l'image Docker. Dans notre cas, nous avons utilisé eclipsetemurin:17, ce qui signifie que cette application fonctionnera sous Java 17. 

- **<u>EXPOSE</u>** : Exposer le port pour le noeud  final . Dans cet exemple, nous avons utilisé 8080 en tant que port d’exécution de l’application locale. 

- **<u>ADD</u>** : Cette commande permet de définir la source et la destination. 

- **<u>ENTRYPOINT</u>** : C'est semblable à CMD, où le fichier de commande / jar sera exécuté. 

###### **b. Génération du fichier .jar avec mvn install** 

Maintenant, exécuter la commande pour construire l'image et déployez-la sur Docker. 

Avant d'exécuter la commande Docker, nous devons créer le **fichier .jar** qui encapsule l'application entière (le code compilé de l’application, ainsi que les dépendances et les ressources nécessaires). 

Nous devons donc utiliser les commandes maven « **clean puis install »** pour créer ce fichier **.jar** sous le dossier **target** . 



<!-- Start of picture text -->
Maven à<br>G 土 + 三<br>Profiles<br>im Candidat<br>E Maven IDatabase<br>Lifecycle<br>clean<br>validate<br>compile<br>test<br>package Notifications<br>verify<br>install<br>site<br>deploy<br>Plugins<br>Dependencies<br><!-- End of picture text -->

2 

###### **c. Création de l’image Docker en utilisant ce fichier .jar** 

Ce fichier .jar généré va être maintenant copié dans l'image Docker et utilisé comme point d'entrée pour l'exécution de l'application lorsque le conteneur démarre. 

Vous pouvez ainsi utiliser le terminal pour générer l’image. Dans ce cas lancer le cmd dans le répertoire qui contient le fichier Dockerfile, puis taper cette commande. 

###### **docker build  -t demo .** 

Ou bien à travers la configuration suivante de l’IDE IntelliJ : 

- i. Créer une nouvelle configuration de type Docker, en choisissant **Dockerfile** : 



<!-- Start of picture text -->
1.   2. Run/Debug Configurations<br>CandidatApplication Add New Configuration<br>Attach to Node.js/Chrome<br>Edit Configurations... Compose Preview<br>Compound<br>Current File > Cucumber Java<br>Database Script<br>Docker<br>Run Configurations<br>Docker Image<br>CandidatApplication Docker-compose<br>Dockerfile<br>Gradle<br>Grunt.js<br>Gulp.js<br><!-- End of picture text -->

- ii. Nommer cette configuration, donner un nom à l’image docker à générer ( **demo** dans notre cas), puis décocher l’option « **Run built image** » afin de ne pas exécuter automatiquement cette image et donc empêcher la génération d’une instance docker (container) : 

3 



<!-- Start of picture text -->
Run/Debug Configurations ×<br>+ 白4↓2<br>Docker Name: DockerConfig Allow parallel run Store as project file<br>DockerConfig<br>Spring Boot Server: Docker<br>Build Modify optionsAlt+M<br>Dockerfile: Dockerfile Add Run Optid<br>Context folder<br>Image tag: demo Build args --build-arg<br>Build options<br> Before launch Enable BuildKit (experiment<br>+ RunRun built image<br>Randomly publish all expos<br>There are no tasks to run before launch Bind ports -p<br>Entrypoint<br>Command<br>Bind mounts -V<br>Show this pageActivate tool window Environment variables -e<br>Run options<br>Attach to container<br>Command preview<br>Edit configuration templates... Show command preview<br>Run built image<br>? OK Cancel Apply<br><!-- End of picture text -->

- iii. Le résultat de l’exécution sera comme suit : 



<!-- Start of picture text -->
Build Log Dashboard<br>Step 1/4 : FROM openjdk:17<br>---> 5e28ba2b4cdb<br>Step 2/4 : EXPOSE 8080<br>---> Running in 545cca4409d1<br>Removing intermediate container 545cca4409d1<br>---> d88ebd184a89<br>Step 3/4 : ADD target/Candidat-0.0.1-SNAPSHOT.jar Candidat.jar<br>---> a8bca84a7d2e<br>Step 4/4 : ENTRYPOINT ["java","-jar", "Candidat.jar"]<br>---> Running in 6670015fa272<br>Removing intermediate container 6670015fa272<br>---> 9f77481af8bb<br>Successfully built 9f77481af8bb<br>Successfully tagged demo:latest<br>demo Dockerfile: Dockerfile'has been deployed successfully.<br><!-- End of picture text -->

###### iv. Vérifier la création de l’image sur **Docker desktop** ➔ **Images** ➔ **Local :** 



<!-- Start of picture text -->
Docker Desktop Update to latest O Search for images, containers, volumes, extensions and more... Ctrl+K # à inesmjd  □<br>Containers ImagesGive feedback<br>Images Local Hub Artifactory EARLY ACCESS<br>Volumes<br>Dev Environments BETA<br>1.07 GB / 3.49 GB in use 18 images Last refresh: 32 minutes agoC<br>Docker Scout<br>QSearch 三 III<br>Learning center<br>Extensions 00* □ Name Tag Status Created Size Actions<br>demo<br>Add Extensions □ 9f77481af8bb latest Unused 2 seconds agc 534.16 MB 1<br><!-- End of picture text -->

4 

###### **d. Dockerisation (conteneurisation) locale à travers Docker Desktop :** 

i. Vous pouvez utiliser le terminal pour générer l’image en se pointant sur le répertoire qui contient le fichier Dockerfile, puis taper cette commande. 

**docker run -p 8083 :8080  --name demoContainer demo** 

- **8083** : le port de conteneurisation sur lequel l’application s’exécutera sur docker 

- **8080** : le port d’exécution de l’application local 

- **demoContainer** : le nom de l’instance exécutable (container) à générer et qui va être 

   - exécutée sur le port 8083 

- **demo** : le nom de l’image docker créé dans l’étape précédente 

La ligne suivante sera ajoutée sous **Docker desktop** ➔ **Containers** 

□ 



<!-- Start of picture text -->
e0de6b40ae6e LAIu (4Vν) nhn cinnl¬<br>demoContainer<br>cddf0131f7da demo Running 0.3% 8083:8080 http://localhost:8083<br><!-- End of picture text -->

En cliquant maintenant sur le lien ci-dessus « **8083 :8080** » vous allez être redirigé vers la page web suivante : 



<!-- Start of picture text -->
C localhost:8083<br>"_links": {<br>"candidats": {<br>"href":""http://localhost:8083/candidats{?page,size,sort*}",<br>"templated": true<br>1２3456789 "profile":<br>"href":"http://localhost:8083/profile"<br>10<br>11<br><!-- End of picture text -->

Il suffit d’ajouter le path **/** **<mark>candidats</mark>** à la fin de cet URL afin d’afficher la liste des candidats : 

5 



<!-- Start of picture text -->
localhost:8083/candidats<br>{<br>_embedded" :<br>'candidats":<br>"Mariem".<br>"m. "ma@esprit.tn"<br>"http://1ocalhost:8083/candidats/1"<br>http://1ocalhost:8083/candidats/1"<br>}<br>"sa@esprit.tn"<br>"http://1ocalhost:8083/candidats/2"<br>} http://localhost:8083/candidats/2"<br>123456789 1 02 1 34 1 56189 2 04 2 567 23 14 3 56738 "Mohamed"<br>"mo@esprit.tn",<br>"http://1ocalhost:8083/candidats/3"<br>3940 }candidat":http://1ocalhost:8083/candidats/3"<br>41 }<br>42<br>43<br>44 'Maroua<br>45 prenom<br>4647 emaillinks" "maroua@esprit.tn",<br>48<br>49 "http://1ocalhost:8083/candidats/4"<br>50<br>5253 }candidat" http://localhost:8083/candidats/4"<br>545 { {<br>56 1<br><!-- End of picture text -->

Tous les autres ressources REST sont maintenant accessibles à partir de cette instance Docker via le port **8083** . 

ii. On peut utiliser aussi l’outil Docker desktop : 

**Docker desktop** ➔ **Images** ➔ **Local** ➔ cliquer sur l’action **run** devant l’image docker 

« demo » déjà créée afin de l’exécuter. 

Fixer maintenant les paramètres de conteneurisation tel que le nom de l’instance à créer et le port d’exécution sur docker : 

6 



<!-- Start of picture text -->
Run a new container<br>demo2:latest<br>Optional settings<br>Container name<br>demoContainer<br>A random name is generated if you do not provide one.<br>Ports<br>Enter "0" to assign randomly generated host ports.<br>Host port<br>8083 :8080/tcp<br>Volumes<br>Host path Container path +<br>Environment variables<br>Variable Value +<br>Cancel Run<br><!-- End of picture text -->

Et l’instance exécutable (container) « **demoContainer »** sera générée et exécutée sous le port 8083. 

#### **Partie II : Dockerisation avec docker Hub** 

Dans cette partie nous allons voir comment partager une image sur docker hub, et comment utiliser l’outil KillerCoda pour la tester en ligne. 

Afin de se connecter au « **docker hub** », lancer docker desktop puis cliquer sur le lien « **hub** » , par la suite cliquer sur « **sign in** », puis taper vos coordonnées (Username + Password). 

7 



<!-- Start of picture text -->
docker desktop Q Search for images, containers, volumes... Ctrl+K è # Sign in X<br>Containers Images Give feedback G<br>Images<br>Local Hub<br>Volumes<br>Builds<br>Docker Scout Not connected<br>Extensions<br>You can do more when you connect to Hub<br>Store and backup your images remotely<br>Collaborate with your team<br>Unlock vulnerability scanning for greater security<br>✓Connect for free<br>Sign in<br>Activer Windows<br>Accédez aux paramètres pour activer Windows.<br>日 RAM 1.42 GB CPU 0.13% BETA >_ Terminal① New version available C<br>Si la connexion est établie, il faut avoir cette fenêtre :<br>Docker Desktop Update to latest Search for images, containers, volumes, Ctrl+K à inesmjd  □<br>ImagesGive feedback<br>Local Hub Artifactory EARLY ACCESS<br>inesmjd 4 QSearch View vulnerability dashboard<br>Tags os Vulnerabilities Last pushed Size<br>inesmjd/candidat twin4.01 QInactive 2 days ago 264.49 M<br>sae8.1 0 QInactive 2 days ago 264.49 M<br>1X3<br>2.5 QInactive 4 days ago 308.45 M<br>See more<br>inesmjd/job 1.0 QInactive 5 months ago 312.73 M<br>inesmjd/eureka latest QInactive 1 year ago 278.39 M<br><!-- End of picture text -->

Maintenant vous allez pousser ( **push** ) une image docker locale vers votre **Docker hub** . 

L’image qu’on va utiliser pour cette étape est appelée « **demo** » (même image qu’on a utilisé dans la première partie en local). 

8 



<!-- Start of picture text -->
docker desktop Q Search for images, containers, volumes.. Ctrl+K 章 :::<br>Containers ImagesGive feedback<br>Images<br>Local Hub<br>Volumes<br>Bplids 590.32 MB / 0 Bytes in use 1 images Last refresh: 27 minutes ago<br>Docker Scout<br>Extensions QSearch 三 00<br>Name Tag Status Created Size Actions<br>demo<br>fe853745d51a latest In use 1 month ago 590.32 MB 白<br>Activer Windows<br>Accédez aux paramétres pour acthowdbem<br>RAM 2.20 GB CPU 0.19% BETA_ Terminal New version avallable<br><!-- End of picture text -->

Assurer vous que vous êtes connecté sur **Docker hub** . Pour vérifier vous pouvez utiliser un terminal cmd en tapant la commande « **docker login** ». 



<!-- Start of picture text -->
Administrateur: C:\Windows) □<br>C:\Users\Mohamed Amine\Downloads\CandidatProject (2)\CandidatProject>docker login<br>Authenticating with existing credentials...<br>Login Succeeded<br>C:\Users\Mohamed Amine\Downloads\CandidatProject (2)\CandidatProject><br>Maintenant pour envoyer l’image sur le compte  docker hub  tapez la commande :<br>docker push demo<br>Administrateur: C:\Windows) × 十 □ ×<br>C:\Users\Mohamed Amine\Downloads\CandidatProject (2)\CandidatProject>docker login<br>Authenticating with existing credentials...<br>Login Succeeded<br>C:\Users\Mohamed Amine\Downloads\CandidatProject (2)\CandidatProject>docker push demo<br>Using default tag: latest<br>The push refers to repository [docker.io/library/demo]<br>88ea280d9ddd: Pushed<br>6b5aaff44254:Pushed<br>6b5aaff44254: Pushing 133MB/209.2MB<br>53a0b163e995:Pushed<br>9b55156abf26:Pushed<br>9b55156abf26: Pushing ] 130.5MB/152MB<br>293d5db30c9f:Pushed<br>9c742cd6c7a5:Pushed<br>1.0.0: digest: sha256:8a72576cd88c896ce3e219ce7d5a6ddb6f5abea2ed49561d8ab71e55cffef8bc size: 2007<br><!-- End of picture text -->

**<u>En cas où vous recevrez un message d’erreur</u>** , c’est que vous devez « taguer » votre image avant de la pousser « push » sur docker hub : 

9 

###### **i. Taguer l’image docker générée :** 

Le tagging est une étape importante pour pousser une image vers Docker Hub. Il permet d'identifier l'image et de spécifier où elle doit être stockée dans Docker Hub. 

Lancer la commande suivante pour faire le push de votre image vers un repository sous votre espace docker Hub : 

###### <mark>docker tag <image_ name> <username>/<repository_name>:<tag></mark> 

où : 

- **<image_name>** : le nom de l’image Docker 

- **<username>** : Votre nom d'utilisateur Docker Hub 

- **<repository_name>** : Le nom du dépôt sur Docker Hub, qui peut avoir généralement e même nom de l’image docker 

- **<tag>** : Le tag que vous voulez donner à l'image (ex. latest ou v1.0.0, etc). 

Dans notre cas, la commande à passer est la suivante : 

**docker tag demo inesmjd/demo:v1.0** 

##### **ii. Pousser l’image taguée vers le docker hub :** 

Une fois l'image correctement taguée, vous pouvez la pousser vers Docker Hub avec la commande suivante : 

###### <mark>docker push <username>/<repository_name>:<tag></mark> 

Dans notre cas, on lancera la commande suivante : 

**docker push inesmjd/demo:v1.0** 

Docker va commencer à envoyer ( **push** ) votre image vers Docker Hub. NB : Cela peut prendre un certain temps en fonction de la taille de l'image et de votre connexion Internet. 

L’image est maintenant sur « **docker hub** » : 

10 

###### Images Give feedback 



<!-- Start of picture text -->
Local Hub Artifactory EARLY ACCESS<br>inesmjd Q Search View vulnerability dashboard<br>Last<br>Tags os Vulnerabilities Size<br>pushed<br>inesmjd/jobms latest Inactive 1 year ago 296.22 MB<br>inesmjd/demo2 latest Inactive 2 years ago 299.26 MB<br>inesmjd/demo latest Inactive 2 years ago 299.26 MB<br>v1.0 QInactive 2 years ago 299.26 MB<br><!-- End of picture text -->

##### **iii. Télécharger (pull) l’image docker Hub vers une plateforme cloud : KillerCoda** 

Pour tester l’image dans une machine distante, on va utiliser la plateforme cloud « **KillerCoda** ». 

- Cliquer sur l’adresse <u>KillerCoda</u> pour accéder à la plateforme, puis accéder à **Playgrounds** → **Ubuntu** . 

- On obtient un terminal Linux Docker prêt à l’emploi . 



<!-- Start of picture text -->
← C 0https://killercoda.com/playgrounds/scenario/ubuntu aQ☆ Mettre à jour …… Conversation<br>KLLRCODΛ Editor Tab1 + 60m G 三<br>root@ubuntu:~$<br>Ubuntu 24.04<br>This playground is just plain Ubuntu.<br><!-- End of picture text -->

**<u>NB :</u>** Chaque instance de session dure 1h (60m comme affiché en haut à droite) 

Dans KillerCoda, **on est dans une machine distante (cloud), qui n’a PAS accès aux images locales.** 

Notre image <mark>inesmjd/demo :v1.1</mark> est dans le cloud (Docker Hub), elle peut être accessible depuis KillerCoda via la commande **<mark>docker pull <username>/<repository_name>:<tag></mark>** comme suit : 

11 

KLLRCODΛ Editor Tab1 + root@ubuntu:~$ docker pul1 inesmjd/demo:v1.0 v1.0: Pulling fram inesmjd/demo Ubuntu 24.04 38a980f2cc8a: Pul1 complete de849f1cfbe6: Pull complete a7203ca35e75: Pull complete adc9ef8bb4fa: Pull complete Digest: sha256:a258280fc64ffa7f0f2e8bde4a3d07f978707fdb805396c671c0f84a7ca68987 Status: Downloaded newer image for inesmjd/demo:v1.0 docker.io/inesmjd/demo:v1.0 

#####  L’image est maintenant **récupérée depuis Docker Hub vers KillerCoda** 

**NB :** Pour vérifier que l’image a été téléchargée sur l’environnement du test « KillerCoda» tapez : **<mark>docker image ls</mark> ou** **<mark>docker images</mark>** 

##### iv. **Démarrer l’image téléchargée : démarrer un container cloud** 

On va lancer l’exécution de l’image récupérée via la commande **<mark>docker run -d -p 8082:8080 --name candidat1 inesmjd/demo:v1.0</mark>** 

root@ubuntu:~$ docker run -d -p 8082:8080 --name candidat1 inesmjd/demo:v1.0 fcb8607d5bc78ff29696e2a3ce25b059585d13904c5663a7e628674c079cc16d root@ubuntu:~$ docker ps CONTAINER ID IMAGE COMMAND CREATED STATUS PORTS NAMES fcb8607d5bc7 inesmjd/demo:v1.0 "java -jar Candidat." 10 seconds ago Up 9 seconds (0.0.0.0:8082->8080/tcp, [::]:8082->8080/tcp candidat1 root@ubuntu:~$ 

###### **<u>NB</u>** : 

- **votreRepository** : est le nom du repository dans docker hub. 

- **image** : est le nom de l’image sur docker hub. 

- **version** : est la version de l’image dans docker hub. 

- Le container généré « **candidat1** » n’est pas accessible en localhost sur notre machine, mais il est accessible dans le réseau de la machine cloud (KillerCoda). 

**NB :** Pour vérifier que le container a été démarré sur l’environnement du test « KillerCoda» tapez : **<mark>docker ps</mark> ou** **<mark>docker ps  -a</mark>** 

##### **v. Tester le micro-service à partir de l’instance docker-hub démarrée** 

En fin pour tester l’exécution du micro-service candidat à partir de l’instance docker-hub : 

12 

###### ❖ **Afficher le résultat en terminal de KillerCoda :** 

Utiliser la commande **<mark>curl http://localhost:8082/candidats</mark>** pour afficher la liste des candidats dans le terminal de killercoda en format JSON : 

root@ubuntu:~$ docker ps CONTAINER ID IMAGE COMMAND CREATED STATUS PORTS fcb8607d5bc7 inesmjd/demo:v1.0 "java -jar Candidat.." 10 seconds ago Up 9 seconds 0.0.0.0:8082->8080/tcp, root@ubuntu:~$^C root@ubuntu:~$ curl http://localhost:8082/candidats embedded" "candidats" : [ { "nom": "Mariem", "prenom" : "Ch" "email" : "ma@esprit.tn" _links" : { "self" :{ "href" "http://1ocalhost:8082/candidats/1" "candidat" 1 "href" "http://1ocalhost:8082/candidats/1" 2 "nom" "Sarra", "prenom" : "ab" "email" : "sa@esprit.tn" _links" : { "self" : "href" "http://1ocalhost:8082/candidats/2" "candidat" "href" "http://1ocalhost:8082/candidats/2" 2 "nom" "Mohamed", "prenom" : "ba" "email" : "mo@esprit.tn" 

NB : “localhost” fait référence ici à la machine cloud et non à notre ordinateur. 

- ❖ **Exposer les ports via l’interface (Traffic/Ports) :** 

   - Cliquer sur le menu (Haut droit), puis choisir **Traffic / Ports** : 



<!-- Start of picture text -->
LRCODΛ Editor Tab 1 + 3m G<br>New Terminal Window<br>'email "ma@esprit.tn'<br>Ubuntu links'"self" New Editor Window<br>24.04 "http://1ocalhost:8082/candidats/1"<br>Traffic / Ports<br>'candidat" : {<br>"http://1ocalhost:8082/candidats/1" Font Size: 1 2 3 4 5 6 7 8<br>Help / Support<br>"nom'<br>This playground 'prenom" .<br>is just plain 'email"links" "sa@esprit.tn", Exit Scenario<br>"self"<br><!-- End of picture text -->

13 

- Indiquer le port du container à tester via **Custom port** . Le port **8082** a été choisi comme port d’exposition de l’application container sur le cloud. Cliquer ensuite sur Access. 

## Traffic Port Accessor 

Access HTTP services which run in your environment 



<!-- Start of picture text -->
The services need to run on all interfaces (like 0. 0. 0. 0) and not just localhost<br>Host 1<br>Common Ports Custom Ports<br>80 8080 8082 Access<br><!-- End of picture text -->

- Le micro-service candidat sera affiché.  Ajouter **<mark>/candidats</mark>** à l’adresse web pour voir la liste des candidats 

http://ip172-18-0-49-crlsjtqim2rg0090j950-8082.direct.labs.play-with-docker.com/ **<mark>candidats</mark>** 



<!-- Start of picture text -->
← C https://f9679344c259-10-244-6-168082spch.r.killercoda.comcandidats<br>Impression automatique<br>_embedded": {<br>"candidats":[<br>"nom": "Mariem",<br>"prenom": "Ch",<br>"email": "ma@esprit.tn",<br>"_links": {<br>"self": {<br>"href": "http://f9679344c259-10-244-6-16-8082.spch.r.killercoda.com/candidats/1"<br>"candidat": {<br>"href": "http://f9679344c259-10-244-6-16-8082.spch.r.killercoda.com/candidats/1"<br>{<br>"nom": "Sarra",<br>"prenom": "ab",<br>"email": "sa@esprit.tn",<br>"_links":<br>"self": {<br>"href": "http://f9679344c259-10-244-6-16-8082.spch.r.killercoda.com/candidats/2"<br>"candidat": {<br>"href": "http://f9679344c259-10-244-6-16-8082.spch.r.killercoda.com/candidats/2"<br>}<br>"nom": "Mohamed",<br>"prenom": "ba",<br>"email": "mo@esprit.tn",<br>" links": {<br><!-- End of picture text -->

14 

Pour chercher un candidat par id ajouter l’identifiant du candidat à la fin de l’URL : 

←→ C 0 https://f9679344c259-10-244-6-16-8082spch.r.killercoda.com/candidat Impression automatique 

- "nom" "Mariem" 

- 'prenom" 'email" "ma@esprit.tn", 

- _links" "self" 

- "href" "http://f9679344c259-10-244-6-16-8082.spch.r.ki1lercoda.com/candidats/1" 

- "candidat" : { "href": "http://f9679344c259-10-244-6-16-8082.spch.r.ki1lercoda.com/candidats/1" 

{ 

} 

15 

