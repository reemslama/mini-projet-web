Année Universitaire : 2026-2027 **Applications Web Distribuées** Se former autrement esprit 

HONORIS UNITED UNIVERSITIES 

# **Sécurisation d’un microservice** **<u>en utilisant « Keycloack »</u>** 

### **Objectif** 

- Intégrer l’aspect sécurité dans l’architecture Microservices en utilisant le serveur d’authentification Keycloack qui fait su SAML ou openconnectID 

- Assurer la sécurisation d’un microservice en utilisant Auth2.0. 

- Autoriser l’exécution des méthodes par des clients sur leurs rôles 

### **Principe de fonctionnement** 

Lors de l'accès à l'application, celle-ci va renvoyer automatiquement l'utilisateur vers Keycloak pour récupérer un Token. Keycloak authentifiera l'utilisateur si besoin, puis renverra des informations sur l'utilisateur et le fameux Token à notre Viewer. Ce Token sera ensuite utilisé pour l’utilisation de Microservice en question. 

##### FLUX D'AUTHENTIFICATION ET D'AUTORISATION 

(OAuth2 / OpenID Connect) 



<!-- Start of picture text -->
3. Serveur d'autorisation<br>(Authorization Server)<br>1. Utilisateur (Resource Owner) 2. Client<br>Demande d'accès Obtention des<br>Client<br>autorisations Keycloak<br>Utilisateur Client<br>(Service 1)<br>Retour des autorisations<br>(Token d'accès) Serveur<br>d'autorisation<br>Requête avec le token<br>vers le service<br>4. Resource Server<br>Réponse /<br>Accès autorisé<br>Vérification du token<br>(validation)<br>Ressource Utilisateur<br>(Service 2)<br><!-- End of picture text -->

### **Les étapes à suivre** 

Création des clients, des users et attribution des rôles 

1 

1. Créer un client **« candidat-service »** 

   - Pour le client crée, veuillez vérifier cette configuration 

2 



<!-- Start of picture text -->
Capability config<br>Client authentication On<br>Authorization H<br>Authentication flow Standard flow Direct access grants<br>Implicit flow Service accounts roles<br>Standard Token Exchange<br>OAuth 2.0 Device Authorization Grant<br>OIDC CIBA Grant<br><!-- End of picture text -->

- <mark>Veuillez noter que</mark> : 

- **<mark>Direct Access Grants</mark> :** permet à l’utilisateur final d’obtenir directement un jeton en envoyant son nom d’utilisateur et mot de passe à Keycloak. 

- **<mark>Standard flow</mark> :** C’est le flow standard Authorization Code Flow, utilisé pour les applications **web** ou **SPA** (Single Page Applications). C’est le flow où : 

   - L’utilisateur est redirigé vers la page de login Keycloak. 

   - Il s’authentifie. 

   - Keycloak redirige ensuite ton app avec un “code d’autorisation”. 

- **<mark>Service Accounts roles</mark>** , c’est le flow Client Credentials. Il permet à une application ellemême (un client) d’obtenir un jeton sans passer par un utilisateur. 

   - Dans l’option Roles, créer deux rôles : user et admin 

#### candidat-serviceOpenID Connect 



<!-- Start of picture text -->
Clients are applications and services that can request authentication of a user.<br>1<br>Settings Keys Credentials Roles Client scopes Service accounts roles Sessions Advanced Events<br>QSearch role by name ← Create role Refresh<br>Role name Composite<br>admin 3 True<br>uma_protection False<br>user 3 False<br><!-- End of picture text -->

2. Veuillez choisir **« Users »** et Créer deux utilisateurs et attribuer deux rôles (admin et user) Ahmed a le rôle admin et Amine a le rôle user 

3 

###### Create user 



<!-- Start of picture text -->
Required user actions Select action<br>Email verified On<br>General<br>Username ahmed<br>Emmail ahmed@gmail.com<br>First name ben ahmed<br>Last name ahmed<br>Groups ⑦ Join Groups<br><!-- End of picture text -->



<!-- Start of picture text -->
Jump to section<br>General<br><!-- End of picture text -->



<!-- Start of picture text -->
×<br><!-- End of picture text -->

- Dans l’option Credentials, veuillez choisir un mot de passe. Ouis, désactiver l’option Temporary. 



<!-- Start of picture text -->
ahmed<br>Details Credentials Role mapping Groups Consents Identity provider links Sessions<br>Set password for ahmed x<br>Type Us<br>Password My<br>……<br>New password confirmation*<br>remporary  Off<br>Save Cancel<br><!-- End of picture text -->

3. Etablir la relation entre users et le client Candidat-service 

   - Veuillez choisir users-> Role Mapping_> Assign Role_> Client Realm. Puis, veuillez choisir comme client ID : candidat-service 

###### Assign Client roles to ahmed 



<!-- Start of picture text -->
Q Search ← Refresh<br>Name Client ID<br>delete-account account<br>manage-account account<br>manage-account-links account<br>manage-consent account<br>view-applications account<br>view-consent account<br>view-groups account<br>view-profile account<br>read-token broker<br>admin candidat-service<br><!-- End of picture text -->



<!-- Start of picture text -->
1- 10<br>Description<br>role_delete-account<br>role_manage-account<br>role_manage-account-links<br>role_manage-consent<br>role_view-applications<br>role_view-consent<br>role_view-groups<br>role_view-profile<br>role_read-token<br><!-- End of picture text -->

4 

4. Configuration Keycloack dans votre Microservice **Candidat** 

   - Dans le fichier pom.xml, veuillez ajouter les dépendances suivantes : 

- `<dependencies>` _`<!-- Web + JPA -->`_ `<dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-web</artifactId> </dependency> <dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-data-jpa</artifactId> </dependency>` _`<!-- Eureka Client -->`_ `<dependency> <groupId>org.springframework.cloud</groupId> <artifactId>spring-cloud-starter-netflix-eurekaclient</artifactId> </dependency>` _`<!-- Base de données -->`_ `<dependency> <groupId>com.h2database</groupId> <artifactId>h2</artifactId> <scope>runtime</scope> </dependency>` _`<!-- Sécurité Spring Boot -->`_ `<dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-security</artifactId> </dependency>` _`<!-- OAuth2 Resource Server (Keycloak) -->`_ `<dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-oauth2-resourceserver</artifactId> </dependency>` _`<!-- OIDC / JWT decoding (nécessaire à Keycloak) -->`_ `<dependency> <groupId>org.springframework.security</groupId> <artifactId>spring-security-oauth2-jose</artifactId> </dependency>` _`<!-- Validation -->`_ `<dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-validation</artifactId> </dependency>` _`<!-- Monitoring -->`_ `<dependency> <groupId>org.springframework.boot</groupId> <artifactId>spring-boot-starter-actuator</artifactId> </dependency>` _`<!-- Lombok (facultatif) -->`_ `<dependency> <groupId>org.projectlombok</groupId> <artifactId>lombok</artifactId>` 

5 

```
      <optional>true</optional>
  </dependency>
  <!-- Tests -->
  <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-test</artifactId>
      <scope>test</scope>
  </dependency>
</dependencies>
```

- Dans le projet Candidat, ajouter la classe **SecurityConfig** 

srca 

## java 

com.esprit.microservice.candidat © Candidat 

CandidatApplication ① CandidatRepository © CandidatRestAPI © CandidatService ©SecurityConfig resources static templates application.properties 

- Dans la classe **SecurityConfig,** veuillez ajouter le code suivant : 

   - `package com.esprit.microservice.candidat;` 

```
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import
org.springframework.security.config.annotation.method.configuration.Ena
bleMethodSecurity;
import
org.springframework.security.config.annotation.web.builders.HttpSecurit
y;
import org.springframework.security.web.SecurityFilterChain;
@Configuration
@EnableMethodSecurity
public class SecurityConfig {
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws
Exception {
        http
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        // Autoriser Swagger et Actuator
                        .requestMatchers( "/actuator/**").permitAll()
                        // Toutes les autres requêtes nécessitent un
token
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 ->
oauth2.jwt(Customizer.withDefaults()));
```

6 

```
        return http.build();
    }
}
```

**<u><mark>NB:</mark></u>** avec un path /actuator, l’accès est limité, nous pourrons accéder au microservice. Mais, nous ne pourrons pas tester les méthodes. 

Dans le fichier application.properties, ajouter les propriètés suivantes de keycloakn sachant que **Job_Board_Realm** est le realm crée : 

spring.application.name=candidat-service #spring.cloud.config.import-check.enabled=false #spring.cloud.config.fail-fast=true server.port=8088 # H2 spring.h2.console.enabled=true spring.h2.console.path=/h2 #spring.h2.console.settings.web-allow-others=true # Datasource spring.datasource.username=sa spring.datasource.password= spring.datasource.url=jdbc:h2:mem:testdb spring.datasource.driver-class-name=org.h2.Driver spring.jpa.hibernate.ddl-auto = create spring.jpa.database-platform=org.hibernate.dialect.H2Dialect #eureka register eureka.client.service-url.defaultZone=http://localhost:8761/eureka/ eureka.client.register-with-eureka=true Keycloak realm config spring.security.oauth2.resourceserver.jwt.issuer-uri=http://localhost:8080/realms/Job_Board_Realm spring.security.oauth2.resourceserver.jwt.jwk-set-uri=http://localhost:8080/realms/Job_Board_Realm/protocol/openid-connect/certs 

##### 1.4 Génération de Token via le postman : Nous allons tester la sécurité de MS-Candidat avec Keycloak  Sans clé de sécurité, vous devrez voir le statut Unauthorized 



<!-- Start of picture text -->
← → Home Workspaces  API Network Q Search Postman Ctrl K Invite Upgrade ×<br>My Workspace New Import POST http://localhost:8088 GET http://localhost:8088 用<br>Collections口 + Q http://localhost:8088 Save Share <1><br>> New Collection<br>回  Postman Echo GET http://localhost:8088 Send<br>Environments > springboot Keycloack Demo<br>Params Authorization Headers (8) Body Scripts Settings Cookies<br>Flows Auth Type<br>品 No Auth<br>APIs<br>① No Auth<br>History<br>This request does not use any authorization. ①<br>Body Cookies (1) Headers (15) Test Results  401 Unauthorized147 ms 493 B ·<br>Raw Preview Debug with Al Q �<br><!-- End of picture text -->

©Online Q Find and replace Console 

Runner  Start Proxy Cookies  Vault  Trash  ⑦ 

3 

7 

#####  Génération de clé de sécurité : 

##### **_<mark>NB</mark> :_** **_<mark>par défaut Keycloack contient une API qui permet</mark> de_** **_<mark>créer un token</mark> à_** **_<mark>travers</mark> la_** **_<mark>méthode POST</mark>_** 

- En utilisant postman, dans une nouvelle fenêtre, veuillez ajouter la configuration suivante : 

- Configure New Token 



<!-- Start of picture text -->
Token Name newToken2<br>Grant type Password Credentials<br>Access Token URL  http://localhost:8080/realms/Job_Board_Re<br>Client ID ① candidat-service<br>Client Secret ① e<br>Username ahmed<br>Password<br>Scope ① openid<br>Client Authentication ① Send as Basic Auth header V<br><!-- End of picture text -->

###### > Advanced 

###### Clear cookies ① 

###### Get New Access Token 

Il faut revenir sur keycloack pour récupérer ces détails : 

- Client ID 

- Client secret : veuillez le récupérer depuis l’option Crendentials 

- Username et password sont les données de l’utilisateur définit en tant que admin (ahmed) 

- Pour la valeur du champ Access Token, veuillez suivre les étapes suivantes : 

Realm settings-> cliquer sur la valeur de EndPoints ( **OpenID End Point Configuration** ) et vous allez voir un résultat comme suit, vous devez sélectionner **la valeur de token_endpoint** 

{"issuer":"http://localhost:8080/auth/realms/JobBoardKeycloack","authorization endpoint":"http://localhost:8080/auth/realms/JobBoardKeycloack/protocol/openid- 

connect/auth","'token_endpoint":"http://localhost:8080/auth/realns/JobBoardKeycloack/protocol/openid-connect/token<sup>,"introspection_endpoint":"http://localhost:8080/auth/realms/JobBoardKeycloack/protocol/openid</sup> 

connect/certs","check_session_iframe":"http://localhost:8080/auth/realms/JobBoardKeycloack/protocol/openid-connect/login-status-iframe.htm1","grant_types_supported": 

["authorization_code","implicit","refresh_token","password","client_credentials"],"response_types_supported":["code","none","id_token","token","id_token token","code id_token","code token","code id_token token"],"subject_types_supported":["public","pairwise"],"id_token_signing_alg_values_supported": 

- Maintenant il suffit juste de cliquer sur **Get New Access Token** , vous allez voir que l’Authentification elle est en cours. 



<!-- Start of picture text -->
Get new access token ×<br>Authentication complete<br>This dialog box will automatically close in 5...<br>Proceed<br><!-- End of picture text -->

8 

- Il suffit de cliquer sur Proceed pour voir la valeur de token et vous allez voir un résultat comme suit. Vous pouvez cliquer sur user Token pour tester la relation sécurité et MS. 



<!-- Start of picture text -->
MANAGE ACCESS TOKENS ×<br>All Tokens Delete L Token Details Use Token<br>newToken<br>newToken Token Name newToken2<br>newToken Access Token eyJhbGciOiJSUzI1NilsInR5cCIgOiAiSIdUliwia2IkliA6ICJ3MIIPTzBITGIITOk<br>2OEtiRDIVQmwxNOxOOEJOcUg5ZmVRMHhtVIpKaXhJInO.eyJIeHAiOjE3N<br>newToken jEONTk1MDIsImlhdCI6MTc2MTQ1OTIwMiwianRpljoib25ydHJvOjM5NDBh<br>newToken NmNILWQzMmQtYzM4Yy0zOGE3LWM1YWVjYWE1NTc3YSIsImlzcyI6Im<br>h0dHA6Ly9sb2NhbGhvc3Q6ODA4MC9yZWFsbXMvSm9iX0JvYXJkX1JI<br>newToken YWxtliwiYXVkljpbImdhdGV3YXkiLCJhY2NvdW50IIOsInN1YiI6Ijc2ZDE1Nz<br>AwLTBjNmItNDI1Yi05ZmNhLTFhMWY5YjA5YzIOOCIsInR5cCI6IkJIYXJIcil<br>newToken2 sImF6cCI6ImNhbmRpZGFOLXNIcnZpY2UiLCJzaWQiOiI5MWRINjM5OS1m<br>YzFiLTRjYmUtYWU4ZSOwYzIkNTI2OTMzNGUiLCJhY3liOilxliwiYWxsb3dI<br>newToken2 ZC1vcmInaW5zljpblmhOdHA6Ly9sb2NhbGhvc3Q6ODA4OCJdLCJyZWFs<br>newToken2 bV9hY2NIc3MiOnsicm9sZXMiOIsib2ZmbGluZV9hY2NIc3MiLCJ1bWFfYX<br>V0aG9yaXphdGIvbilsImRIZmF1bHQtcm9sZXMtam9iX2JvYXJkX3JIYWxtII<br><!-- End of picture text -->

- Pour tester vos méthodes, vous devez fixer l’autorisation avec Auth2.0 Params Authorization • Headers (10) Type OAuth 2.0 V 

The authorization data will be automatically generated when you send the request. Learn more about authorization 

Add authorization Request Hea... V data to - Maintenant, nous pouvons tester la méthode GET de notre microservice 



<!-- Start of picture text -->
GET http://localhost:8088/candidats Send 2<br>Params Authorization Headers (9) Body Scripts Settings Cookies<br>Current loken<br>Auth Type Tis sn eb t o soe e  t et s   ee  s t ssit. 0<br>OAuth 2.0<br>Token newToken2<br>The authorization data will be automatically Use Token Type Access token V<br>generated when you send the request. Learn<br>more about OAuth 2.0 authorization.<br>Add authorization Request He... @<br>data to Expires at 7:15 AM today. Refresh<br>Body Cookies (1) Headers (14) Test Results 200 OK 9 ms 672 B 000<br>{} JSON  Preview Visualize 川 Q<br><!-- End of picture text -->



<!-- Start of picture text -->
23 "id": 1,<br>4 "nom": "Mariem",<br>56 "email": "ma@esprit.tn""prenom": "Ch",<br>7 3,<br>86 "1d": 2,<br>10 "nom": "Sarra",<br>11 "prenom": "ab",<br>12 "email": "sa@esprit.tn"<br>13 3.<br>14<br>15 "1d": 3,<br>16 "nom": "Mohamed",<br>17 "prenom": "ba",<br>18 "email": "mo@esprit.tn"<br>3<br><!-- End of picture text -->

9 

