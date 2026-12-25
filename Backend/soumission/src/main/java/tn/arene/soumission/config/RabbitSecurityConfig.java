package tn.arene.soumission.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

@Configuration
public class RabbitSecurityConfig {

	private static final Logger log = LoggerFactory.getLogger(RabbitSecurityConfig.class);
	public static final String AUTHORIZATION_HEADER = "Authorization";

	/**
	 * Propage le JWT courant dans les headers AMQP (appels asynchrones).
	 */
	@Bean
	public SmartInitializingSingleton propagateJwtToRabbit(RabbitTemplate rabbitTemplate) {
		return () -> rabbitTemplate.addBeforePublishPostProcessors(message -> {
			Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
			if (authentication instanceof JwtAuthenticationToken jwt && authentication.isAuthenticated()) {
				message.getMessageProperties().setHeader(AUTHORIZATION_HEADER,
						"Bearer " + jwt.getToken().getTokenValue());
				log.debug("JWT propagé dans le message RabbitMQ");
			}
			return message;
		});
	}
}
