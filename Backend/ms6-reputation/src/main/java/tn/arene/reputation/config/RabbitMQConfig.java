package tn.arene.reputation.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.retry.MessageRecoverer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tn.arene.reputation.messaging.ErrorQueueRecoverer;

@Configuration
public class RabbitMQConfig {

    public static final String CHALLENGE_PRIZES_QUEUE = "challengePrizesQueue";
    public static final String FORGE_EXCHANGE = "forge.exchange";
    public static final String WINNER_QUEUE = "ms6.winner.declared.queue";
    public static final String WINNER_KEY = "winner.declared";
    public static final String EVALUATION_QUEUE = "reputation.evaluation.queue";
    public static final String EVALUATION_KEY = "evaluation.completed";
    public static final String ERROR_QUEUE = "ms6.error.queue";

    @Bean
    public Queue challengePrizesQueue() {
        return new Queue(CHALLENGE_PRIZES_QUEUE, true);
    }

    @Bean
    public TopicExchange forgeExchange() {
        return new TopicExchange(FORGE_EXCHANGE, true, false);
    }

    @Bean
    public Queue ms6WinnerQueue() {
        return new Queue(WINNER_QUEUE, true);
    }

    @Bean
    public Binding ms6WinnerBinding() {
        return BindingBuilder.bind(ms6WinnerQueue()).to(forgeExchange()).with(WINNER_KEY);
    }

    /** Déclarée aussi par MS4 : durable et sans argument des deux côtés, sinon RabbitMQ refuse la déclaration. */
    @Bean
    public Queue ms6EvaluationQueue() {
        return new Queue(EVALUATION_QUEUE, true);
    }

    @Bean
    public Binding ms6EvaluationBinding() {
        return BindingBuilder.bind(ms6EvaluationQueue()).to(forgeExchange()).with(EVALUATION_KEY);
    }

    /** File d'erreur propre a MS6 : messages en échec après toutes les tentatives. */
    @Bean
    public Queue ms6ErrorQueue() {
        return new Queue(ERROR_QUEUE, true);
    }

    /** Appelé après la dernière tentative (voir spring.rabbitmq.listener.simple.retry.*). */
    @Bean
    public MessageRecoverer ms6MessageRecoverer(RabbitTemplate rabbitTemplate) {
        return new ErrorQueueRecoverer(rabbitTemplate, ERROR_QUEUE);
    }
}
