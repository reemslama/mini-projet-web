package tn.arene.ms1challenges.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import tn.arene.ms1challenges.config.RabbitMQConfig;
import tn.arene.ms1challenges.dto.ChallengePodiumResponse;
import tn.arene.ms1challenges.entities.Challenge;
import tn.arene.ms1challenges.entities.Prize;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Publishes challenge lifecycle events both to the Arène topic exchange and to the demo queues. */
@Service
@RequiredArgsConstructor
@Slf4j
public class ChallengeEventProducer {

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public void publishChallengePublished(Challenge challenge) {
        double totalPool = challenge.getPrizes() == null ? 0.0
                : challenge.getPrizes().stream().mapToDouble(Prize::getAmount).sum();
        String currency = (challenge.getPrizes() != null && !challenge.getPrizes().isEmpty())
                ? challenge.getPrizes().get(0).getCurrency()
                : "EUR";

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventType", "CHALLENGE_PUBLISHED");
        payload.put("challengeId", challenge.getId().toString());
        payload.put("title", challenge.getTitle());
        payload.put("deadline", challenge.getDeadline() != null ? challenge.getDeadline().toString() : null);
        payload.put("totalPrizePool", totalPool);
        payload.put("currency", currency);
        payload.put("tags", challenge.getTags());
        payload.put("publishedAt", LocalDateTime.now().toString());

        sendJson(RabbitMQConfig.CHALLENGE_PUBLISHED_QUEUE, payload);
    }

    public void publishChallengePublished(UUID challengeId) {
        publish("challenge.published", Map.of("challengeId", challengeId.toString()));
    }

    public void publishPrizesAwarded(Challenge challenge, List<ChallengePodiumResponse.PodiumEntry> podium) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventType", "CHALLENGE_PRIZES_AWARDED");
        payload.put("challengeId", challenge.getId().toString());
        payload.put("challengeTitle", challenge.getTitle());
        payload.put("awardedAt", LocalDateTime.now().toString());
        payload.put("winners", podium.stream().map(entry -> Map.of(
                "rank", entry.rank(),
                "developerId", entry.developerId().toString(),
                "developerName", entry.developerName(),
                "prizeAmount", entry.prizeAmount(),
                "currency", entry.currency(),
                "evaluationScore", entry.evaluationScore()
        )).toList());

        sendJson(RabbitMQConfig.CHALLENGE_PRIZES_QUEUE, payload);
    }

    public void publishVerdictSimulation(String submissionId, String challengeId, String applicantId, String verdict) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventType", "VERDICT_COMPLETED");
        payload.put("submissionId", submissionId);
        payload.put("challengeId", challengeId);
        payload.put("applicantId", applicantId);
        payload.put("verdict", verdict);
        payload.put("occurredAt", LocalDateTime.now().toString());

        sendJson(RabbitMQConfig.VERDICT_NOTIFICATION_QUEUE, payload);
    }

    private void sendJson(String queueName, Map<String, Object> payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            rabbitTemplate.convertAndSend(queueName, json);
            log.info("Événement publié sur RabbitMQ [{}] : {}", queueName, json);
        } catch (JsonProcessingException e) {
            log.error("Erreur de sérialisation JSON pour la queue {}", queueName, e);
        } catch (Exception e) {
            log.warn("RabbitMQ indisponible lors de la publication sur [{}] : {}", queueName, e.getMessage());
        }
    }

    private void publish(String routingKey, Map<String, Object> payload) {
        try {
            String message = objectMapper.writeValueAsString(payload);
            rabbitTemplate.convertAndSend(RabbitMQConfig.ARENE_EXCHANGE, routingKey, message);
            log.info("Event AMQP envoyé -> {} : {}", routingKey, message);
        } catch (Exception exception) {
            log.warn("Échec de publication de l'événement {} : {}", routingKey, exception.getMessage());
        }
    }
}
