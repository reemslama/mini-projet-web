package tn.esprit.arene.participants.config;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

/** Ajoute le jeton aux appels Feign : utilisateur, sinon message RabbitMQ, sinon compte de service. */
@Configuration
public class FeignAuthConfig {

    @Value("${app.keycloak.token-url}")
    private String tokenUrl;
    @Value("${app.keycloak.client-id}")
    private String clientId;
    @Value("${app.keycloak.client-secret}")
    private String clientSecret;

    @Bean
    RequestInterceptor bearerInterceptor() {
        return template -> {
            String header;
            if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken jwt) {
                header = "Bearer " + jwt.getToken().getTokenValue();
            } else if (AsyncToken.get() != null) {
                header = AsyncToken.get();
            } else {
                header = serviceToken();
            }
            if (header != null) {
                template.header("Authorization", header);
            }
        };
    }

    private String serviceToken() {
        if (clientSecret.isBlank()) {
            return null;
        }
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        try {
            Map<?, ?> body = RestClient.create().post().uri(tokenUrl)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(Map.class);
            return body == null ? null : "Bearer " + body.get("access_token");
        } catch (RestClientException e) {
            return null;
        }
    }
}
