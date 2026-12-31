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

import com.fasterxml.jackson.core.JsonProcessingException;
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

    /** Toute exception remonte : Spring reessaie, puis le message part dans la file d'erreur. */
    @RabbitListener(queues = RabbitMQConfig.EVALUATION_QUEUE)
    public void onEvaluationCompleted(Message message) throws JsonProcessingException {
        JsonNode json = objectMapper.readTree(new String(message.getBody(), StandardCharsets.UTF_8));
        // applicantId (MS4) correspond au developerId de MS6
        UUID developerId = MessageFields.requiredUuid(json, "applicantId");
        UUID challengeId = MessageFields.requiredUuid(json, "challengeId");
        // Une note absente ne doit pas devenir 0, sinon on enregistrerait un faux rejet
        double score = MessageFields.requiredNumber(json, "weightedScore");
        ReputationEventType type = score >= passThreshold
                ? ReputationEventType.SUBMISSION_PASSED
                : ReputationEventType.SUBMISSION_REJECTED;
        boolean applied = reputationService.ingest(new ReputationEventRequest(
                type, developerId, challengeId, null, LocalDateTime.now()));
        log.info("evaluation.completed traité (type={}, developer={}, challenge={}, applied={})",
                type, developerId, challengeId, applied);
    }
}
