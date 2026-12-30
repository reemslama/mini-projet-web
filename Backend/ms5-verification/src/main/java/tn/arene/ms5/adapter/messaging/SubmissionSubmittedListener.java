package tn.arene.ms5.adapter.messaging;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import tn.arene.ms5.application.usecase.AnalyzeSimilarity;

/**
 * Async MS3 -> MS5 : quand une soumission est soumise, déclenche l'analyse de similarité.
 * Message MS3: "SUBMISSION_SUBMITTED:<submissionId>|..."
 */
@Component
@ConditionalOnProperty(name = "ms5.messaging.enabled", havingValue = "true")
public class SubmissionSubmittedListener {

	private static final Logger log = LoggerFactory.getLogger(SubmissionSubmittedListener.class);
	private static final String PREFIX = "SUBMISSION_SUBMITTED:";

	private final AnalyzeSimilarity analyzeSimilarity;

	public SubmissionSubmittedListener(AnalyzeSimilarity analyzeSimilarity) {
		this.analyzeSimilarity = analyzeSimilarity;
	}

	@RabbitListener(queues = Ms5RabbitConfig.SUBMISSION_SUBMITTED_QUEUE)
	public void onSubmissionSubmitted(org.springframework.amqp.core.Message amqpMessage) {
		String message = bodyOf(amqpMessage);
		log.info("Événement AMQP reçu <- {} : {}", Ms5RabbitConfig.SUBMISSION_SUBMITTED_QUEUE, message);
		if (message == null || !message.startsWith(PREFIX)) {
			log.warn("Message ignoré (format inconnu): {}", message);
			return;
		}
		try {
			String payload = message.substring(PREFIX.length()).trim();
			String submissionIdRaw = payload.split("\\|", 2)[0].trim();
			UUID submissionId = UUID.fromString(submissionIdRaw);
			analyzeSimilarity.analyze(new AnalyzeSimilarity.Request(submissionId, null));
			log.info("Analyse de similarité déclenchée pour {}", submissionId);
		} catch (IllegalArgumentException exception) {
			log.warn("Événement SUBMISSION_SUBMITTED invalide : {}", message);
		} catch (Exception exception) {
			// ne pas bloquer la queue; le rapport peut être relancé via POST /api/similarity/analyze
			log.error("Échec analyse similarité pour « {} » : {}", message, exception.getMessage());
		}
	}

	private static String bodyOf(org.springframework.amqp.core.Message amqpMessage) {
		if (amqpMessage == null || amqpMessage.getBody() == null) return null;
		return new String(amqpMessage.getBody(), java.nio.charset.StandardCharsets.UTF_8);
	}
}
