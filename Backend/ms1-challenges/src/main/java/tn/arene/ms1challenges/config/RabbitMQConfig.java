package tn.arene.ms1challenges.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String ARENE_EXCHANGE = "arene.events";
    public static final String FORGE_EXCHANGE = "forge.exchange";
    public static final String WINNER_QUEUE = "ms1.winner.declared.queue";
    public static final String WINNER_KEY = "winner.declared";

    @Bean
    public TopicExchange areneEventsExchange() {
        return new TopicExchange(ARENE_EXCHANGE, true, false);
    }

    @Bean
    public TopicExchange forgeExchange() {
        return new TopicExchange(FORGE_EXCHANGE, true, false);
    }

    @Bean
    public Queue ms1WinnerQueue() {
        return new Queue(WINNER_QUEUE, true);
    }

    @Bean
    public Binding ms1WinnerBinding() {
        return BindingBuilder.bind(ms1WinnerQueue()).to(forgeExchange()).with(WINNER_KEY);
    }
}
