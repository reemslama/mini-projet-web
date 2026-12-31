package tn.esprit.arene.participants.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.DefaultJackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Topologie RabbitMQ de MS2 : un exchange "topic" commun à toute l'équipe (arene.events),
 * et une queue PAR événement consommé par MS2.
 * Convention : routing key = nom de l'événement.
 */
@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "arene.events";
    public static final String Q_CHALLENGE_PUBLISHED = "ms2.challenge.published";
    public static final String Q_WINNERS_DECLARED = "ms2.winners.declared";

    @Bean
    TopicExchange areneExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    Queue challengePublishedQueue() {
        return QueueBuilder.durable(Q_CHALLENGE_PUBLISHED).build();
    }

    @Bean
    Queue winnersDeclaredQueue() {
        return QueueBuilder.durable(Q_WINNERS_DECLARED).build();
    }

    @Bean
    Binding challengePublishedBinding() {
        return BindingBuilder.bind(challengePublishedQueue()).to(areneExchange()).with("challenge.published");
    }

    @Bean
    Binding winnersDeclaredBinding() {
        return BindingBuilder.bind(winnersDeclaredQueue()).to(areneExchange()).with("winners.declared");
    }

    /**
     * Messages en JSON. On réutilise l'ObjectMapper de Spring Boot : les dates sont écrites en ISO-8601
     * ("2026-12-10T22:30:00") et non en tableau [2026,12,10,...], ce qui est lisible par les autres services.
     * INFERRED = le type vient du paramètre du listener, les services n'ont donc pas à partager de classes.
     */
    @Bean
    MessageConverter jsonMessageConverter(ObjectMapper objectMapper) {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter(objectMapper);
        DefaultJackson2JavaTypeMapper mapper = new DefaultJackson2JavaTypeMapper();
        mapper.setTypePrecedence(Jackson2JavaTypeMapper.TypePrecedence.INFERRED);
        mapper.setTrustedPackages("*");
        converter.setJavaTypeMapper(mapper);
        return converter;
    }
}
