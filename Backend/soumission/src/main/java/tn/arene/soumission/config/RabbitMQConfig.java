package tn.arene.soumission.config;

import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

	public static final String SUBMISSION_CREATED_QUEUE = "submission.created.queue";
	public static final String SUBMISSION_SUBMITTED_QUEUE = "submission.submitted.queue";
	public static final String SUBMISSION_COMMAND_QUEUE = "submission.command.queue";

	@Bean
	public Queue submissionCreatedQueue() {
		return new Queue(SUBMISSION_CREATED_QUEUE, true);
	}

	@Bean
	public Queue submissionSubmittedQueue() {
		return new Queue(SUBMISSION_SUBMITTED_QUEUE, true);
	}

	@Bean
	public Queue submissionCommandQueue() {
		return new Queue(SUBMISSION_COMMAND_QUEUE, true);
	}
}
