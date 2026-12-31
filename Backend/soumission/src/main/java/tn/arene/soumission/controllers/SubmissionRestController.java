package tn.arene.soumission.controllers;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.client.ParticipantDto;
import tn.arene.soumission.dto.ChallengeEligibilityResponse;
import tn.arene.soumission.dto.ParticipantProfileResponse;
import tn.arene.soumission.dto.SubmissionContextResponse;
import tn.arene.soumission.dto.SubmissionCreateRequest;
import tn.arene.soumission.dto.SubmissionEnrichedResponse;
import tn.arene.soumission.dto.SubmissionResponse;
import tn.arene.soumission.dto.VerdictRequest;
import tn.arene.soumission.dto.VerdictResponse;
import tn.arene.soumission.entities.SubmissionStatus;
import tn.arene.soumission.messaging.SubmissionEventProducer;
import tn.arene.soumission.services.ISubmissionService;
import tn.arene.soumission.services.IVerdictService;

/** Les 6 endpoints MS3 du contrat gelé + endpoints sync/async workshop. */
@Tag(name = "Submissions", description = "Cycle de vie des soumissions MS3 (contrat gelé).")
@RestController
@RequestMapping("/api/submissions")
public class SubmissionRestController {

	private final ISubmissionService submissionService;
	private final IVerdictService verdictService;
	private final SubmissionEventProducer eventProducer;

	public SubmissionRestController(ISubmissionService submissionService, IVerdictService verdictService,
			SubmissionEventProducer eventProducer) {
		this.submissionService = submissionService;
		this.verdictService = verdictService;
		this.eventProducer = eventProducer;
	}

