package tn.arene.soumission.config;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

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

@Configuration
@EnableWebSecurity
public class SecurityConfig {

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				.csrf(AbstractHttpConfigurer::disable)
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						// Docs / supervision
						.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html",
								"/actuator/health", "/actuator/health/**")
						.permitAll()

						// Lecture des soumissions / contexte / éligibilité
						.requestMatchers(HttpMethod.GET, "/api/submissions/**")
						.hasAnyRole("DEVELOPER", "ADMIN", "EXPERT", "COMPANY")

						// Création / soumission / retrait
						.requestMatchers(HttpMethod.POST, "/api/submissions", "/api/submissions/*/submit")
						.hasAnyRole("DEVELOPER", "ADMIN")

						// Verdict (interne MS5 / admin)
						.requestMatchers(HttpMethod.PUT, "/api/submissions/*/verdict")
						.hasAnyRole("ADMIN", "EXPERT")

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
