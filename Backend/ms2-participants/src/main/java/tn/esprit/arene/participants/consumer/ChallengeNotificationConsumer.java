package tn.esprit.arene.participants.consumer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.esprit.arene.participants.config.RabbitMQConfig;

@Service
public class ChallengeNotificationConsumer {

    private static final Logger log = LoggerFactory.getLogger(ChallengeNotificationConsumer.class);
    private final ObjectMapper objectMapper;

    public ChallengeNotificationConsumer(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = RabbitMQConfig.CHALLENGE_PUBLISHED_QUEUE)
    public void onChallengePublished(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String title = node.path("title").asText("Nouveau défi");
            String challengeId = node.path("challengeId").asText("");
            double prizePool = node.path("totalPrizePool").asDouble(0.0);
            String currency = node.path("currency").asText("EUR");
            log.info("==================================================");
            log.info("NOUVELLE NOTIFICATION DÉFI PUBLIÉ (MS1 -> MS2)");
            log.info("Défi : '{}' (id={}) | Cagnotte : {} {}", title, challengeId, prizePool, currency);
            log.info("==================================================");
        } catch (Exception e) {
            log.info("Notification RabbitMQ reçue dans MS2 : {}", message);
        }
    }
}
