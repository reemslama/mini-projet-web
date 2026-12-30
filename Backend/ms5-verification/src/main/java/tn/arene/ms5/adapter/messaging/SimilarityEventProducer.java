package tn.arene.ms5.adapter.messaging;

import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms5.domain.SimilarityReport;

/** Emits similarity.flagged when a report crosses the configured threshold (never auto-rejects). */
@Component
public class SimilarityEventProducer {

    private static final Logger log = LoggerFactory.getLogger(SimilarityEventProducer.class);

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public SimilarityEventProducer(RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishFlagged(SimilarityReport report) {
        if (report == null || !report.isFlagged()) return;
        try {
            Map<String, Object> payload = Map.of(
                    "submissionId", String.valueOf(report.getSubmissionId()),
                    "challengeId", String.valueOf(report.getChallengeId()),
                    "maxSimilarity", report.getMaxSimilarity()
            );
            rabbitTemplate.convertAndSend(
                    SimilarityEventConfig.ARENE_EXCHANGE,
                    "similarity.flagged",
                    objectMapper.writeValueAsString(payload)
            );
            log.info("similarity.flagged publié pour {} (max={})",
                    report.getSubmissionId(), report.getMaxSimilarity());
        } catch (AmqpException exception) {
            log.warn("Broker AMQP indisponible, similarity.flagged non publié : {}", exception.getMessage());
        } catch (Exception exception) {
            log.warn("Échec publication similarity.flagged : {}", exception.getMessage());
        }
    }
}
