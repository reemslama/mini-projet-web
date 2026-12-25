**Guide : Keycloak en conteneur Docker** 

# **<mark>Étape 1 — Ajouter le conteneur Keycloak</mark>** 

Dans votre `docker-compose.yml` , ajoutez le service suivant à côté de mysql et rabbitmq. Il démarre Keycloak en mode développement et importe le realm au premier lancement. (on peut aussi le configurer coté UI) 

```
docker-compose.yml
  keycloak:
    image: quay.io/keycloak/keycloak:24.0
    container_name: keycloak
    command: ["start-dev", "--import-realm"]
    environment:
      KEYCLOAK_ADMIN: admin
      KEYCLOAK_ADMIN_PASSWORD: admin
      KC_HTTP_ENABLED: "true"
      KC_HOSTNAME_STRICT: "false"
      KC_HEALTH_ENABLED: "true"
    volumes:
      - ./keycloak/realm-export.json:/opt/keycloak/data/import/realm-export.json:ro
    ports:
      - "8080:8080"           # console + endpoints OIDC
    networks: [recrutement-net]
```

Puis déclarez la dépendance dans chaque service métier et la gateway, pour qu'ils démarrent après Keycloak : 

```
    restart: unless-stopped
    depends_on:
      mysql:     { condition: service_healthy }
      rabbitmq:  { condition: service_healthy }
      discovery: { condition: service_healthy }
      keycloak:  { condition: service_started }
```

# **<mark>Étape 2 — Le realm à importer</mark>** 

Créez le dossier `keycloak/` à la racine du projet et déposez-y `realm-export.json` . Ce fichier crée tout le nécessaire au démarrage : le realm, le client, les rôles et des utilisateurs de test. 

|**Élément**|**Valeur**|
|---|---|
|Realm|recrutement|
|Client|recrutement-client (public, Direct Access Grants activé)|
|Rôles|USER, ADMIN|
|Utilisateur 1|sami /password(rôle USER)|
|Utilisateur 2|admin / admin  (rôles USER + ADMIN)|



### Extrait de la structure attendue (simplifié) : 

- **`keycloak/realm-export.json`** <mark>`{ "realm": "recrutement", "enabled": true, "roles": { "realm": [ {"name":"USER"}, {"name":"ADMIN"} ] }, "clients": [{ "clientId": "recrutement-client", "publicClient": true, "directAccessGrantsEnabled": true, "redirectUris": ["*"], "webOrigins": ["*"] }], "users": [ { "username":"sami", "enabled":true, "emailVerified":true, "credentials":[{"type":"password","value":"password","temporary":false}],`</mark> 

- <mark>`"realmRoles":["USER"] },`</mark> 

- <mark>`{ "username":"admin", "enabled":true, "emailVerified":true, "credentials":[{"type":"password","value":"admin","temporary":false}],`</mark> 

- <mark>`"realmRoles":["USER","ADMIN"] } ] }`</mark> 

Guide Keycloak + Docker — Microservices   |   Page **1** / 4 

# **<mark>Étape 3 — Démarrer et vérifier</mark>** 

```
docker compose up --build
```

Au premier démarrage, Keycloak importe le realm (~1 min). Les microservices utilisent `restart: unless-stopped` : s'ils démarrent avant que Keycloak soit prêt, ils redémarrent jusqu'à pouvoir récupérer la configuration OIDC. Quelques redémarrages au début sont normaux. 

Vérifications : 

- Console Keycloak : `http://keycloak:8080` (admin / admin) — voir le piège de l'étape 8 pour l'accès par ce nom. 

- Configuration OIDC du realm : `http://keycloak:8080/realms/recrutement/.well-known/openid-configuration` 

- Gateway : `http://localhost:8888` 

# **<mark>Étape 4 — Brancher les microservices</mark>** 

Dans la gateway et dans les quatre services, ajoutez la dépendance resource server : 

```
pom.xml (gateway + candidat + job + categorie + notification)
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
</dependency>
```

Puis indiquez l'émetteur attendu dans chaque service : 

```
application.properties
```

```
spring.security.oauth2.resourceserver.jwt.issuer-uri=\
    http://keycloak:8080/realms/recrutement
```

Avec seulement cette configuration, chaque service exige déjà un jeton valide. Les étapes suivantes affinent les droits et gèrent les appels internes. 

# **<mark>Étape 5 — SecurityConfig des services (servlet)</mark>** 

Dans candidat, job, categorie et notification (applications MVC classiques), créez `config/SecurityConfig.java` : 

```
candidat/.../config/SecurityConfig.java
@Configuration
@EnableWebSecurity
public class SecurityConfig {
  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http
      .csrf(csrf -> csrf.disable())
      .authorizeHttpRequests(auth -> auth
        .requestMatchers("/actuator/**",
                         "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html")
            .permitAll()
        .requestMatchers(HttpMethod.DELETE, "/candidats/**").hasRole("ADMIN")
        .anyRequest().authenticated())
      .oauth2ResourceServer(oauth -> oauth
        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter())));
    return http.build();
  }
}
```

Adaptez le chemin du `DELETE` à chaque service ( `/jobs/**` , `/categories/**` …). Le `jwtAuthConverter()` est défini à l'étape 6. 

## **Cas particulier : la gateway (réactive / WebFlux)** 

La gateway n'est pas une application servlet mais réactive. Sa configuration diffère : 

```
gateway/.../config/SecurityConfig.java
```

```
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {
  @Bean
  SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
    http
      .csrf(ServerHttpSecurity.CsrfSpec::disable)
      .authorizeExchange(ex -> ex
        .pathMatchers("/actuator/**",
                      "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
        .anyExchange().authenticated())
```

