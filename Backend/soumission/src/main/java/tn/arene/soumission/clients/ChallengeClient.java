package tn.arene.soumission.clients;

import java.util.UUID;

import tn.arene.soumission.dto.remote.ChallengeDto;

/**
 * Projection de lecture de MS1 utilisée par la validation distante.
 * L'implémentation délègue au client OpenFeign unique {@link tn.arene.soumission.client.ChallengeClient}.
 */
public interface ChallengeClient {

	ChallengeDto findById(UUID id);
}
