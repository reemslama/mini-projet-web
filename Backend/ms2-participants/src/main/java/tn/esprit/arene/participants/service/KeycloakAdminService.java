package tn.esprit.arene.participants.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class KeycloakAdminService {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${keycloak.admin.server-url:http://localhost:8180}")
    private String serverUrl;

    @Value("${keycloak.admin.master-realm:master}")
    private String masterRealm;

    @Value("${keycloak.admin.realm:arene}")
    private String targetRealm;

    @Value("${keycloak.admin.client-id:admin-cli}")
    private String adminClientId;

    @Value("${keycloak.admin.username:admin}")
    private String adminUsername;

    @Value("${keycloak.admin.password:admin}")
    private String adminPassword;

    public String createUser(String email, String firstName, String lastName, String password, String realmRole) {
        String token = adminToken();
        if (findUserIdByEmail(token, email).isPresent()) {
            throw new IllegalStateException("Un compte d'authentification existe déjà pour cet e-mail.");
        }
        String userId = createUserRecord(token, email, firstName, lastName);
        setPassword(token, userId, password);
        assignRealmRole(token, userId, realmRole);
        return userId;
    }

    private String adminToken() {
        String url = serverUrl + "/realms/" + masterRealm + "/protocol/openid-connect/token";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "password");
        body.add("client_id", adminClientId);
        body.add("username", adminUsername);
        body.add("password", adminPassword);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), Map.class);
        Object token = response.getBody() != null ? response.getBody().get("access_token") : null;
        if (token == null) throw new IllegalStateException("Impossible d'obtenir un token admin Keycloak.");
        return token.toString();
    }

    private Optional<String> findUserIdByEmail(String token, String email) {
        String url = serverUrl + "/admin/realms/" + targetRealm + "/users?email=" + email + "&exact=true";
        HttpHeaders headers = authHeaders(token);
        ResponseEntity<List> response = restTemplate.exchange(url, HttpMethod.GET, new HttpEntity<>(headers), List.class);
        List<?> users = response.getBody();
        if (users == null || users.isEmpty()) return Optional.empty();
        Object first = users.get(0);
        if (first instanceof Map<?, ?> map && map.get("id") != null) return Optional.of(map.get("id").toString());
        return Optional.empty();
    }

    private String createUserRecord(String token, String email, String firstName, String lastName) {
        String url = serverUrl + "/admin/realms/" + targetRealm + "/users";
        HttpHeaders headers = authHeaders(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, Object> payload = Map.of(
                "username", email,
                "email", email,
                "firstName", firstName,
                "lastName", lastName,
                "enabled", true,
                "emailVerified", true
        );
        try {
            ResponseEntity<Void> response = restTemplate.postForEntity(url, new HttpEntity<>(payload, headers), Void.class);
            URI location = response.getHeaders().getLocation();
            if (location != null) {
                String path = location.getPath();
                return path.substring(path.lastIndexOf('/') + 1);
            }
        } catch (HttpClientErrorException.Conflict e) {
            return findUserIdByEmail(token, email)
                    .orElseThrow(() -> new IllegalStateException("Utilisateur Keycloak déjà existant mais introuvable."));
        }
        return findUserIdByEmail(token, email)
                .orElseThrow(() -> new IllegalStateException("Utilisateur Keycloak créé mais identifiant introuvable."));
    }

    private void setPassword(String token, String userId, String password) {
        String url = serverUrl + "/admin/realms/" + targetRealm + "/users/" + userId + "/reset-password";
        HttpHeaders headers = authHeaders(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, Object> payload = Map.of("type", "password", "value", password, "temporary", false);
        restTemplate.put(url, new HttpEntity<>(payload, headers));
    }

    private void assignRealmRole(String token, String userId, String roleName) {
        String normalized = roleName == null ? "DEVELOPER" : roleName.trim().toUpperCase();
        Map<?, ?> role = findRealmRole(token, normalized)
                .orElseGet(() -> findRealmRole(token, normalized.toLowerCase()).orElse(null));
        if (role == null || role.get("id") == null) {
            throw new IllegalStateException("Rôle Keycloak introuvable: " + normalized);
        }

        String mappingsUrl = serverUrl + "/admin/realms/" + targetRealm + "/users/" + userId + "/role-mappings/realm";
        HttpHeaders postHeaders = authHeaders(token);
        postHeaders.setContentType(MediaType.APPLICATION_JSON);
        List<Map<String, Object>> payload = List.of(Map.of(
                "id", role.get("id").toString(),
                "name", role.get("name").toString()
        ));
        restTemplate.postForEntity(mappingsUrl, new HttpEntity<>(payload, postHeaders), Void.class);
    }

    private Optional<Map<?, ?>> findRealmRole(String token, String roleName) {
        String roleUrl = serverUrl + "/admin/realms/" + targetRealm + "/roles/" + roleName;
        HttpHeaders headers = authHeaders(token);
        try {
            ResponseEntity<Map> roleResponse = restTemplate.exchange(roleUrl, HttpMethod.GET, new HttpEntity<>(headers), Map.class);
            return Optional.ofNullable(roleResponse.getBody());
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        }
    }

    private HttpHeaders authHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return headers;
    }
}
