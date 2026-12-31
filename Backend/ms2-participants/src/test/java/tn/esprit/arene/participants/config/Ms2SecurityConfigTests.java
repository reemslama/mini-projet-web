package tn.esprit.arene.participants.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tn.esprit.arene.participants.service.CandidatureService;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Vérifie la sécurisation Keycloak de MS2 (atelier « Sécurisation d'un microservice »). */
@SpringBootTest(properties = { "ms2.security.enabled=true" })
@AutoConfigureMockMvc
class Ms2SecurityConfigTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @MockitoBean
    private CandidatureService candidatureService;

    @Test
    void apiRouteRequiresJwt() throws Exception {
        mockMvc.perform(get("/api/participants/hello"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void actuatorStaysPublic() throws Exception {
        // /actuator/info ne dépend pas de l'indicateur de santé métier (DOWN sans base MySQL).
        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isOk());
    }

    @Test
    void validJwtAllowsApiAccess() throws Exception {
        when(jwtDecoder.decode("keycloak-token")).thenReturn(sampleJwt("ahmed", "admin"));

        mockMvc.perform(get("/api/participants/hello")
                        .header("Authorization", "Bearer keycloak-token"))
                .andExpect(status().isOk());
    }

    @Test
    void adminRoleCanCreateApplication() throws Exception {
        when(jwtDecoder.decode("admin-token")).thenReturn(sampleJwt("ahmed", "admin"));

        mockMvc.perform(post("/api/applications")
                        .header("Authorization", "Bearer admin-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"challengeId":"00000000-0000-0000-0000-000000000001",
                                 "type":"SOLO",
                                 "deposantId":"00000000-0000-0000-0000-000000000002",
                                 "motivation":"Je souhaite participer"}
                                """))
                .andExpect(status().isCreated());
    }

    @Test
    void userRoleIsForbiddenOnWriteMethods() throws Exception {
        when(jwtDecoder.decode("user-token")).thenReturn(sampleJwt("amine", "user"));

        mockMvc.perform(get("/api/participants/hello")
                        .header("Authorization", "Bearer user-token"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/applications")
                        .header("Authorization", "Bearer user-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"challengeId":"00000000-0000-0000-0000-000000000001",
                                 "type":"SOLO",
                                 "deposantId":"00000000-0000-0000-0000-000000000002",
                                 "motivation":"Je souhaite participer"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void keycloakRealmAndClientRolesBecomeSpringAuthorities() {
        Jwt jwt = Jwt.withTokenValue("t")
                .header("alg", "RS256")
                .claim("sub", "ahmed")
                .claim("realm_access", Map.of("roles", List.of("DEVELOPER")))
                .claim("resource_access", Map.of("candidat-service", Map.of("roles", List.of("admin", "user"))))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();

        Authentication authentication = new SecurityConfig().jwtAuthenticationConverter().convert(jwt);

        assertThat(authentication.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .contains("ROLE_DEVELOPER", "ROLE_ADMIN", "ROLE_USER");
    }

    private static Jwt sampleJwt(String username, String role) {
        return Jwt.withTokenValue("keycloak-token")
                .header("alg", "RS256")
                .claim("sub", username)
                .claim("iss", "http://localhost:8180/realms/arene")
                .claim("resource_access", Map.of("candidat-service", Map.of("roles", List.of(role))))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
    }
}
