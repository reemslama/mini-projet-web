package tn.arene.reputation.messaging;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.reputation.config.RabbitMQConfig;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.services.IReputationService;

/** Transforme les evaluation.completed de MS4 en SUBMISSION_PASSED ou SUBMISSION_REJECTED selon le seuil. */
@Component
public class EvaluationCompletedListener {

    private static final Logger log = LoggerFactory.getLogger(EvaluationCompletedListener.class);

    private final IReputationService reputationService;
    private final ObjectMapper objectMapper;
    private final double passThreshold;

    public EvaluationCompletedListener(IReputationService reputationService, ObjectMapper objectMapper,
                                       @Value("${reputation.pass-threshold}") double passThreshold) {
        this.reputationService = reputationService;
        this.objectMapper = objectMapper;
        this.passThreshold = passThreshold;
    }

    @RabbitListener(queues = RabbitMQConfig.EVALUATION_QUEUE)
    public void onEvaluationCompleted(Message message) {
        try {
            String body = new String(message.getBody(), StandardCharsets.UTF_8);
            JsonNode json = objectMapper.readTree(body);
            String applicantRaw = json.path("applicantId").asText(null);
            String challengeRaw = json.path("challengeId").asText(null);
            JsonNode score = json.path("weightedScore");
            // Une note absente ne doit pas devenir 0, sinon on enregistrerait un faux rejet
            if (applicantRaw == null || challengeRaw == null || !score.isNumber()) {
                log.warn("evaluation.completed incomplet : {}", body);
                return;
            }
            // applicantId (MS4) correspond au developerId de MS6
            UUID developerId = UUID.fromString(applicantRaw);
            UUID challengeId = UUID.fromString(challengeRaw);
            ReputationEventType type = score.asDouble() >= passThreshold
                    ? ReputationEventType.SUBMISSION_PASSED
                    : ReputationEventType.SUBMISSION_REJECTED;
            boolean applied = reputationService.ingest(new ReputationEventRequest(
                    type, developerId, challengeId, null, LocalDateTime.now()));
            log.info("evaluation.completed traité (type={}, developer={}, challenge={}, applied={})",
                    type, developerId, challengeId, applied);
        } catch (Exception exception) {
            log.error("Échec traitement evaluation.completed : {}", exception.getMessage());
        }
    }
}
