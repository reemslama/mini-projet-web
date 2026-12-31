package tn.arene.reputation.config;

import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String CHALLENGE_PRIZES_QUEUE = "challengePrizesQueue";

    @Bean
    public Queue challengePrizesQueue() {
        return new Queue(CHALLENGE_PRIZES_QUEUE, true);
    }
}
