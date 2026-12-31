package tn.esprit.arene.participants.config;

import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String CHALLENGE_PUBLISHED_QUEUE = "challengePublishedQueue";

    @Bean
    public Queue challengePublishedQueue() {
        return new Queue(CHALLENGE_PUBLISHED_QUEUE, true);
    }
}
