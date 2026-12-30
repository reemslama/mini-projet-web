package tn.esprit.arene.participants.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI participantsApi(@Value("${app.openapi.gateway-url}") String gatewayUrl,
                            @Value("${server.port}") String port) {
        return new OpenAPI()
                .info(new Info().title("Arene - MS2 Participants").version("1.0.0")
                        .description("Utilisateurs, equipes, candidatures, recommandations et notifications"))
                .addServersItem(new Server().url(gatewayUrl).description("Via API Gateway"))
                .addServersItem(new Server().url("http://localhost:" + port).description("Direct"))
                .components(new Components().addSecuritySchemes("bearer",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer"));
    }
}
