Se former autrement esprit HONORIS UNITED UNIVERSITIES 

#### Année Universitaire : 2026-2027 

### **Applications Web Distribuées** 

# **Sécurisation d’une API Gateway** **<u>avec Keycloak</u>** 

#### **Objectif** 

- Assurer la sécurité d’une API Gatewaye en utilisant Auth2.0. 

- Assurer la sécurité de l’accès vers l’ensemble des microservices. 

#### **Principe de fonctionnement** 

Lors de l'accès aux Microservices à travers le Gateway, celle-ci va renvoyer automatiquement l'utilisateur vers Keycloak pour récupérer un Token. Keycloak authentifiera l'utilisateur si besoin, puis renverra des informations sur l'utilisateur et le fameux Token à notre Viewer. Ce Token sera ensuite utilisé pour l’accès vers le microservice en question. 



<!-- Start of picture text -->
KEYCLOAK<br>Gestion des identités & accès<br>localhost:8080<br>Authentification<br>(OAuth2 / OpenID Connect)<br>Validation token / JWT<br>MICROSERVICES<br>CLIENT CANDIDAT MS<br>Service métier DB<br>localhost:xxxx Candidat<br>HTP / HTPSRequêtes API GATEWAY RequêtesForward<br>localhost:8090<br>Application Web / Mobile JOB MS<br>DB<br>Client test Service métierlocalhost:xxxx Job<br>Enregistrement<br>des services<br>Enregistrement<br>des services<br>EUREKA SERVER<br>Service Discovery<br>localhost:8761<br><!-- End of picture text -->

#### **Les étapes à suivre** 

**1.** Créer un realm « **JobBoardKeycloack »** 

2. Créer un client **gateway** 

   - clientID : gateway (nom de l’application Microservice Gateway) 

   - RootURL, HomeURL et AdminURL : <u>http://localhost:8093</u> (Port du Gateway) 

1 

- Vérifier la configuration ajoutée selon la figure ci-dessous : 



<!-- Start of picture text -->
KEYCLOAK<br>Job_Board_RealmCurrent realm<br>Capability config Jump to section<br>Manage realms Client authentication<br>General settings<br>Manage Authorization⑦ Off Access settings<br>Clients<br>Authentication flow Standard flow Direct access grants<br>Capability config<br>Client scopes<br>Implicit flow ✓Service accounts roles<br>Realm roles Login settings<br>Standard Token Exchange<br>Users<br>OAuth 2.0 Device Authorization Grant Logout settings<br>Groups OIDC CIBA Grant<br>Sessions<br>Events PKCE Method ⑦ Choose...<br><!-- End of picture text -->

3. Dans le fichier pom.xml de votre projet Gateway, ajouter le contenu suivant : 

```
<dependency>
   <groupId>org.springframework.boot</groupId>
   <artifactId>spring-boot-starter-webflux</artifactId>
</dependency>
<dependency>
   <groupId>org.springframework.boot</groupId>
   <artifactId>spring-boot-starter-security-oauth2-resource-server</
   artifactId>
</dependency>
<dependency>
   <groupId>org.springframework.boot</groupId>
   <artifactId>spring-boot-starter-security</artifactId>
</dependency>
```

###### **NB :** 

L’API Gateway joue le rôle d’un OAuth2 Resource Server : elle valide les tokens JWT émis par Keycloak avant d’autoriser l’accès aux microservices. Avec Spring Boot 4, utiliser la dépendance spring-boot-starter-security-oauth2-resource-server pour vérifier notamment la signature, l’émetteur et l’expiration des tokens. 

###### 4. Sous le projet Gateway, ajouter la classe **SecurityConfig** 

```
import org.springframework.context.annotation.*;
import org.springframework.security.config.Customizer;
import
org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;
```

2 

```
@Configuration
@EnableWebFluxSecurity
 public class SecurityConfig {
  @Bean
  public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity
  serverHttpSecurity)
{
        return serverHttpSecurity.csrf(ServerHttpSecurity.CsrfSpec::disable)
                .authorizeExchange(exchange -> exchange.pathMatchers("/eureka/**")
                        .permitAll()
                        .anyExchange().authenticated()
                ).oauth2ResourceServer((oauth) -> oauth
                        .jwt(Customizer.withDefaults()))
                .build();
    }
}
```

###### 5. Dans le fichier **application.properties** , ajouter la propriété suivante : 

```
spring.security.oauth2.resourceserver.jwt.issuer-uri=
http://localhost:8089/realms/JobBoardKeycloack
```

spring.application.name=gateway server.port=8093 

# eureka registration eureka.client.service-url.defaultZone=http://localhost:8761/eureka/ eureka.client.register-with-eureka=true 

