package tn.arene.soumission.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.client.ParticipantDto;
import tn.arene.soumission.dto.ChallengeEligibilityResponse;
import tn.arene.soumission.dto.ParticipantProfileResponse;
import tn.arene.soumission.dto.SubmissionContextResponse;
import tn.arene.soumission.dto.SubmissionCreateRequest;
import tn.arene.soumission.dto.SubmissionEnrichedResponse;
import tn.arene.soumission.dto.SubmissionResponse;
import tn.arene.soumission.entities.Submission;
import tn.arene.soumission.entities.SubmissionStatus;
import tn.arene.soumission.entities.VerdictResult;

/** Cas d'usage MS3 autour du cycle de vie des soumissions. */
public interface ISubmissionService {

	SubmissionResponse create(SubmissionCreateRequest request);

	List<SubmissionResponse> findByChallengeId(UUID challengeId, SubmissionStatus status);

	SubmissionResponse findById(UUID id);

	SubmissionEnrichedResponse findDetailsById(UUID id);

	ParticipantDto findRemoteParticipant(UUID participantId);

	ChallengeDto findRemoteChallenge(UUID challengeId);

	/**
	 * Soumet définitivement : fige le commit et contrôle la date limite.
	 * commitSha / deadline seront fournis par MS1 / MS5 lors de l'intégration ;
	 * pour l'instant ils sont transmis en paramètres par le contrôleur.
	 */
	SubmissionResponse submit(UUID id, String commitSha, LocalDateTime deadline);

	SubmissionResponse markVerifying(UUID id);

	SubmissionResponse withdraw(UUID id);

	/** Clôture la soumission selon le verdict déposé par MS5. */
	SubmissionResponse applyVerdict(UUID id, VerdictResult result);

	/** Accès interne pour les autres services : ne jamais exposer depuis un contrôleur. */
	Submission requireEntity(UUID id);

	// Sync 1 (MS1 seulement) : vérifier l'éligibilité d'un défi avant soumission.
	ChallengeEligibilityResponse checkChallengeEligibility(UUID challengeId);

	// Sync 2 (MS2 seulement) : récupérer le profil candidat + stats locales.
	ParticipantProfileResponse getApplicantProfile(UUID applicantId);

	// Sync 3 (MS1 + MS2) : vue enrichie d'une soumission avec défi et candidat.
	SubmissionContextResponse getSubmissionContext(UUID submissionId);

	// Async support : retirer les brouillons d'un défi clôturé (commande RabbitMQ).
	int withdrawDraftsByChallenge(UUID challengeId);
}
