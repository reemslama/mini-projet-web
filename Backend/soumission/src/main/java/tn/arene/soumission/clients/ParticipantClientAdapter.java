package tn.arene.soumission.clients;

import java.util.UUID;

import org.springframework.stereotype.Component;

import tn.arene.soumission.dto.remote.ParticipantDto;

/**
 * Pont entre la projection de validation distante et le client OpenFeign unique
 * vers MS2, sans dupliquer la déclaration {@code @FeignClient}.
 */
@Component
public class ParticipantClientAdapter implements ParticipantClient {

	private final tn.arene.soumission.client.ParticipantClient feignClient;

	public ParticipantClientAdapter(tn.arene.soumission.client.ParticipantClient feignClient) {
		this.feignClient = feignClient;
	}

	@Override
	public ParticipantDto findById(UUID id) {
		var participant = feignClient.findById(id);
		return participant == null ? null
				: new ParticipantDto(participant.id(), participant.email(), participant.pseudo());
	}
}
