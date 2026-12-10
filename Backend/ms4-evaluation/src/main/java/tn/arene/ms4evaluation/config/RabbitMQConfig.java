package tn.arene.ms4evaluation.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "forge.exchange";

    public static final String SUBMISSION_QUEUE =
            "evaluation.submission.queue";

    public static final String REPUTATION_QUEUE =
            "reputation.evaluation.queue";

    public static final String WINNER_QUEUE =
            "challenge.winner.queue";

    public static final String SUBMISSION_KEY =
            "submission.eligible";

    public static final String EVALUATION_KEY =
            "evaluation.completed";

    public static final String WINNER_KEY =
            "winner.declared";

    @Bean
    public TopicExchange forgeExchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    public Queue submissionQueue() {
        return new Queue(SUBMISSION_QUEUE, true);
    }

    @Bean
    public Queue reputationQueue() {
        return new Queue(REPUTATION_QUEUE, true);
    }

    @Bean
    public Queue winnerQueue() {
        return new Queue(WINNER_QUEUE, true);
    }

    @Bean
    public Binding submissionBinding() {
        return BindingBuilder.bind(submissionQueue())
                .to(forgeExchange())
                .with(SUBMISSION_KEY);
    }

    @Bean
    public Binding reputationBinding() {
        return BindingBuilder.bind(reputationQueue())
                .to(forgeExchange())
                .with(EVALUATION_KEY);
    }

    @Bean
    public Binding winnerBinding() {
        return BindingBuilder.bind(winnerQueue())
                .to(forgeExchange())
                .with(WINNER_KEY);
    }

    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}