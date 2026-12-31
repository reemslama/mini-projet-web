package tn.arene.ms1challenges.messaging;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.arene.ms1challenges.config.RabbitMQConfig;
import tn.arene.ms1challenges.entities.Challenge;
import tn.arene.ms1challenges.entities.ChallengeStatus;
import tn.arene.ms1challenges.repositories.ChallengeRepository;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChallengeEventConsumer {

    private final ChallengeRepository challengeRepository;
    private final ObjectMapper objectMapper;

    /**
     * Async 3: Réception d'un verdict de vérification (MS3/MS5).
     * Lorsqu'une première soumission obtient PASSED sur un défi PUBLISHED,
     * MS1 fait passer le défi en IN_PROGRESS.
     */
    @RabbitListener(queues = RabbitMQConfig.VERDICT_NOTIFICATION_QUEUE)
    @Transactional
    public void onVerdictCompleted(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String challengeIdRaw = node.path("challengeId").asText(null);
            String verdict = node.path("verdict").asText("");
            if (challengeIdRaw == null || challengeIdRaw.isBlank()) {
                log.warn("Message verdict ignoré (challengeId absent) : {}", message);
                return;
            }
            UUID challengeId = UUID.fromString(challengeIdRaw);
            Challenge challenge = challengeRepository.findById(challengeId).orElse(null);
            if (challenge == null) {
                log.warn("Défi introuvable pour le verdict reçu : {}", challengeId);
                return;
            }
            if ("PASSED".equalsIgnoreCase(verdict) && challenge.getStatus() == ChallengeStatus.PUBLISHED) {
                challenge.setStatus(ChallengeStatus.IN_PROGRESS);
                challengeRepository.save(challenge);
                log.info("Défi {} ('{}') passé automatiquement à IN_PROGRESS suite à un verdict PASSED.",
                        challengeId, challenge.getTitle());
            } else {
                log.info("Verdict {} reçu pour le défi {} (statut actuel : {}).",
                        verdict, challengeId, challenge.getStatus());
            }
        } catch (Exception e) {
            log.error("Erreur lors du traitement du verdict RabbitMQ : {}", message, e);
        }
    }

    /**
     * Réception d'un rappel d'échéance envoyé par le microservice partagé Node.js (ms-notifications).
     * Si la deadline est dépassée et que le défi est encore ouvert, MS1 le clôture automatiquement.
     */
    @RabbitListener(queues = RabbitMQConfig.CHALLENGE_DEADLINE_QUEUE)
    @Transactional
    public void onDeadlineReminder(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String challengeIdRaw = node.path("challengeId").asText(null);
            if (challengeIdRaw == null || challengeIdRaw.isBlank()) {
                return;
            }
            UUID challengeId = UUID.fromString(challengeIdRaw);
            Challenge challenge = challengeRepository.findById(challengeId).orElse(null);
            if (challenge == null) {
                return;
            }
            if (challenge.getDeadline() != null && LocalDateTime.now().isAfter(challenge.getDeadline())
                    && (challenge.getStatus() == ChallengeStatus.PUBLISHED
                    || challenge.getStatus() == ChallengeStatus.IN_PROGRESS)) {
                challenge.setStatus(ChallengeStatus.CLOSED);
                challengeRepository.save(challenge);
                log.info("Défi {} ('{}') clôturé automatiquement suite au rappel d'échéance dépassée.",
                        challengeId, challenge.getTitle());
            } else {
                log.info("Rappel d'échéance reçu pour le défi {} ('{}') — échéance : {}",
                        challengeId, challenge.getTitle(), challenge.getDeadline());
            }
        } catch (Exception e) {
            log.error("Erreur lors du traitement du rappel d'échéance RabbitMQ : {}", message, e);
        }
    }
}
