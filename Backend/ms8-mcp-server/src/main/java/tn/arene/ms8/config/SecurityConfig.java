package tn.arene.ms8.config;

import java.util.Collection;
import java.util.List;
import java.util.Map;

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

/**
 * MS8 MCP server security.
 * - Validates Keycloak JWT (issuer + JWK set) like other Arene services.
 * - Propagates the user JWT downstream via Feign (no service-account token for user actions).
 * - /mcp/** requires an authenticated user; actuator/health and OpenAPI are public.
 */
@Configuration
public class SecurityConfig {

	@Bean
	@ConditionalOnProperty(name = "ms8.security.enabled", havingValue = "false")
	public SecurityFilterChain openFilterChain(HttpSecurity http) throws Exception {
		return http.csrf(AbstractHttpConfigurer::disable)
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
				.build();
	}

	@Bean
	@ConditionalOnProperty(name = "ms8.security.enabled", havingValue = "true", matchIfMissing = true)
	public SecurityFilterChain securedFilterChain(HttpSecurity http, JwtAuthenticationConverter converter)
			throws Exception {
		return http.csrf(AbstractHttpConfigurer::disable)
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers("/actuator/health", "/actuator/health/**", "/v3/api-docs/**",
								"/swagger-ui.html", "/swagger-ui/**")
						.permitAll()
						.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
						// MCP endpoint: any authenticated Arene user can read; write tools are additionally gated.
						.requestMatchers("/mcp", "/mcp/**").authenticated()
						.anyRequest().authenticated())
				.oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(converter)))
				.build();
	}

	@Bean
	@ConditionalOnProperty(name = "ms8.security.enabled", havingValue = "true", matchIfMissing = true)
	public JwtAuthenticationConverter jwtAuthenticationConverter() {
		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
		converter.setJwtGrantedAuthoritiesConverter(this::authorities);
		return converter;
	}

	@Bean
	@ConditionalOnProperty(name = "ms8.security.enabled", havingValue = "true", matchIfMissing = true)
	public JwtDecoder jwtDecoder(@Value("${ms8.jwk-set-uri}") String jwkSetUri,
			@Value("${ms8.issuer-uri:}") String issuerUri) {
		NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
		if (issuerUri != null && !issuerUri.isBlank()) {
			decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuerUri));
		}
		return decoder;
	}

	/** Convertit realm_access.roles (Keycloak) en ROLE_<nom> (Spring). */
	@SuppressWarnings("unchecked")
	private Collection<GrantedAuthority> authorities(Jwt jwt) {
		Object claim = jwt.getClaims().get("realm_access");
		if (!(claim instanceof Map<?, ?> realmAccess) || !(realmAccess.get("roles") instanceof List<?> roles)) {
			return List.of();
		}
		return roles.stream().filter(String.class::isInstance).map(role -> new SimpleGrantedAuthority("ROLE_" + role))
				.map(GrantedAuthority.class::cast).toList();
	}
}
