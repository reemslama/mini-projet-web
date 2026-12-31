package tn.arene.ms4evaluation.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .csrf(AbstractHttpConfigurer::disable)

                .sessionManagement(session -> session
                        .sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS))

                .authorizeHttpRequests(auth -> auth

                        // Documentation et supervision Eureka
                        .requestMatchers(
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/actuator/health",
                                "/actuator/health/**", "/actuator/prometheus"
                        ).permitAll()

                        // Consultation du classement et des gagnants
                        .requestMatchers(
                                HttpMethod.GET,
                                "/evaluations/leaderboard/**",
                                "/evaluations/winners/**"
                        ).hasAnyRole(
                                "EXPERT", "ADMIN", "DEVELOPER",
                                "ENTERPRISE", "COMPANY"
                        )

                        // Consultation des experts
                        .requestMatchers(
                                HttpMethod.GET,
                                "/experts/**"
                        ).hasAnyRole("EXPERT", "ADMIN")

                        // Administration des experts
                        .requestMatchers("/experts/**")
                        .hasRole("ADMIN")

                        // Création de la grille : entreprise ou admin
                        .requestMatchers(
                                HttpMethod.POST,
                                "/evaluations/rubrics"
                        ).hasAnyRole("EXPERT", "ADMIN", "COMPANY", "ENTERPRISE")

                        // Gestion des évaluations
                        .requestMatchers(
                                "/evaluations",
                                "/evaluations/**"
                        ).hasAnyRole("EXPERT", "ADMIN")

                        // Autres endpoints Actuator
                        .requestMatchers("/actuator/**")
                        .hasRole("ADMIN")

                        // Tout autre endpoint est interdit
                        .anyRequest().denyAll()
                )

                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(
                                        jwtAuthenticationConverter()
                                )
                        )
                );

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter
    jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            Collection<GrantedAuthority> authorities =
                    new ArrayList<>();

            Object realmAccess =
                    jwt.getClaims().get("realm_access");

            if (realmAccess instanceof Map<?, ?> realm) {

                Object roles = realm.get("roles");

                if (roles instanceof List<?> roleList) {

                    for (Object role : roleList) {

                        if (role instanceof String roleName) {

                            authorities.add(
                                    new SimpleGrantedAuthority(
                                            "ROLE_" + roleName
                                    )
                            );
                        }
                    }
                }
            }

            return authorities;
        });

        return converter;
    }
}