package tn.arene.soumission.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import feign.RequestInterceptor;

@Configuration
public class FeignSecurityConfig {

	private static final Logger log = LoggerFactory.getLogger(FeignSecurityConfig.class);

	@Bean
	public RequestInterceptor jwtRequestInterceptor() {
		return requestTemplate -> {
			Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
			if (authentication instanceof JwtAuthenticationToken jwt && authentication.isAuthenticated()) {
				String token = jwt.getToken().getTokenValue();
				requestTemplate.header("Authorization", "Bearer " + token);
				log.debug("JWT propagé dans la requête OpenFeign");
			}
		};
	}
}