spring.security.oauth2.resourceserver.jwt.issuer-uri=http://localhost:8080/realms/JobBoardKeycloack 

###### 6. Maintenant, nous allons tester l’accès sécurisé vers le MS de G. Candidats. Exécuter les projets : 

1. Eureka 

2. Candidat 

3. Gateway 

3 

7. Accéder au serveur eureka pour vérifier l’enregistrement du Gateway et Candidat: 

← ← C localhost:8761 

## 明Q 

目Gmail Yue MapsAdobe Acrobat 

# spring Eureka 

##### System Status 

Environment test Current time Data center default Uptime Lease expiration enabled Renews threshold Renews (last min) 

#### DS Replicas 

localhost 

###### Instances currently registered with Eureka 

|Application|AMIs|Availability Zones|Status|
|---|---|---|---|
|CANDIDAT-SERVICE<br>GATEWAY|n/a(1)<br>n/a(1)|<br>(1)<br>(1)|UP(1) - host.docker.internal:candidat-service:8088<br>UP(1) - host.docker.internal:Gateway:8093|



8. Accès au micro-service candidat via Gateway 

### **Accès Sans** **<u>la clé de sécurité</u>** 

GET http://localhost:8093/candidats Send Params Authorization Headers (7) Body Scripts Settings Cookies Query Params Key Value Description 000Bulk Edit Key Value Description Body<sup>Cookies Headers (9) Test Results</sup> ① 401 Unauthorized 10 ms274 B 000 

###### **NB :** 

- **8093** : est le port de l’API Gateway 

- **/candidats** : Le path d’accès au MS de Candidat 

4 

### **Génération de la clé de sécurité** 

Sur postman, nous allons générer un token à travers Keycloak 

- Veuillez choisir Authorization-> OAuth 2.0 



<!-- Start of picture text -->
o Veuillez configurer un nouveau token<br>GET localhost:8093/ Send<br>Params Authorization Headers (6) Body Pre-request Script Tests Settings Cookies<br>Share token<br>Type OAuth 2.0 Sharing this token will allow anyone with access to this request to view and use it.<br>The authorization data will be automatically Configure New Token<br>generated when you send the request. Configuration Options Advanced Options<br>Learn more about authorization<br>Add authorization Request Hea... Token Name keycloakToken<br>data to<br>Grant Type Client Credentials<br>Access Token URL ① http://localhost:8080/realms/JobBoardKeyc<br>Client ID ①<br>gateway<br>Client Secret ① fRnY5s71GBqMtCkBwNVSmBUIMpxHKyFw<br>Scope ① openid offline_access<br>Client Authentication Send as Basic Auth header<br>Clear cookies<br>Get New Access Token<br><!-- End of picture text -->

Comme le montre la figure ci-dessus : 

- **Token Name** : veuillez choisir KeycloakToken 

- **Grant type** : Client Credentials 

- **Access Token URL** : Pour récupérer cette valeur à partir de l’interface de Keycloak : **Realm Settings**  **General**  **Endpoints** , puis cliquer sur le lien « OpenID EndPoint Configuration **»** . Récupérer ensuite la valeur de " **token_endpoint** " : 

