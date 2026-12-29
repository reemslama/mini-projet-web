package tn.arene.ms5.adapter.messaging;

import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Transport RabbitMQ de MS5 (activé par ms5.messaging.enabled=true en profil prod).
 * La file « submission.submitted.queue » est déclarée par MS3 et consommée par MS5 ;
 * l'exchange « arene.exchange » reçoit les événements de l'outbox MS5.
 */
@Configuration
@ConditionalOnProperty(name = "ms5.messaging.enabled", havingValue = "true")
public class Ms5RabbitConfig {

	public static final String SUBMISSION_SUBMITTED_QUEUE = "submission.submitted.queue";
	public static final String ARENE_EXCHANGE = "arene.exchange";

	@Bean
	public Queue ms5SubmissionSubmittedQueue() {
		return new Queue(SUBMISSION_SUBMITTED_QUEUE, true);
	}

	@Bean
	public TopicExchange areneExchange() {
		return new TopicExchange(ARENE_EXCHANGE, true, false);
	}
}
