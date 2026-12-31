package tn.arene.soumission.services.impl;

import org.springframework.stereotype.Service;

import feign.FeignException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import tn.arene.soumission.client.ChallengeClient;
import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.exceptions.ResourceNotFoundException;

import java.util.UUID;

/**
 * Service d'enrichissement vers MS1 protégé par Resilience4j (Bonus atelier).
 */
@Service
public class SubmissionEnrichmentService {

	private final ChallengeClient challengeClient;

	public SubmissionEnrichmentService(ChallengeClient challengeClient) {
		this.challengeClient = challengeClient;
	}

	public record ChallengeLookup(ChallengeDto challenge, String statusNote) {
	}

	@CircuitBreaker(name = "ms1ChallengesCb", fallbackMethod = "fallbackChallenge")
	public ChallengeLookup fetchChallenge(UUID challengeId) {
		ChallengeDto challenge = challengeClient.findById(challengeId);
		return new ChallengeLookup(challenge, "OK");
	}

	@SuppressWarnings("unused")
	private ChallengeLookup fallbackChallenge(UUID challengeId, Throwable cause) {
		if (cause instanceof ResourceNotFoundException || cause instanceof FeignException.NotFound) {
			return new ChallengeLookup(null, "Défi introuvable dans MS1 (" + challengeId + ")");
		}
		return new ChallengeLookup(null, "MS1-Challenges indisponible (Resilience4j fallback)");
	}
}
