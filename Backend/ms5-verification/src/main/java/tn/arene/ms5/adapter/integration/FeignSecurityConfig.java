package tn.arene.ms5.adapter.integration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import feign.RequestInterceptor;

/** Propage le JWT utilisateur (ou le token de compte de service) vers MS3 via OpenFeign. */
@Configuration
public class FeignSecurityConfig {

	@Bean
	public RequestInterceptor ms5JwtRequestInterceptor(KeycloakTokenProvider tokenProvider) {
		return template -> {
			String authorization = tokenProvider.bearerToken();
			if (!authorization.isBlank()) {
				template.header("Authorization", authorization);
			}
		};
	}
}
