package tn.arene.soumission.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

import tn.arene.soumission.config.RabbitMQConfig;
import tn.arene.soumission.entities.Submission;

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
		rabbitTemplate.convertAndSend(RabbitMQConfig.SUBMISSION_CREATED_QUEUE, message);
		log.info("Event AMQP envoyé -> {} : {}", RabbitMQConfig.SUBMISSION_CREATED_QUEUE, message);
	}

	/** Async #2: notifier la soumission figée pour déclencher la vérification (MS5). */
	public void publishSubmissionSubmitted(Submission submission) {
		String message = "SUBMISSION_SUBMITTED:" + submission.getId()
				+ "|challenge=" + submission.getChallengeId()
				+ "|applicant=" + submission.getApplicantId()
				+ "|commit=" + submission.getCommitSha();
		rabbitTemplate.convertAndSend(RabbitMQConfig.SUBMISSION_SUBMITTED_QUEUE, message);
		log.info("Event AMQP envoyé -> {} : {}", RabbitMQConfig.SUBMISSION_SUBMITTED_QUEUE, message);
	}
}
