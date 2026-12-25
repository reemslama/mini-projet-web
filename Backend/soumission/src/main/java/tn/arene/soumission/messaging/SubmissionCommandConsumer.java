package tn.arene.soumission.messaging;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

import tn.arene.soumission.config.RabbitMQConfig;
import tn.arene.soumission.services.ISubmissionService;

@Service
public class SubmissionCommandConsumer {

	private static final Logger log = LoggerFactory.getLogger(SubmissionCommandConsumer.class);

	private final ISubmissionService submissionService;

	public SubmissionCommandConsumer(ISubmissionService submissionService) {
		this.submissionService = submissionService;
	}

	/**
	 * Async #3: consomme une commande de fermeture des soumissions d'un défi.
	 * Format attendu: CLOSE_SUBMISSIONS:<challengeId>
	 * Logique métier: quand un défi est clôturé, les brouillons sont retirés.
	 */
	@RabbitListener(queues = RabbitMQConfig.SUBMISSION_COMMAND_QUEUE)
	public void handleCommand(String message) {
		log.info("Message AMQP reçu <- {} : {}", RabbitMQConfig.SUBMISSION_COMMAND_QUEUE, message);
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
	}
}
