package tn.arene.reputation.messaging;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.reputation.config.RabbitMQConfig;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.services.IReputationService;

/** Turns MS4 winners.declared events into CHALLENGE_WON reputation events (idempotent). */
@Component
public class WinnerDeclaredListener {

    private static final Logger log = LoggerFactory.getLogger(WinnerDeclaredListener.class);

    private final IReputationService reputationService;
    private final ObjectMapper objectMapper;

    public WinnerDeclaredListener(IReputationService reputationService, ObjectMapper objectMapper) {
        this.reputationService = reputationService;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = RabbitMQConfig.WINNER_QUEUE)
    public void onWinnerDeclared(Message message) {
        try {
            String body = new String(message.getBody(), StandardCharsets.UTF_8);
            JsonNode json = objectMapper.readTree(body);
            String applicantRaw = json.path("applicantId").asText(null);
            String challengeRaw = json.path("challengeId").asText(null);
            if (applicantRaw == null || challengeRaw == null) {
                log.warn("winner.declared incomplet : {}", body);
                return;
            }
            UUID developerId = UUID.fromString(applicantRaw);
            UUID challengeId = UUID.fromString(challengeRaw);
            boolean applied = reputationService.ingest(new ReputationEventRequest(
                    ReputationEventType.CHALLENGE_WON,
                    developerId,
                    challengeId,
                    null,
                    LocalDateTime.now()
            ));
            log.info("winner.declared traité (developer={}, challenge={}, applied={})",
                    developerId, challengeId, applied);
        } catch (Exception exception) {
            log.error("Échec traitement winner.declared : {}", exception.getMessage());
        }
    }
}
