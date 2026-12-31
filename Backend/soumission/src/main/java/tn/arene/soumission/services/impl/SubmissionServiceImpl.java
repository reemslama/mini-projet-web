package tn.arene.soumission.services.impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tn.arene.soumission.client.ChallengeClient;
import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.client.ParticipantClient;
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
import tn.arene.soumission.exceptions.ConflictException;
import tn.arene.soumission.exceptions.ResourceNotFoundException;
import tn.arene.soumission.messaging.SubmissionEventProducer;
import tn.arene.soumission.repositories.SubmissionRepository;
import tn.arene.soumission.services.ISubmissionService;
import tn.arene.soumission.services.RemoteSubmissionValidator;
import tn.arene.soumission.services.impl.SubmissionEnrichmentService.ChallengeLookup;

@Service
@Transactional(readOnly = true)
public class SubmissionServiceImpl implements ISubmissionService {

	private final SubmissionRepository submissionRepository;
	private final RemoteSubmissionValidator remoteValidator;
	private final SubmissionEventProducer eventProducer;
	private final ChallengeClient challengeClient;
	private final ParticipantClient participantClient;
	private final SubmissionEnrichmentService enrichmentService;

	@Value("${arene.feign.enabled:true}")
	private boolean feignEnabled;

	@Autowired
	public SubmissionServiceImpl(
			SubmissionRepository submissionRepository,
			RemoteSubmissionValidator remoteValidator,
			SubmissionEventProducer eventProducer,
			ChallengeClient challengeClient,
			ParticipantClient participantClient,
			SubmissionEnrichmentService enrichmentService) {
		this.submissionRepository = submissionRepository;
		this.remoteValidator = remoteValidator;
		this.eventProducer = eventProducer;
		this.challengeClient = challengeClient;
		this.participantClient = participantClient;
		this.enrichmentService = enrichmentService;
	}

	@Override
	@Transactional
	public SubmissionResponse create(SubmissionCreateRequest request) {
		if (request == null || request.challengeId() == null || request.applicantId() == null) {
			throw new IllegalArgumentException("challengeId, applicantId et repoUrl sont obligatoires");
		}
		// Sync (2 microservices): valide le défi (MS1) + le candidat (MS2) avant création.
		remoteValidator.validate(request.challengeId(), request.applicantId());

		if (feignEnabled) {
			// Règle 1 : le candidat doit exister dans MS2 Participants (sinon 404 / 503 / 502)
			participantClient.findById(request.applicantId());

			// Règle 2 : le défi doit exister dans MS1 Challenges (sinon 404 / 503 / 502)
			ChallengeDto challenge = challengeClient.findById(request.challengeId());

			// Règle 3 : le défi doit être ouvert aux soumissions (sinon 409 Conflict)
			if (!challenge.isOpenForSubmission()) {
				throw new ConflictException("Le défi " + request.challengeId()
						+ " n'est pas ouvert aux soumissions (statut=" + challenge.status() + ")");
			}

			// Règle 4 : un candidat ne peut avoir qu'une soumission active par défi (sinon 409 Conflict)
			submissionRepository.findByChallengeIdAndApplicantId(request.challengeId(), request.applicantId())
					.filter(existing -> existing.getStatus() != SubmissionStatus.WITHDRAWN)
					.ifPresent(existing -> {
						throw new ConflictException("Le candidat " + request.applicantId()
								+ " a déjà une soumission active pour le défi " + request.challengeId());
					});
		}

		Submission submission = Submission.create(
				request.challengeId(), request.applicantId(), request.repoUrl(), request.branch());
		Submission saved = submissionRepository.save(submission);
		// Async #1: publier l'événement de création.
		eventProducer.publishSubmissionCreated(saved);
		return SubmissionResponse.from(saved);
	}

	@Override
	public List<SubmissionResponse> findByChallengeId(UUID challengeId, SubmissionStatus status) {
		List<Submission> submissions = status == null
				? submissionRepository.findByChallengeId(challengeId)
				: submissionRepository.findByChallengeIdAndStatus(challengeId, status);
		return submissions.stream().map(SubmissionResponse::from).toList();
	}

	@Override
	public SubmissionResponse findById(UUID id) {
		return SubmissionResponse.from(requireEntity(id));
	}

