package tn.arene.ms5.adapter.messaging;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SimilarityEventConfig {

    public static final String ARENE_EXCHANGE = "arene.events";

    @Bean
    public TopicExchange areneEventsExchange() {
        return new TopicExchange(ARENE_EXCHANGE, true, false);
    }
}
