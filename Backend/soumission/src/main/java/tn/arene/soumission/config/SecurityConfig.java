package tn.arene.soumission.config;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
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

/**
 * Sécurité MS3 : JWT Keycloak en mode production (ms3.security.enabled=true par défaut).
 * Les rôles Keycloak (realm_access.roles) sont convertis en autorités Spring ROLE_* et
 * le claim « iss » est vérifié via spring.security.oauth2.resourceserver.jwt.issuer-uri.
 * Le mode « open » sert uniquement les tests locaux (H2, sans Keycloak).
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

	@Bean
	@ConditionalOnProperty(name = "ms3.security.enabled", havingValue = "false")
	public SecurityFilterChain openFilterChain(HttpSecurity http) throws Exception {
		return http.csrf(AbstractHttpConfigurer::disable)
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
				.build();
	}

	@Bean
	@ConditionalOnProperty(name = "ms3.security.enabled", havingValue = "true", matchIfMissing = true)
	public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				.csrf(AbstractHttpConfigurer::disable)
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						// Docs / supervision
						.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html",
								"/actuator/health", "/actuator/health/**", "/actuator/prometheus")
						.permitAll()

						// Lecture des soumissions / contexte / éligibilité
						.requestMatchers(HttpMethod.GET, "/api/submissions/**")
						.hasAnyRole("DEVELOPER", "ADMIN", "EXPERT", "COMPANY", "SERVICE_MS5")

						// Création / soumission
						.requestMatchers(HttpMethod.POST, "/api/submissions", "/api/submissions/*/submit")
						.hasAnyRole("DEVELOPER", "ADMIN")

						// Clôture d'un défi (commande AMQP)
						.requestMatchers(HttpMethod.POST, "/api/submissions/challenge/*/close")
						.hasAnyRole("ADMIN", "COMPANY", "EXPERT")

						// Verdict (interne MS5 via compte de service / admin / expert)
						.requestMatchers(HttpMethod.PUT, "/api/submissions/*/verdict")
						.hasAnyRole("ADMIN", "EXPERT", "SERVICE_MS3", "SERVICE_MS5")

						// Actuator restant
						.requestMatchers("/actuator/**").hasRole("ADMIN")

						.anyRequest().authenticated())
				.oauth2ResourceServer(oauth2 -> oauth2
						.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));

		return http.build();
	}

	/**
	 * Convertit les rôles Keycloak (realm_access.roles) en authorities Spring (ROLE_*).
	 */
	@Bean
	@ConditionalOnProperty(name = "ms3.security.enabled", havingValue = "true", matchIfMissing = true)
	public JwtAuthenticationConverter jwtAuthenticationConverter() {
		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
		converter.setJwtGrantedAuthoritiesConverter(jwt -> {
			Collection<GrantedAuthority> authorities = new ArrayList<>();
			Object realmAccess = jwt.getClaims().get("realm_access");
			if (realmAccess instanceof Map<?, ?> realm) {
				Object roles = realm.get("roles");
				if (roles instanceof List<?> roleList) {
					for (Object role : roleList) {
						if (role instanceof String roleName) {
							authorities.add(new SimpleGrantedAuthority("ROLE_" + roleName));
						}
					}
				}
			}
			return authorities;
		});
		return converter;
	}
}
