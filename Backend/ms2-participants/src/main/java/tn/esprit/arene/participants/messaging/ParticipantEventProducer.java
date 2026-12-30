package tn.esprit.arene.participants.messaging;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import tn.esprit.arene.participants.config.RabbitMQConfig;
import tn.esprit.arene.participants.entity.Candidature;

/** Publishes participant/application domain events to the Arène topic exchange. */
@Component
public class ParticipantEventProducer {

    private static final Logger log = LoggerFactory.getLogger(ParticipantEventProducer.class);

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public ParticipantEventProducer(RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishApplicationRegistered(Candidature application) {
        try {
            Map<String, Object> payload = Map.of(
                    "applicationId", String.valueOf(application.getId()),
                    "challengeId", String.valueOf(application.getChallengeId()),
                    "deposantId", application.getDeposant() != null ? String.valueOf(application.getDeposant().getId()) : "",
                    "type", application.getType() != null ? application.getType().name() : "",
                    "status", application.getStatut() != null ? application.getStatut().name() : ""
            );
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.ARENE_EXCHANGE,
                    "application.registered",
                    objectMapper.writeValueAsString(payload)
            );
            log.info("Event AMQP envoyé -> application.registered : {}", payload);
        } catch (AmqpException exception) {
            log.warn("Broker AMQP indisponible, application.registered non publié : {}", exception.getMessage());
        } catch (Exception exception) {
            log.warn("Échec publication application.registered : {}", exception.getMessage());
        }
    }
}