{"issuer":"http://localhost:8080/realms/JobBoardKeycloack","authorization_endpoint":"http://localhost:8080/realms/JobBoardKeycloack/protocol/openidconnect/auth","token_endpoint"."http://localhost:8080/realms/JobBoardKeycloack/protocol/openidconnect/token","introspection_endpoint":"http://localhost:8080/realms/JobBoardKeycloack/protocol/openid- 



<!-- Start of picture text -->
o Client ID  : la valeur Client ID spécifiée dans Keycloak<br>KEYCLOAK<br>Clients > Client details<br>JobBoardKeycloack<br>gateway OpenlD Connect Enabled<br>Manage Clients are applications and services that can request authentication of a user.<br>Clients<br>Settings Keys Credentials Roles Client scopes Service accounts roles Sessions Advanced<br>Client scopes<br>Realm roles General settings Jump to section<br>Users<br>Client ID ⑦ gateway General settings<br>Groups<br><!-- End of picture text -->

5 

###### `o` **Client secret** : 

###### Au niveau du Client « gateway » : 



<!-- Start of picture text -->
 Choisir l’option  Credentials  afin de récupérer la valeur « Client Secret »<br>Clients > Client details<br>JobBoardKeycloack<br>gateway OpenlD Connect Enabled<br>Manage Clients are applications and services that can request authentication of a user.<br>Clients<br>Settings Keys Credentials Roles Client scopes Service accounts roles Sessions Advanced<br>Client scopes<br>Realm roles<br>Users Client Authenticator Client Id and Secret<br>Groups<br>Sessions Save<br>Events<br>Configure Client Secret ④ Regenerate<br>o Scope : laisser vide pour ce test Client Credentials. Seul un Access Token est<br>nécessaire ; ce flux ne garantit pas l’obtention d’un ID Token ni d’un Refresh<br>Token.<br>o Client Authentication  : Send a Basic Auth header<br>o Cliquer sur Get New Access Token. Vous pouvez voir la Valeur de token générée.<br>localhost:8093/ Save<br>et-80931 Send<br>MANAGE ACCESS TOKENS ×<br>Cookies<br>All Tokens Delete Token Details Use Token<br>keycloakToken<br>keycloakToken Token Name keycloakToken<br>keycloakToken Access Token eyJhbGciOiJSUzI1NilsInR5cCIgOiAiSIdUliwia2IkliA6ICJNTWxMcDc<br>4VURQM0tsczcyWmg1TjVxYUtYalVEb1Rzb2NrbWxHcmg2cU0wln<br>keycloakToken 0.eyJleHAiOjE3MjkyNDc1MDcslmlhdCI6MTcyOTI0NzlwNywianRplj<br>oiZWM3Y2U0MTItZjAzMC00OWQxLWEyZDQtNzJIMTM2MDJhMDI<br>keycloakToken wliwiaXNzljoiaHR0cDovL2xvY2FsaG9zdDo4MDgwL3JIYWxtcy9Kb<br>keyctoakToken 2JCb2FyZEtleWNsb2FjaylslmF1ZCI6ImFjY291bnQiLCJzdWliOilzYm<br>ZjMzc4My1IYzk5LTQwMWMtYmI5OC0xMGRiNWI5ODQzYzEiLCJ0e lobBoardKeyc.<br>keycloakToken XAiOiJCZWFyZXliLCJhenAiOiJnYXRId2F5liwiYWNyljoiMSIsImFsbG<br>keycloakToken SwicmVhbG1fYWNjZXNzljp7InJvbGVzljpblmRIZmF1bHQtcm9sZXM<br>tam9iYm9hcmRrZXIjbG9hY2siLCJvZmZsaW5IX2FjY2VzcyIsInVtYV9<br>keycloakToken hdXRob3JpemF0aW9ul19LCJyZXNvdXJjZV9hY2NIc3MiOnsiYWNj JIMpxHKyFw<br>b3VudCI6eyJyb2xlcyl6WyJtYW5hZ2UtYWNjb3VudCIsIm1hbmFnZS<br>keycloakToken 1hY2NvdW50LWxpbmtzliwidmlldy1wcm9maWxII19fSwic2NvcGUiO<br>Client Authentication Send as Basic Auth header<br>Clear cookies①<br>Get New Access Token<br><!-- End of picture text -->

6 

###### `o` Tester l’accès vers le Microservice Candidat comme suit : 



<!-- Start of picture text -->
localhost:8093/candidats Save <1><br>GET localhost:8093/candidats Send 吧<br>Params Authorization Headers (7) Body Pre-request Script Tests Settings Cookies<br>This token is only available to you. Sync the token to let collaborators on this request use it.<br>Type OAuth 2.0<br>Token keycloakToken<br>The authorization data will be automatically<br>generated when you send the request. Use Token Type Access token<br>Learn more about authorization<br>Add authorization Request Hea... V ev.JhbGciOiJSUzI1NilsInR5cCIgOiAiSIdUliwla<br>data to 2IkliA6ICJNTWxMcDc4VURQM0tsczcyWmg1<br>TjVxYUtYalVEb1Rzb2NrbWxHcmg2cU0wln0.<br>Header Prefix  eyJleHAiOjE3MjkyNDQ0MTkslmlhdCI6MTcy<br>OTI0NDExOSwianRpljoiM2ZmYTdkOWMtOW<br>Q0Mi00YjQ2LThkNmltYWJiYmUyMmM0NGVj<br>Auto-refresh token liwiaXNzljoiaHR0cDovL2xvY2FsaG9zdDo4M<br>Your expired token will be auto-refreshed before ser DgwL3JIYWxtcy9Kb2JCb2FyZEtleWNsh2Fja<br>ylslmF1ZCI6lmFjY201bnQiLOJzdWiOilzYmZj<br>Body Cookies Headers (10)Test Results Status: 200 OK me: 31 ms Size: 565 B Save Response<br>Pretty Raw Preview Visualize NOSI<br>1<br>2 {<br>3 "1d": 1,<br>4 "nom": "Mariem",<br>5 "prenom": "Ch",<br>6 "email": "ma@esprit.tn"<br>7 3,<br>8 {<br>6 "id": 2,<br>10 "nom": "Sarra",<br>11 "prenom": "ab",<br><!-- End of picture text -->

7 

