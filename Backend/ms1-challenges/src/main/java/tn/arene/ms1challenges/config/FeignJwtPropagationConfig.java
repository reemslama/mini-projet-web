package tn.arene.ms1challenges.config;

import feign.RequestInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;
import java.util.Map;

/**
 * Propage l'en-tête Bearer reçu par MS1 vers ses appels OpenFeign, afin que les
 * services sécurisés par Keycloak (notamment MS2 Participants) acceptent la
 * requête sans demander un second jeton à l'utilisateur.
 *
 * Pour les appels sans contexte HTTP (traitements internes), un jeton de compte
 * de service est obtenu via client_credentials sur le client « arene-service »
 * lorsque son secret est configuré.
 */
@Configuration
public class FeignJwtPropagationConfig {

    @Bean
    public RequestInterceptor feignJwtPropagationInterceptor(
            @Value("${ms1.keycloak.token-uri:${KEYCLOAK_TOKEN_URI:http://localhost:8180/realms/arene/protocol/openid-connect/token}}") String tokenUri,
            @Value("${ms1.keycloak.client-id:${KEYCLOAK_CLIENT_ID:arene-service}}") String clientId,
            @Value("${ms1.keycloak.client-secret:${KEYCLOAK_CLIENT_SECRET:}}") String clientSecret) {
        ServiceTokenProvider serviceTokenProvider =
                new ServiceTokenProvider(RestClient.builder().build(), tokenUri, clientId, clientSecret);
        return template -> {
            String authorization = incomingAuthorization();
            if (authorization == null) {
                authorization = serviceTokenProvider.bearerToken();
            }
            if (authorization != null && !authorization.isBlank()) {
                template.header("Authorization", authorization);
            }
        };
    }

    private static String incomingAuthorization() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            String authorization = request.getHeader("Authorization");
            if (authorization != null && authorization.startsWith("Bearer ")) {
                return authorization;
            }
        }
        return null;
    }

    private static final class ServiceTokenProvider {
        private final RestClient client;
        private final String tokenUri;
        private final String clientId;
        private final String clientSecret;
        private volatile String cachedToken;
        private volatile Instant expiresAt = Instant.EPOCH;

        private ServiceTokenProvider(RestClient client, String tokenUri, String clientId, String clientSecret) {
            this.client = client;
            this.tokenUri = tokenUri;
            this.clientId = clientId;
            this.clientSecret = clientSecret;
        }

        private String bearerToken() {
            if (clientSecret == null || clientSecret.isBlank()) {
                return null;
            }
            if (cachedToken == null || !Instant.now().isBefore(expiresAt)) {
                MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
                form.add("grant_type", "client_credentials");
                form.add("client_id", clientId);
                form.add("client_secret", clientSecret);
                Map<?, ?> response = client.post().uri(tokenUri)
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .body(form)
                        .retrieve()
                        .body(Map.class);
                if (response == null) {
                    return null;
                }
                cachedToken = (String) response.get("access_token");
                Object expiresIn = response.get("expires_in");
                long seconds = expiresIn instanceof Number number ? number.longValue() : 60L;
                expiresAt = Instant.now().plusSeconds(Math.max(0, seconds - 30));
            }
            return cachedToken == null ? null : "Bearer " + cachedToken;
        }
    }
}
