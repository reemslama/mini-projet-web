package tn.arene.reputation.consumer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.arene.reputation.config.RabbitMQConfig;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.services.IReputationService;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class ChallengePrizesConsumer {

    private static final Logger log = LoggerFactory.getLogger(ChallengePrizesConsumer.class);
    private final IReputationService reputationService;
    private final ObjectMapper objectMapper;

    public ChallengePrizesConsumer(IReputationService reputationService, ObjectMapper objectMapper) {
        this.reputationService = reputationService;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = RabbitMQConfig.CHALLENGE_PRIZES_QUEUE)
    public void onPrizesAwarded(String message) {
        try {
            JsonNode root = objectMapper.readTree(message);
            String challengeIdRaw = root.path("challengeId").asText(null);
            if (challengeIdRaw == null || challengeIdRaw.isBlank()) {
                return;
            }
            UUID challengeId = UUID.fromString(challengeIdRaw);
            JsonNode winners = root.path("winners");
            if (!winners.isArray()) {
                return;
            }
            for (JsonNode w : winners) {
                String devIdRaw = w.path("developerId").asText(null);
                int rank = w.path("rank").asInt(1);
                if (devIdRaw == null || devIdRaw.isBlank()) {
                    continue;
                }
                UUID developerId = UUID.fromString(devIdRaw);
                int weight = switch (rank) {
                    case 1 -> 150;
                    case 2 -> 100;
                    default -> 60;
                };
                boolean applied = reputationService.ingest(new ReputationEventRequest(
                        ReputationEventType.CHALLENGE_WON,
                        developerId,
                        challengeId,
                        weight,
                        LocalDateTime.now()
                ));
                log.info("Prime attribuée traitée dans MS6 : developerId={}, challengeId={}, rank={}, applied={}",
                        developerId, challengeId, rank, applied);
            }
        } catch (Exception e) {
            log.error("Erreur lors du traitement de challengePrizesQueue dans MS6 : {}", message, e);
        }
    }
}
