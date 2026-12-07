package tn.esprit.arene.participants.service;

import feign.FeignException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.stereotype.Service;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.exception.RemoteResourceNotFoundException;

import java.util.UUID;

/**
 * Service d'enrichissement vers MS1 protégé par Resilience4j (Bonus atelier) :
 * en lecture, retourne une note de repli si MS1 est temporairement indisponible.
 */
@Service
public class ChallengeEnrichmentService {

    private final ChallengeClient challengeClient;

    public ChallengeEnrichmentService(ChallengeClient challengeClient) {
        this.challengeClient = challengeClient;
    }

    public record ChallengeEnrichmentResult(ChallengeDto challenge, String statusNote) {
    }

    @CircuitBreaker(name = "ms1ChallengesCb", fallbackMethod = "fallbackChallenge")
    public ChallengeEnrichmentResult fetchChallengeForDetails(UUID challengeId) {
        ChallengeDto dto = challengeClient.findById(challengeId);
        return new ChallengeEnrichmentResult(dto, "OK");
    }

    @SuppressWarnings("unused")
    private ChallengeEnrichmentResult fallbackChallenge(UUID challengeId, Throwable cause) {
        if (cause instanceof RemoteResourceNotFoundException || cause instanceof FeignException.NotFound) {
            return new ChallengeEnrichmentResult(null, "Défi introuvable dans MS1 (" + challengeId + ")");
        }
        return new ChallengeEnrichmentResult(null, "MS1-Challenges indisponible (Resilience4j fallback)");
    }
}
