package tn.arene.soumission.clients;

import java.util.UUID;

import tn.arene.soumission.dto.remote.ParticipantDto;

/**
 * Projection de lecture de MS2 utilisée par la validation distante.
 * L'implémentation délègue au client OpenFeign unique {@link tn.arene.soumission.client.ParticipantClient}.
 */
public interface ParticipantClient {

	ParticipantDto findById(UUID id);
}
