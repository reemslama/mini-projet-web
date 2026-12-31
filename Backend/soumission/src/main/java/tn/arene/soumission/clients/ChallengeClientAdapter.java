package tn.arene.soumission.clients;

import java.util.UUID;

import org.springframework.stereotype.Component;

import tn.arene.soumission.dto.remote.ChallengeDto;

/**
 * Pont entre la projection de validation distante et le client OpenFeign unique
 * vers MS1, sans dupliquer la déclaration {@code @FeignClient}.
 */
@Component
public class ChallengeClientAdapter implements ChallengeClient {

	private final tn.arene.soumission.client.ChallengeClient feignClient;

	public ChallengeClientAdapter(tn.arene.soumission.client.ChallengeClient feignClient) {
		this.feignClient = feignClient;
	}

	@Override
	public ChallengeDto findById(UUID id) {
		var challenge = feignClient.findById(id);
		return challenge == null ? null
				: new ChallengeDto(challenge.id(), challenge.title(), challenge.status(), challenge.deadline());
	}
}