	@Operation(summary = "Créer une soumission (brouillon)",
			description = "Crée une soumission rattachée à un défi et à un candidat (MS1/MS2).")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Soumission créée"),
			@ApiResponse(responseCode = "400", description = "Requête invalide"),
			@ApiResponse(responseCode = "404", description = "Défi ou candidat introuvable")
	})
	@SecurityRequirement(name = "bearerAuth")
	@PostMapping
	public ResponseEntity<SubmissionResponse> create(@RequestBody SubmissionCreateRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(submissionService.create(request));
	}

	@Operation(summary = "Lister les soumissions d'un défi",
			description = "Filtre optionnel par statut ; référence MS1 par challengeId (UUID).")
	@ApiResponses(@ApiResponse(responseCode = "200", description = "Liste des soumissions"))
	@GetMapping
	public List<SubmissionResponse> list(
			@Parameter(description = "UUID du défi (MS1)", required = true) @RequestParam UUID challengeId,
			@Parameter(description = "Filtre de statut") @RequestParam(required = false) SubmissionStatus status) {
		return submissionService.findByChallengeId(challengeId, status);
	}

	// --- Sync 1 (MS1 seulement) ---
	@Operation(summary = "Vérifier l'éligibilité d'un défi (sync MS1)",
			description = "Appelle ms1-challenges via OpenFeign/Eureka pour vérifier statut et deadline.")
	@GetMapping("/challenge/{challengeId}/eligibility")
	public ChallengeEligibilityResponse eligibility(@PathVariable UUID challengeId) {
		return submissionService.checkChallengeEligibility(challengeId);
	}

	// --- Sync 2 (MS2 seulement) ---
	@Operation(summary = "Profil candidat pour soumissions (sync MS2)",
			description = "Appelle participants via OpenFeign/Eureka et ajoute les stats locales de soumission.")
	@GetMapping("/applicant/{applicantId}/profile")
	public ParticipantProfileResponse applicantProfile(@PathVariable UUID applicantId) {
		return submissionService.getApplicantProfile(applicantId);
	}

	@Operation(summary = "Détail d'une soumission")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Soumission trouvée"),
			@ApiResponse(responseCode = "404", description = "Soumission introuvable")
	})
	@GetMapping("/{id}")
	public SubmissionResponse getById(
			@Parameter(description = "UUID de la soumission", required = true) @PathVariable UUID id) {
		return submissionService.findById(id);
	}

	// --- Sync 3 (MS1 + MS2) ---
	@Operation(summary = "Contexte enrichi d'une soumission (sync MS1 + MS2)",
			description = "Charge la soumission locale puis enrichit avec le défi (MS1) et le candidat (MS2).")
	@GetMapping("/{id}/context")
	public SubmissionContextResponse context(@PathVariable UUID id) {
		return submissionService.getSubmissionContext(id);
	}

	@Operation(summary = "Détail enrichi d'une soumission (2 appels OpenFeign vers MS1 et MS2)")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Soumission enrichie trouvée"),
			@ApiResponse(responseCode = "404", description = "Soumission ou candidat introuvable"),
			@ApiResponse(responseCode = "502", description = "Réponse JSON illisible"),
			@ApiResponse(responseCode = "503", description = "Service distant indisponible")
	})
	@GetMapping("/{id}/details")
	public SubmissionEnrichedResponse getDetailsById(
			@Parameter(description = "UUID de la soumission", required = true) @PathVariable UUID id) {
		return submissionService.findDetailsById(id);
	}

	@Operation(summary = "Démonstration OpenFeign : consulter un candidat de MS2 par son id")
	@GetMapping("/participants/{id}")
	public ParticipantDto getRemoteParticipant(@PathVariable UUID id) {
		return submissionService.findRemoteParticipant(id);
	}

	@Operation(summary = "Démonstration OpenFeign : consulter un défi de MS1 par son id")
	@GetMapping("/challenges/{id}")
	public ChallengeDto getRemoteChallenge(@PathVariable UUID id) {
		return submissionService.findRemoteChallenge(id);
	}

	/**
	 * Le commit SHA est obligatoire : MS5 vérifie toujours un commit figé (pas une branche mouvante).
	 * La deadline reste facultative (fournie par MS1 lors de l'intégration complète).
	 */
	@Operation(summary = "Soumettre définitivement",
			description = "Fige le commit sélectionné, contrôle la deadline et émet submission.submitted vers MS5.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Soumission figée"),
			@ApiResponse(responseCode = "400", description = "Commit SHA manquant ou invalide"),
			@ApiResponse(responseCode = "409", description = "Date limite dépassée ou soumission déjà figée")
	})
	@SecurityRequirement(name = "bearerAuth")
	@PostMapping("/{id}/submit")
	public SubmissionResponse submit(
			@Parameter(description = "UUID de la soumission", required = true) @PathVariable UUID id,
			@Parameter(description = "SHA du commit à figer (obligatoire)", required = true) @RequestParam String commitSha,
			@Parameter(description = "Date limite (facultative, conforme au contrat)") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime deadline) {
		return submissionService.submit(id, commitSha, deadline);
	}

	@Operation(summary = "Lire le verdict de vérification")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Verdict disponible"),
			@ApiResponse(responseCode = "404", description = "Pas encore de verdict")
	})
	@GetMapping("/{id}/verdict")
	public VerdictResponse getVerdict(
			@Parameter(description = "UUID de la soumission", required = true) @PathVariable UUID id) {
		return verdictService.findBySubmissionId(id);
	}

	/** Async #3 (producteur) : clôture asynchrone d'un défi via submission.command.queue. */
	@Operation(summary = "Clôturer les soumissions d'un défi (commande AMQP)",
			description = "Publie CLOSE_SUBMISSIONS:<challengeId> ; le consommateur retire les brouillons.")
	@SecurityRequirement(name = "bearerAuth")
	@PostMapping("/challenge/{challengeId}/close")
	public ResponseEntity<String> closeSubmissions(@PathVariable UUID challengeId) {
		eventProducer.publishCloseSubmissions(challengeId);
		return ResponseEntity.accepted().body("CLOSE_SUBMISSIONS:" + challengeId);
	}

	@Operation(summary = "Enregistrer le verdict (appel interne de MS5)")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Verdict enregistré"),
			@ApiResponse(responseCode = "403", description = "Rôle non autorisé"),
			@ApiResponse(responseCode = "404", description = "Soumission introuvable")
	})
	@SecurityRequirement(name = "bearerAuth")
	@PutMapping("/{id}/verdict")
	public VerdictResponse putVerdict(
			@Parameter(description = "UUID de la soumission", required = true) @PathVariable UUID id,
			@RequestBody VerdictRequest request) {
		return verdictService.deposit(id, request);
	}
}