	@Override
	public SubmissionEnrichedResponse findDetailsById(UUID id) {
		Submission submission = requireEntity(id);
		ParticipantDto participant = participantClient.findById(submission.getApplicantId());
		ChallengeLookup lookup = enrichmentService.fetchChallenge(submission.getChallengeId());
		return SubmissionEnrichedResponse.of(submission, participant, lookup.challenge(), lookup.statusNote());
	}

	@Override
	public ParticipantDto findRemoteParticipant(UUID participantId) {
		return participantClient.findById(participantId);
	}

	@Override
	public ChallengeDto findRemoteChallenge(UUID challengeId) {
		return challengeClient.findById(challengeId);
	}

	@Override
	@Transactional
	public SubmissionResponse submit(UUID id, String commitSha, LocalDateTime deadline) {
		Submission submission = requireEntity(id);
		LocalDateTime effectiveDeadline = deadline;
		if (effectiveDeadline == null && feignEnabled) {
			effectiveDeadline = challengeClient.findById(submission.getChallengeId()).deadline();
		}
		submission.submit(commitSha, effectiveDeadline);
		Submission saved = submissionRepository.save(submission);
		// Async #2: publier l'événement de soumission figée (vers pipeline vérification/MS5).
		eventProducer.publishSubmissionSubmitted(saved);
		return SubmissionResponse.from(saved);
	}

	@Override
	@Transactional
	public SubmissionResponse markVerifying(UUID id) {
		Submission submission = requireEntity(id);
		submission.markVerifying();
		return SubmissionResponse.from(submissionRepository.save(submission));
	}

	@Override
	@Transactional
	public SubmissionResponse withdraw(UUID id) {
		Submission submission = requireEntity(id);
		submission.withdraw();
		return SubmissionResponse.from(submissionRepository.save(submission));
	}

	@Override
	@Transactional
	public SubmissionResponse applyVerdict(UUID id, VerdictResult result) {
		Submission submission = requireEntity(id);
		submission.setStatus(result == VerdictResult.PASS
				? SubmissionStatus.PASSED
				: SubmissionStatus.REJECTED);
		return SubmissionResponse.from(submissionRepository.save(submission));
	}

	@Override
	public Submission requireEntity(UUID id) {
		return submissionRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Soumission introuvable : " + id));
	}

	@Override
	public ChallengeEligibilityResponse checkChallengeEligibility(UUID challengeId) {
		// Sync 1 (MS1 seulement)
		var challenge = remoteValidator.getChallenge(challengeId);
		boolean accepting = remoteValidator.isChallengeAccepting(challenge);
		String reason = accepting ? "Le défi accepte les soumissions"
				: "Le défi n'accepte pas les soumissions (statut=" + challenge.status()
						+ ", deadline=" + challenge.deadline() + ")";
		return new ChallengeEligibilityResponse(
				challenge.id(), challenge.title(), challenge.status(), challenge.deadline(), accepting, reason);
	}

	@Override
	public ParticipantProfileResponse getApplicantProfile(UUID applicantId) {
		// Sync 2 (MS2 seulement)
		var participant = remoteValidator.getParticipant(applicantId);
		long total = submissionRepository.findByApplicantId(applicantId).size();
		return new ParticipantProfileResponse(
				participant.id(), participant.pseudo(), participant.email(), total);
	}

	@Override
	public SubmissionContextResponse getSubmissionContext(UUID submissionId) {
		// Sync 3 (MS1 + MS2): enrichit la soumission avec les données distantes.
		Submission submission = requireEntity(submissionId);
		var challenge = remoteValidator.getChallenge(submission.getChallengeId());
		var participant = remoteValidator.getParticipant(submission.getApplicantId());
		return new SubmissionContextResponse(SubmissionResponse.from(submission), challenge, participant);
	}

	@Override
	@Transactional
	public int withdrawDraftsByChallenge(UUID challengeId) {
		List<Submission> drafts = submissionRepository.findByChallengeIdAndStatus(challengeId, SubmissionStatus.DRAFT);
		for (Submission submission : drafts) {
			submission.withdraw();
			submissionRepository.save(submission);
		}
		return drafts.size();
	}
}
