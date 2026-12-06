package tn.arene.ms5.adapter.integration.dto;

import java.util.UUID;

/**
 * Projection locale du JSON renvoyé par MS3 (GET /api/submissions/{id}).
 * Seules les clés utiles à la vérification sont conservées.
 */
public record SubmissionDto(
		UUID id,
		UUID challengeId,
		UUID applicantId,
		String repoUrl,
		String branch,
		String commitSha) {
}
