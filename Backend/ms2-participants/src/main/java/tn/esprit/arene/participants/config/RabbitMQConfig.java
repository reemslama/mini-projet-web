package tn.esprit.arene.participants.config;

import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String CHALLENGE_PUBLISHED_QUEUE = "challengePublishedQueue";
    public static final String ARENE_EXCHANGE = "arene.events";

    @Bean
    public Queue challengePublishedQueue() {
        return new Queue(CHALLENGE_PUBLISHED_QUEUE, true);
    }

    @Bean
    public TopicExchange areneEventsExchange() {
        return new TopicExchange(ARENE_EXCHANGE, true, false);
    }
}
