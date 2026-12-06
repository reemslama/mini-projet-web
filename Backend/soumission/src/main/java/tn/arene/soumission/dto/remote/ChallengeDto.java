package tn.arene.soumission.dto.remote;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Projection locale du JSON renvoyé par MS1 (GET /api/challenges/{id}).
 * Seules les clés utiles à la validation sont conservées.
 */
public record ChallengeDto(
		UUID id,
		String title,
		String status,
		LocalDateTime deadline) {
}
