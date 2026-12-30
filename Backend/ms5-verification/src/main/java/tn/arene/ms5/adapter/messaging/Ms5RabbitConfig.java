package tn.arene.ms5.adapter.messaging;

import org.springframework.amqp.core.Queue;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(name = "ms5.messaging.enabled", havingValue = "true")
public class Ms5RabbitConfig {

	public static final String SUBMISSION_SUBMITTED_QUEUE = "submission.submitted.queue";

	@Bean
	public Queue ms5SubmissionSubmittedQueue() {
		return new Queue(SUBMISSION_SUBMITTED_QUEUE, true);
	}
}
