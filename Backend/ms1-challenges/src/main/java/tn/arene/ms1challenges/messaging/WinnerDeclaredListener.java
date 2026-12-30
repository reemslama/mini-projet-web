package tn.arene.ms1challenges.messaging;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms1challenges.config.RabbitMQConfig;
import tn.arene.ms1challenges.entities.Challenge;
import tn.arene.ms1challenges.entities.ChallengeStatus;
import tn.arene.ms1challenges.repositories.ChallengeRepository;

/** Closes a challenge when MS4 declares winners for it (idempotent). */
@Component
public class WinnerDeclaredListener {

    private static final Logger log = LoggerFactory.getLogger(WinnerDeclaredListener.class);

    private final ChallengeRepository challengeRepository;
    private final ObjectMapper objectMapper;

    public WinnerDeclaredListener(ChallengeRepository challengeRepository, ObjectMapper objectMapper) {
        this.challengeRepository = challengeRepository;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = RabbitMQConfig.WINNER_QUEUE)
    public void onWinnerDeclared(Message message) {
        try {
            String body = new String(message.getBody(), StandardCharsets.UTF_8);
            JsonNode json = objectMapper.readTree(body);
            String challengeIdRaw = json.path("challengeId").asText(null);
            if (challengeIdRaw == null || challengeIdRaw.isBlank()) {
                log.warn("winner.declared sans challengeId : {}", body);
                return;
            }
            UUID challengeId = UUID.fromString(challengeIdRaw);
            Challenge challenge = challengeRepository.findById(challengeId).orElse(null);
            if (challenge == null) {
                log.warn("winner.declared pour un défi inconnu : {}", challengeId);
                return;
            }
            if (challenge.getStatus() != ChallengeStatus.CLOSED) {
                challenge.setStatus(ChallengeStatus.CLOSED);
                challengeRepository.save(challenge);
                log.info("Défi {} clôturé suite à winners.declared", challengeId);
            }
        } catch (Exception exception) {
            log.error("Échec traitement winner.declared : {}", exception.getMessage());
        }
    }
}
