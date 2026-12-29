package tn.arene.soumission.messaging;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpConnectException;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessagePostProcessor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;

import tn.arene.soumission.config.RabbitMQConfig;
import tn.arene.soumission.config.RabbitSecurityConfig;
import tn.arene.soumission.entities.Submission;

/**
 * Émetteur d'événements asynchrones (RabbitMQ).
 *
 * <p>Publication « fire-and-forget » : une indisponibilité du broker est journalisée
 * sans faire échouer la requête HTTP en cours. Le JWT courant (SecurityContext) est
 * propagé dans le header AMQP « Authorization » pour que le consommateur puisse
 * restaurer les mêmes rôles que l'appelant HTTP.</p>
 */
@Service
public class SubmissionEventProducer {

	private static final Logger log = LoggerFactory.getLogger(SubmissionEventProducer.class);

	private final RabbitTemplate rabbitTemplate;

	public SubmissionEventProducer(RabbitTemplate rabbitTemplate) {
		this.rabbitTemplate = rabbitTemplate;
	}

	/** Async #1: notifier la création d'une soumission (audit / autres services). */
	public void publishSubmissionCreated(Submission submission) {
		String message = "SUBMISSION_CREATED:" + submission.getId()
				+ "|challenge=" + submission.getChallengeId()
				+ "|applicant=" + submission.getApplicantId();
		publish(RabbitMQConfig.SUBMISSION_CREATED_QUEUE, message);
	}

	/** Async #2: notifier la soumission figée pour déclencher la vérification (MS5). */
	public void publishSubmissionSubmitted(Submission submission) {
		String message = "SUBMISSION_SUBMITTED:" + submission.getId()
				+ "|challenge=" + submission.getChallengeId()
				+ "|applicant=" + submission.getApplicantId()
				+ "|commit=" + submission.getCommitSha();
		publish(RabbitMQConfig.SUBMISSION_SUBMITTED_QUEUE, message);
	}

	/** Async #3: commander la clôture d'un défi (retrait des brouillons par ce même MS). */
	public void publishCloseSubmissions(UUID challengeId) {
		String message = "CLOSE_SUBMISSIONS:" + challengeId;
		publish(RabbitMQConfig.SUBMISSION_COMMAND_QUEUE, message);
	}

	private void publish(String queue, String message) {
		try {
			MessagePostProcessor postProcessor = authorizationPostProcessor();
			rabbitTemplate.convertAndSend("", queue, message, postProcessor);
			log.info("Event AMQP envoyé -> {} : {}", queue, message);
		} catch (AmqpConnectException connectionException) {
			log.warn("Broker AMQP injoignable, événement non publié sur {} : {}", queue, message);
		} catch (AmqpException exception) {
			log.warn("Échec publication AMQP sur {} ({}) : {}", queue, exception.getMessage(), message);
		}
	}

	/** Attache le JWT courant (SecurityContext) au header AMQP « Authorization ». */
	private MessagePostProcessor authorizationPostProcessor() {
		return new MessagePostProcessor() {
			@Override
			public Message postProcessMessage(Message message) {
				Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
				if (authentication instanceof JwtAuthenticationToken jwt && authentication.isAuthenticated()) {
					message.getMessageProperties()
							.setHeader(RabbitSecurityConfig.AUTHORIZATION_HEADER, "Bearer " + jwt.getToken().getTokenValue());
					log.debug("JWT propagé dans le message AMQP -> {}", RabbitSecurityConfig.AUTHORIZATION_HEADER);
				}
				return message;
			}
		};
	}
}
