package tn.arene.reputation.consumer;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.arene.reputation.config.RabbitMQConfig;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.messaging.MessageFields;
import tn.arene.reputation.services.IReputationService;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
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

    /** Toute exception remonte : Spring reessaie, puis le message part dans la file d'erreur. */
    @RabbitListener(queues = RabbitMQConfig.CHALLENGE_PRIZES_QUEUE)
    public void onPrizesAwarded(String message) throws JsonProcessingException {
        JsonNode root = objectMapper.readTree(message);
        UUID challengeId = MessageFields.requiredUuid(root, "challengeId");
        JsonNode winners = root.path("winners");
        if (!winners.isArray() || winners.isEmpty()) {
            throw new IllegalArgumentException("Liste des gagnants absente ou vide : winners");
        }
        // On valide tous les gagnants avant d'en enregistrer un seul
        List<ReputationEventRequest> requests = new ArrayList<>();
        for (JsonNode w : winners) {
            UUID developerId = MessageFields.requiredUuid(w, "developerId");
            int rank = w.path("rank").asInt(1);
            int weight = switch (rank) {
                case 1 -> 150;
                case 2 -> 100;
                default -> 60;
            };
            requests.add(new ReputationEventRequest(
                    ReputationEventType.CHALLENGE_WON,
                    developerId,
                    challengeId,
                    weight,
                    LocalDateTime.now()
            ));
        }
        for (ReputationEventRequest request : requests) {
            boolean applied = reputationService.ingest(request);
            log.info("Prime attribuée traitée dans MS6 : developerId={}, challengeId={}, weight={}, applied={}",
                    request.developerId(), challengeId, request.weight(), applied);
        }
    }
}
