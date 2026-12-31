package tn.arene.ms1challenges.config;

import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String CHALLENGE_PUBLISHED_QUEUE = "challengePublishedQueue";
    public static final String CHALLENGE_PRIZES_QUEUE = "challengePrizesQueue";
    public static final String VERDICT_NOTIFICATION_QUEUE = "verdictNotificationQueue";
    public static final String CHALLENGE_DEADLINE_QUEUE = "challengeDeadlineQueue";

    @Bean
    public Queue challengePublishedQueue() {
        return new Queue(CHALLENGE_PUBLISHED_QUEUE, true);
    }

    @Bean
    public Queue challengePrizesQueue() {
        return new Queue(CHALLENGE_PRIZES_QUEUE, true);
    }

    @Bean
    public Queue verdictNotificationQueue() {
        return new Queue(VERDICT_NOTIFICATION_QUEUE, true);
    }

    @Bean
    public Queue challengeDeadlineQueue() {
        return new Queue(CHALLENGE_DEADLINE_QUEUE, true);
    }
}
