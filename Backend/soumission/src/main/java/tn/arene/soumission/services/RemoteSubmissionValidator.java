package tn.arene.soumission.services;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import feign.FeignException;
import feign.codec.DecodeException;
import tn.arene.soumission.clients.ChallengeClient;
import tn.arene.soumission.clients.ParticipantClient;
import tn.arene.soumission.dto.remote.ChallengeDto;
import tn.arene.soumission.dto.remote.ParticipantDto;
import tn.arene.soumission.exceptions.BadGatewayException;
import tn.arene.soumission.exceptions.ConflictException;
import tn.arene.soumission.exceptions.RemoteServiceUnavailableException;
import tn.arene.soumission.exceptions.ResourceNotFoundException;

/**
 * Validation synchrone des références distantes d'une soumission.
 *
 * <p>Le défi est lu dans MS1 et le candidat dans MS2 via OpenFeign, donc par nom
 * Eureka. Les erreurs distantes sont traduites dans le vocabulaire HTTP de MS3 :
 * 404 pour une référence absente, 409 pour un défi fermé, 502 pour un JSON
 * illisible et 503 pour un fournisseur arrêté ou absent d'Eureka.</p>
 *
 * <p>La validation est désactivée par défaut pour que les tests isolés et les
 * parcours e2e puissent créer des brouillons avec des identifiants arbitraires.
 * Elle s'active avec {@code -Dms3.validation.remote.enabled=true}.</p>
 */
@Component
public class RemoteSubmissionValidator {

	private static final Logger log = LoggerFactory.getLogger(RemoteSubmissionValidator.class);

	private static final Set<String> OPEN_STATUSES = Set.of("PUBLISHED", "IN_PROGRESS");

	private final ChallengeClient challengeClient;
	private final ParticipantClient participantClient;
	private final boolean enabled;

	public RemoteSubmissionValidator(ChallengeClient challengeClient, ParticipantClient participantClient,
			@Value("${ms3.validation.remote.enabled:false}") boolean enabled) {
		this.challengeClient = challengeClient;
		this.participantClient = participantClient;
		this.enabled = enabled;
	}

	public void validate(UUID challengeId, UUID applicantId) {
		if (!enabled) {
			return;
		}
		if (challengeId == null) {
			throw new IllegalArgumentException("challengeId est obligatoire");
		}
		if (applicantId == null) {
			throw new IllegalArgumentException("applicantId est obligatoire");
		}

		ChallengeDto challenge = fetchChallenge(challengeId);
		ensureChallengeAcceptsSubmissions(challenge);
		fetchParticipant(applicantId);
	}

	/** Sync (MS1) : lecture du défi avec gestion d'erreurs distante. */
	public ChallengeDto getChallenge(UUID challengeId) {
		if (challengeId == null) {
			throw new IllegalArgumentException("challengeId est obligatoire");
		}
		return fetchChallenge(challengeId);
	}

	/** Sync (MS2) : lecture du candidat avec gestion d'erreurs distante. */
	public ParticipantDto getParticipant(UUID applicantId) {
		if (applicantId == null) {
			throw new IllegalArgumentException("applicantId est obligatoire");
		}
		return fetchParticipant(applicantId);
	}

	public boolean isChallengeAccepting(ChallengeDto challenge) {
		String status = challenge.status();
		if (status == null || !OPEN_STATUSES.contains(status)) {
			return false;
		}
		LocalDateTime deadline = challenge.deadline();
		return deadline == null || !deadline.isBefore(LocalDateTime.now());
	}

	private ChallengeDto fetchChallenge(UUID challengeId) {
		try {
			ChallengeDto challenge = challengeClient.findById(challengeId);
			if (challenge == null || challenge.id() == null) {
				throw new BadGatewayException("Réponse vide de ms1-challenges pour le défi " + challengeId);
			}
			log.debug("défi {} validé via Eureka (statut={}, deadline={})",
					challengeId, challenge.status(), challenge.deadline());
			return challenge;
		} catch (DecodeException exception) {
			throw new BadGatewayException(
					"Réponse JSON illisible de ms1-challenges pour le défi " + challengeId, exception);
		} catch (FeignException.NotFound exception) {
			throw new ResourceNotFoundException("Défi introuvable : " + challengeId);
		} catch (FeignException.Conflict exception) {
			throw new ConflictException("ms1-challenges signale un conflit pour le défi " + challengeId);
		} catch (FeignException exception) {
			if (exception.status() == 404) {
				throw new ResourceNotFoundException("Défi introuvable : " + challengeId);
			}
			throw new RemoteServiceUnavailableException(
					"ms1-challenges indisponible pour le défi " + challengeId, exception);
		}
	}

	private ParticipantDto fetchParticipant(UUID applicantId) {
		try {
			ParticipantDto participant = participantClient.findById(applicantId);
			if (participant == null || participant.id() == null) {
				throw new BadGatewayException("Réponse vide de participants pour le candidat " + applicantId);
			}
			log.debug("candidat {} validé via Eureka", applicantId);
			return participant;
		} catch (DecodeException exception) {
			throw new BadGatewayException(
					"Réponse JSON illisible de participants pour le candidat " + applicantId, exception);
		} catch (FeignException.NotFound exception) {
			throw new ResourceNotFoundException("Candidat introuvable : " + applicantId);
		} catch (FeignException exception) {
			if (exception.status() == 404) {
				throw new ResourceNotFoundException("Candidat introuvable : " + applicantId);
			}
			throw new RemoteServiceUnavailableException(
					"participants indisponible pour le candidat " + applicantId, exception);
		}
	}

	private void ensureChallengeAcceptsSubmissions(ChallengeDto challenge) {
		String status = challenge.status();
		if (status == null || status.isBlank()) {
			throw new BadGatewayException(
					"Réponse de ms1-challenges sans statut pour le défi " + challenge.id());
		}
		if (!OPEN_STATUSES.contains(status)) {
			throw new ConflictException(
					"Le défi " + challenge.id() + " n'accepte pas de soumission (statut " + status + ")");
		}
		LocalDateTime deadline = challenge.deadline();
		if (deadline != null && deadline.isBefore(LocalDateTime.now())) {
			throw new ConflictException("Date limite dépassée pour le défi " + challenge.id());
		}
	}
}
