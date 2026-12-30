package tn.arene.ms1challenges.messaging;

import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms1challenges.config.RabbitMQConfig;

/** Publishes challenge lifecycle events to the Arène topic exchange. */
@Component
public class ChallengeEventProducer {

    private static final Logger log = LoggerFactory.getLogger(ChallengeEventProducer.class);

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public ChallengeEventProducer(RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishChallengePublished(UUID challengeId) {
        publish("challenge.published", Map.of("challengeId", challengeId.toString()));
    }

    private void publish(String routingKey, Map<String, Object> payload) {
        try {
            String message = objectMapper.writeValueAsString(payload);
            rabbitTemplate.convertAndSend(RabbitMQConfig.ARENE_EXCHANGE, routingKey, message);
            log.info("Event AMQP envoyé -> {} : {}", routingKey, message);
        } catch (AmqpException exception) {
            log.warn("Broker AMQP indisponible, événement {} non publié : {}", routingKey, exception.getMessage());
        } catch (Exception exception) {
            log.warn("Échec de publication de l'événement {} : {}", routingKey, exception.getMessage());
        }
    }
}
