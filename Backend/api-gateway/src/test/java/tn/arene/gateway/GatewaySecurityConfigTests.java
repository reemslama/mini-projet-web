package tn.arene.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.reactive.server.WebTestClient;

/** Vérifie que la Gateway exige un JWT Keycloak avant de router vers les microservices. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "eureka.client.enabled=false",
        "spring.cloud.discovery.enabled=false",
        "gateway.security.enabled=true"
})
@AutoConfigureWebTestClient
class GatewaySecurityConfigTests {

    @Autowired
    private WebTestClient webTestClient;

    @Test
    void microserviceRouteRequiresBearerToken() {
        webTestClient.get().uri("/ms3/api/submissions")
                .exchange()
                .expectStatus().isUnauthorized();
    }

    @Test
    void healthAndEurekaEndpointsRemainPublic() {
        webTestClient.get().uri("/actuator/health")
                .exchange()
                .expectStatus().is2xxSuccessful();

        // /eureka/** est autorisé par la chaîne de sécurité (aucune route Gateway → 404, pas 401).
        webTestClient.get().uri("/eureka/apps")
                .exchange()
                .expectStatus().isNotFound();
    }
}