Guide Keycloak + Docker — Microservices   |   Page **2** / 4 

```
      .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()));
    return http.build();
  }
}
```

# **<mark>Étape 6 — Convertir les rôles Keycloak en rôles Spring</mark>** 

Keycloak place les rôles dans `realm_access.roles` . Spring attend des autorités préfixées `ROLE_` . On ajoute ce convertisseur dans chaque SecurityConfig servlet : 

```
private JwtAuthenticationConverter jwtAuthConverter() {
  JwtAuthenticationConverter conv = new JwtAuthenticationConverter();
  conv.setJwtGrantedAuthoritiesConverter(jwt -> {
    Map<String,Object> realmAccess = jwt.getClaim("realm_access");
    if (realmAccess == null || realmAccess.get("roles") == null)
        return List.of();
    Collection<String> roles = (Collection<String>) realmAccess.get("roles");
    return roles.stream()
        .map(r -> new SimpleGrantedAuthority("ROLE_" + r))   // USER -> ROLE_USER
        .collect(Collectors.toList());
  });
  return conv;
}
```

Grâce à ce mapping, `hasRole("ADMIN")` fonctionne car le rôle ADMIN devient l'autorité ROLE_ADMIN. 

# **<mark>Étape 7 — Propager le jeton dans les appels Feign</mark>** 

Quand candidat appelle job via Feign, la requête sortante doit emporter le jeton de l'utilisateur, sinon job répond 401. Ajoutez un `RequestInterceptor` dans les services appelants (candidat, job, categorie) : 

```
candidat/.../config/FeignAuthConfig.java
```

```
@Configuration
public class FeignAuthConfig {
  @Bean
  public RequestInterceptor bearerTokenInterceptor() {
    return template -> {
      Authentication auth = SecurityContextHolder.getContext().getAuthentication();
      if (auth instanceof JwtAuthenticationToken jwtAuth) {
        template.header("Authorization",
                        "Bearer " + jwtAuth.getToken().getTokenValue());
      }
    };
  }
}
```

L'identité de l'utilisateur traverse ainsi toute la chaîne candidat → job → categorie. 

# **<mark>Étape 8 — Aligner l'issuer (le piège à éviter)</mark>** 

Un service n'accepte un jeton que si le claim `iss` du jeton correspond à son `issuer-uri` , ici `http://keycloak:8080/realms/recrutement` . À l'intérieur du réseau Docker, les services joignent Keycloak par le nom `keycloak` . Pour que **vous** obteniez un jeton avec le même iss, demandez-le aussi via `keycloak:8080` . 

Ajoutez donc cette ligne au fichier hosts de votre machine : 

```
127.0.0.1   keycloak
```

- Linux / macOS : `/etc/hosts` 

- Windows : `C:\Windows\System32\drivers\etc\hosts` 

# **<mark>Étape 9 — Obtenir un jeton et tester les droits</mark>** 

## **9.1 Obtenir un jeton (grant password)** 

```
# jeton d'un utilisateur standard (role USER)
TOKEN=$(curl -s http://keycloak:8080/realms/recrutement/protocol/openid-connect/token \
  -d "grant_type=password" \
  -d "client_id=recrutement-client" \
  -d "username=sami" -d "password=password" | jq -r .access_token)
```

```
echo "$TOKEN"    # doit afficher un long jeton JWT
```

Guide Keycloak + Docker — Microservices   |   Page **3** / 4 

## **9.2 Appeler les endpoints protégés** 

```
# sans jeton -> refus
curl -i http://localhost:8888/candidats                 # 401 Unauthorized
# avec jeton (USER) : lectures et créations passent
curl http://localhost:8888/candidats          -H "Authorization: Bearer $TOKEN"   # 200
curl http://localhost:8888/candidats/helloJobs -H "Authorization: Bearer $TOKEN"  # sync (Feign)
```

## **9.3 Vérifier l'autorisation par rôle (DELETE = ADMIN)** 

```
# avec le jeton de sami (USER) -> interdit
curl -i -X DELETE http://localhost:8888/candidats/1 -H "Authorization: Bearer $TOKEN"   # 403
```

```
# jeton admin
ADMIN=$(curl -s http://keycloak:8080/realms/recrutement/protocol/openid-connect/token \
  -d "grant_type=password" -d "client_id=recrutement-client" \
  -d "username=admin" -d "password=admin" | jq -r .access_token)
```

```
curl -i -X DELETE http://localhost:8888/candidats/1 -H "Authorization: Bearer $ADMIN"   # 204
```

Résultat attendu, qui valide toute la configuration : 

|**Appel**|**Code attendu**|
|---|---|
|Sans jeton|401 Unauthorized|
|Avec jeton USER (lecture/création)|200 / 201|
|DELETE avec jeton USER|403 Forbidden|
|DELETE avec jeton ADMIN|204 No Content|



# **<mark>Annexe — Configurer le realm à la main (console)</mark>** 

Si vous préférez l'interface à l'import, sur `http://keycloak:8080` (admin / admin) : 

**1. Créer le realm :** menu des realms → Create realm → nom recrutement. 

**2. Créer les rôles :** Realm roles → Create role → USER, puis ADMIN. 

**3. Créer le client :** Clients → Create client → OpenID Connect, Client ID recrutement-client ; activer Standard flow et Direct access grants ; Client authentication OFF (public). Valid redirect URIs = *, Web origins = *. 

**4. Créer les utilisateurs :** Users → Add user (sami) ; onglet Credentials → Set password (password, Temporary OFF) ; onglet Role mapping → assigner USER. Refaire pour admin avec USER + ADMIN. 

Guide Keycloak + Docker — Microservices   |   Page **4** / 4 

