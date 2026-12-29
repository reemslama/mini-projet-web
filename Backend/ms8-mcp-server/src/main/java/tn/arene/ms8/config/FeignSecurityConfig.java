package tn.arene.ms8.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import feign.RequestInterceptor;

/**
 * Propagates the caller's Keycloak JWT to downstream Arene services.
 * IMPORTANT: no client-credentials / service-account token for user actions (per MS8 decision).
 */
@Configuration
public class FeignSecurityConfig {

	@Bean
	public RequestInterceptor userJwtRequestInterceptor() {
		return template -> {
			Authentication auth = SecurityContextHolder.getContext().getAuthentication();
			if (auth instanceof JwtAuthenticationToken jwtAuth) {
				String tokenValue = jwtAuth.getToken().getTokenValue();
				if (tokenValue != null && !tokenValue.isBlank()) {
					template.header("Authorization", "Bearer " + tokenValue);
				}
			}
		};
	}
}
