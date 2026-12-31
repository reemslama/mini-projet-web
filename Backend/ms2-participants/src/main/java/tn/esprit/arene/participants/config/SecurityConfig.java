package tn.esprit.arene.participants.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Sécurisation MS2 Participants avec Keycloak (atelier « Sécurisation d'un microservice »).
 * Le service est un OAuth2 Resource Server : les requêtes vers /api/** exigent un JWT valide,
 * et @EnableMethodSecurity permet de restreindre les méthodes selon les rôles Keycloak.
 * Le mode ouvert (ms2.security.enabled=false) est réservé aux tests locaux sans Keycloak.
 */
@Configuration
public class SecurityConfig {

    /** Rôles autorisés à consulter les ressources (atelier : user + admin, et rôles Arène). */
    public static final String READ_ROLES =
            "hasAnyRole('ADMIN','USER','DEVELOPER','EXPERT','COMPANY','SERVICE_MS1','SERVICE_MS3','SERVICE_MS5')";

    /** Rôles autorisés à créer / modifier / supprimer (user seul est en lecture). */
    public static final String WRITE_ROLES =
            "hasAnyRole('ADMIN','DEVELOPER','COMPANY','SERVICE_MS1')";

    @Bean
    @ConditionalOnProperty(name = "ms2.security.enabled", havingValue = "false")
    public SecurityFilterChain openFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .build();
    }

    @Bean
    @ConditionalOnProperty(name = "ms2.security.enabled", havingValue = "true", matchIfMissing = true)
    public SecurityFilterChain filterChain(HttpSecurity http,
                                           JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Swagger, Actuator, hello et inscription publique
                        .requestMatchers("/actuator/**", "/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**",
                                "/api/participants/hello").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register").permitAll()
                        // Matrice de rôles par URL (défense en profondeur, en plus de @PreAuthorize)
                        .requestMatchers(HttpMethod.DELETE, "/api/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/users/**").hasAnyRole("USER", "DEVELOPER", "COMPANY", "EXPERT", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/users").hasAnyRole("DEVELOPER", "COMPANY", "EXPERT", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/users/**").hasAnyRole("DEVELOPER", "COMPANY", "EXPERT", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/applications", "/api/challenges/*/applications")
                        .hasAnyRole("DEVELOPER", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/applications/**").hasAnyRole("DEVELOPER", "COMPANY", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/applications/**").hasAnyRole("DEVELOPER", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/applications/**", "/api/challenges/*/applications")
                        .hasAnyRole("USER", "DEVELOPER", "COMPANY", "EXPERT", "ADMIN")
                        // Toutes les autres requêtes nécessitent un token Keycloak
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)))
                .build();
    }

    @Bean
    @ConditionalOnProperty(name = "ms2.security.enabled", havingValue = "true", matchIfMissing = true)
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(this::authorities);
        return converter;
    }

    @Bean
    @ConditionalOnProperty(name = "ms2.security.enabled", havingValue = "true", matchIfMissing = true)
    public JwtDecoder jwtDecoder(
            @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri}") String jwkSetUri,
            @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri:}") String issuerUri) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
        if (issuerUri != null && !issuerUri.isBlank()) {
            decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuerUri));
        }
        return decoder;
    }

    /**
     * Convertit les rôles Keycloak (realm_access.roles et resource_access.<client>.roles)
     * en autorités Spring ROLE_* pour @PreAuthorize / hasRole.
     */
    private Collection<GrantedAuthority> authorities(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess != null && realmAccess.get("roles") instanceof Collection<?> roles) {
            addRoles(authorities, roles);
        }
        Map<String, Object> resourceAccess = jwt.getClaim("resource_access");
        if (resourceAccess != null) {
            for (Object client : resourceAccess.values()) {
                if (client instanceof Map<?, ?> clientAccess && clientAccess.get("roles") instanceof Collection<?> roles) {
                    addRoles(authorities, roles);
                }
            }
        }
        return authorities.stream().distinct().toList();
    }

    private void addRoles(List<GrantedAuthority> authorities, Collection<?> roles) {
        for (Object role : roles) {
            if (role instanceof String name && !name.isBlank()) {
                authorities.add(new SimpleGrantedAuthority("ROLE_" + name.toUpperCase(Locale.ROOT)));
            }
        }
    }
}
