package tn.arene.soumission.messaging;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;

import tn.arene.soumission.config.RabbitMQConfig;
import tn.arene.soumission.config.RabbitSecurityConfig;
import tn.arene.soumission.services.ISubmissionService;

@Service
public class SubmissionCommandConsumer {

	private static final Logger log = LoggerFactory.getLogger(SubmissionCommandConsumer.class);

	private final ISubmissionService submissionService;
	private final JwtDecoder jwtDecoder;
	private final JwtAuthenticationConverter jwtAuthenticationConverter;
	private final boolean requireJwt;

	public SubmissionCommandConsumer(ISubmissionService submissionService,
			org.springframework.beans.factory.ObjectProvider<JwtDecoder> jwtDecoder,
			org.springframework.beans.factory.ObjectProvider<JwtAuthenticationConverter> jwtAuthenticationConverter,
			@Value("${ms3.messaging.require-jwt:false}") boolean requireJwt) {
		this.submissionService = submissionService;
		this.jwtDecoder = jwtDecoder.getIfAvailable();
		this.jwtAuthenticationConverter = jwtAuthenticationConverter.getIfAvailable();
		this.requireJwt = requireJwt;
	}

	/**
	 * Async #3: consomme une commande de fermeture des soumissions d'un défi.
	 * Format attendu: CLOSE_SUBMISSIONS:<challengeId>
	 * Logique métier: quand un défi est clôturé, les brouillons sont retirés.
	 * Le JWT est propagé dans le header AMQP puis restauré dans le SecurityContext
	 * avec les mêmes rôles Keycloak → Spring que pour les appels HTTP.
	 */
	@RabbitListener(queues = RabbitMQConfig.SUBMISSION_COMMAND_QUEUE)
	public void handleCommand(String message,
			@Header(name = RabbitSecurityConfig.AUTHORIZATION_HEADER, required = false) String authorization) {
		log.info("Message AMQP reçu <- {} : {}", RabbitMQConfig.SUBMISSION_COMMAND_QUEUE, message);
		if (!restoreSecurityContext(authorization)) {
			log.warn("Commande AMQP rejetée : JWT absent ou invalide (ms3.messaging.require-jwt={})", requireJwt);
			return;
		}
		try {
			if (message == null || !message.startsWith("CLOSE_SUBMISSIONS:")) {
				log.warn("Commande ignorée (format inconnu): {}", message);
				return;
			}
			String challengeIdRaw = message.substring("CLOSE_SUBMISSIONS:".length()).trim();
			try {
				UUID challengeId = UUID.fromString(challengeIdRaw);
				int withdrawn = submissionService.withdrawDraftsByChallenge(challengeId);
				log.info("Clôture async: {} brouillon(s) retiré(s) pour le défi {}", withdrawn, challengeId);
			} catch (IllegalArgumentException ex) {
				log.warn("Commande CLOSE_SUBMISSIONS invalide (UUID attendu): {}", challengeIdRaw);
			}
		} finally {
			SecurityContextHolder.clearContext();
		}
	}

	private boolean restoreSecurityContext(String authorization) {
		if (authorization == null || !authorization.startsWith("Bearer ") || jwtDecoder == null) {
			return !requireJwt;
		}
		try {
			String token = authorization.substring("Bearer ".length());
			Jwt jwt = jwtDecoder.decode(token);
			Authentication authentication = jwtAuthenticationConverter == null
					? new JwtAuthenticationToken(jwt)
					: jwtAuthenticationConverter.convert(jwt);
			SecurityContextHolder.getContext().setAuthentication(authentication);
			log.debug("Contexte sécurité restauré depuis le token AMQP (rôles={})", authentication.getAuthorities());
			return true;
		} catch (Exception ex) {
			log.warn("Token AMQP invalide : {}", ex.getMessage());
			return !requireJwt;
		}
	}
}
