package tn.arene.soumission.dto;

import java.util.UUID;

public record ParticipantProfileResponse(
		UUID participantId,
		String pseudo,
		String email,
		long totalSubmissions) {
}
