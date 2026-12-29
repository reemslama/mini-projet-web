package tn.arene.ms5.adapter.messaging;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.stereotype.Component;

import tn.arene.ms5.application.usecase.LaunchVerification;

/**
 * Async MS3 → MS5 : consomme « SUBMISSION_SUBMITTED:&lt;submissionId&gt;|... »
 * publié par MS3 sur submission.submitted.queue et lance la vérification.
 * Le JWT du producteur (header AMQP Authorization) est restauré avec les rôles
 * Keycloak → Spring afin d'être propagé à MS3 lors de l'enrichissement Feign.
 */
@Component
@ConditionalOnProperty(name = "ms5.messaging.enabled", havingValue = "true")
public class SubmissionSubmittedListener {

	private static final Logger log = LoggerFactory.getLogger(SubmissionSubmittedListener.class);
	private static final String PREFIX = "SUBMISSION_SUBMITTED:";

	private final LaunchVerification launchVerification;
	private final ObjectProvider<JwtDecoder> jwtDecoder;
	private final ObjectProvider<JwtAuthenticationConverter> jwtAuthenticationConverter;

	public SubmissionSubmittedListener(LaunchVerification launchVerification,
			ObjectProvider<JwtDecoder> jwtDecoder,
			ObjectProvider<JwtAuthenticationConverter> jwtAuthenticationConverter) {
		this.launchVerification = launchVerification;
		this.jwtDecoder = jwtDecoder;
		this.jwtAuthenticationConverter = jwtAuthenticationConverter;
	}

	@RabbitListener(queues = Ms5RabbitConfig.SUBMISSION_SUBMITTED_QUEUE)
	public void onSubmissionSubmitted(org.springframework.amqp.core.Message amqpMessage) {
		String message = bodyOf(amqpMessage);
		String authorization = asString(amqpMessage.getMessageProperties().getHeaders()
				.get("Authorization"));
		log.info("Événement AMQP reçu <- {} : {}", Ms5RabbitConfig.SUBMISSION_SUBMITTED_QUEUE, message);
		if (message == null || !message.startsWith(PREFIX)) {
			log.warn("Message ignoré (format inconnu): {}", message);
			return;
		}
		try {
			restoreSecurityContext(authorization);
			String payload = message.substring(PREFIX.length()).trim();
			String submissionIdRaw = payload.split("\\|", 2)[0].trim();
			UUID submissionId = UUID.fromString(submissionIdRaw);
			launchVerification.launch(new LaunchVerification.Request(
					submissionId, null, null, null, null, "amqp:ms3"));
			log.info("Vérification lancée depuis l'événement AMQP pour {}", submissionId);
		} catch (IllegalArgumentException exception) {
			log.warn("Événement SUBMISSION_SUBMITTED invalide : {}", message);
		} catch (Exception exception) {
			log.error("Échec du lancement de vérification pour « {} » : {}", message, exception.getMessage());
		} finally {
			SecurityContextHolder.clearContext();
		}
	}

	private void restoreSecurityContext(String authorization) {
		if (authorization == null || !authorization.startsWith("Bearer ") || jwtDecoder.getIfAvailable() == null) {
			return;
		}
		Jwt jwt = jwtDecoder.getObject().decode(authorization.substring("Bearer ".length()));
		JwtAuthenticationConverter converter = jwtAuthenticationConverter.getIfAvailable();
		Authentication authentication = converter == null
				? new org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken(jwt)
				: converter.convert(jwt);
		SecurityContextHolder.getContext().setAuthentication(authentication);
		log.debug("Contexte sécurité restauré depuis le token AMQP (rôles={})", authentication.getAuthorities());
	}

	private static String bodyOf(org.springframework.amqp.core.Message amqpMessage) {
		if (amqpMessage == null || amqpMessage.getBody() == null) {
			return null;
		}
		return new String(amqpMessage.getBody(), java.nio.charset.StandardCharsets.UTF_8);
	}

	/** Normalise un header AMQP (LongString/byte[]/String) en String. */
	private static String asString(Object value) {
		if (value == null) {
			return null;
		}
		if (value instanceof byte[] bytes) {
			return new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
		}
		if (value instanceof com.rabbitmq.client.LongString longString) {
			return longString.toString();
		}
		if (value instanceof java.nio.ByteBuffer buffer) {
			return new String(buffer.array(), buffer.position(), buffer.remaining(),
					java.nio.charset.StandardCharsets.UTF_8);
		}
		return value.toString();
	}
}
