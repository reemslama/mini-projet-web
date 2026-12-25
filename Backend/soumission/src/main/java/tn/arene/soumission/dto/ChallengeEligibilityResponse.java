package tn.arene.soumission.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChallengeEligibilityResponse(
		UUID challengeId,
		String title,
		String status,
		LocalDateTime deadline,
		boolean acceptingSubmissions,
		String reason) {
}
