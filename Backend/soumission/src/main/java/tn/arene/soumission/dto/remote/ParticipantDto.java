package tn.arene.soumission.dto.remote;

import java.util.UUID;

/**
 * Projection locale du JSON renvoyé par MS2 (GET /api/users/{id}).
 * L'identifiant suffit à vérifier l'existence du candidat.
 */
public record ParticipantDto(
		UUID id,
		String email,
		String pseudo) {
}
