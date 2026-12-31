
package tn.arene.ms1challenges.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.arene.ms1challenges.dto.*;
import tn.arene.ms1challenges.entities.ChallengeStatus;
import tn.arene.ms1challenges.messaging.ChallengeEventProducer;
import tn.arene.ms1challenges.services.IChallengeService;
import tn.arene.ms1challenges.services.impl.ChallengeIntegrationService;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/challenges")
@RequiredArgsConstructor
@Tag(name = "Challenges", description = "Endpoints de gestion des défis, critères et primes")
public class ChallengeRestController {

    private final IChallengeService challengeService;
    private final ChallengeIntegrationService challengeIntegrationService;
    private final ChallengeEventProducer challengeEventProducer;

    @Value("${spring.application.name:ms1-challenges}")
    private String applicationName;

    @Value("${server.port:8081}")
    private String serverPort;

    @Operation(summary = "Instance MS1 active", description = "Retourne le nom du service et le port de l'instance ayant répondu (load balancing Eureka)")
    @GetMapping("/instance")
    public ResponseEntity<Map<String, String>> getInstance() {
        return ResponseEntity.ok(Map.of(
                "service", applicationName,
                "port", serverPort
        ));
    }

    @Operation(summary = "Créer un défi (brouillon)", description = "Crée un nouveau défi avec statut DRAFT")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Défi créé",
                    content = @Content(schema = @Schema(implementation = ChallengeResponse.class))),
            @ApiResponse(responseCode = "400", description = "Requête invalide",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PostMapping
    public ResponseEntity<ChallengeResponse> createChallenge(@Valid @RequestBody ChallengeCreateRequest request) {
        ChallengeResponse response = challengeService.createChallenge(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "Catalogue / recherche de défis", description = "Recherche paginée avec filtres optionnels")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Page de défis trouvés")
    })
    @GetMapping
    public ResponseEntity<PageResponse<ChallengeResponse>> searchChallenges(
            @Parameter(description = "Tag de filtrage") @RequestParam(required = false) String tag,
            @Parameter(description = "Statut du défi") @RequestParam(required = false) ChallengeStatus status,
            @Parameter(description = "Montant minimum de prime") @RequestParam(required = false) Double minPrize,
            @Parameter(description = "Numéro de page") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Taille de page") @RequestParam(defaultValue = "20") int size
    ) {
        Page<ChallengeResponse> resultPage = challengeService.searchChallenges(tag, status, minPrize, page, size);
        return ResponseEntity.ok(PageResponse.fromPage(resultPage));
    }

    @Operation(summary = "Détail d'un défi", description = "Récupère les informations d'un défi par son identifiant")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Détail du défi",
                    content = @Content(schema = @Schema(implementation = ChallengeResponse.class))),
            @ApiResponse(responseCode = "404", description = "Ressource introuvable",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<ChallengeResponse> getChallengeById(@PathVariable UUID id) {
        ChallengeResponse response = challengeService.getChallengeById(id);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Mettre à jour un défi (statut DRAFT)", description = "Met à jour les informations du défi")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Défi mis à jour",
                    content = @Content(schema = @Schema(implementation = ChallengeResponse.class))),
            @ApiResponse(responseCode = "404", description = "Ressource introuvable"),
            @ApiResponse(responseCode = "409", description = "Conflit : le défi n'est plus en statut DRAFT")
    })
    @PutMapping("/{id}")
    public ResponseEntity<ChallengeResponse> updateChallenge(
            @PathVariable UUID id,
            @Valid @RequestBody ChallengeCreateRequest request
    ) {
        ChallengeResponse response = challengeService.updateChallenge(id, request);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Supprimer un défi", description = "Supprime un défi par son identifiant")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Défi supprimé avec succès"),
            @ApiResponse(responseCode = "404", description = "Défi introuvable",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteChallenge(@PathVariable UUID id) {
        challengeService.deleteChallenge(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Publier un défi", description = "Passe le défi du statut DRAFT au statut PUBLISHED")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Défi publié",
                    content = @Content(schema = @Schema(implementation = ChallengeResponse.class))),
            @ApiResponse(responseCode = "409", description = "Défi déjà publié ou incomplet")
    })
    @PostMapping("/{id}/publish")
    public ResponseEntity<ChallengeResponse> publishChallenge(@PathVariable UUID id) {
        ChallengeResponse response = challengeService.publishChallenge(id);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Changer le statut d'un défi", description = "Permet notamment de clôturer (CLOSED) ou rouvrir (PUBLISHED) un défi")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Statut mis à jour",
                    content = @Content(schema = @Schema(implementation = ChallengeResponse.class))),
            @ApiResponse(responseCode = "404", description = "Défi introuvable")
    })
    @PatchMapping("/{id}/status")
    public ResponseEntity<ChallengeResponse> updateChallengeStatus(
            @PathVariable UUID id,
            @RequestParam ChallengeStatus status
    ) {
        ChallengeResponse response = challengeService.updateChallengeStatus(id, status);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Lire la spec de tests d'acceptation", description = "Consommé notamment par MS5 pour exécuter les tests dans le sandbox")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Liste des critères d'acceptation")
    })
    @GetMapping("/{id}/acceptance-criteria")
    public ResponseEntity<List<AcceptanceCriterionDto>> getAcceptanceCriteria(@PathVariable UUID id) {
        List<AcceptanceCriterionDto> criteria = challengeService.getAcceptanceCriteria(id);
        return ResponseEntity.ok(criteria);
    }

    @Operation(summary = "Définir la spec de tests d'acceptation", description = "Met à jour l'ensemble des critères d'acceptation")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Critères mis à jour")
    })
    @PutMapping("/{id}/acceptance-criteria")
    public ResponseEntity<List<AcceptanceCriterionDto>> updateAcceptanceCriteria(
            @PathVariable UUID id,
            @Valid @RequestBody List<AcceptanceCriterionDto> criteria
    ) {
        List<AcceptanceCriterionDto> updated = challengeService.updateAcceptanceCriteria(id, criteria);
        return ResponseEntity.ok(updated);
    }

    @Operation(summary = "Lire les primes (top 3)", description = "Récupère les dotations du Top 3 pour ce défi")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Liste des primes")
    })
    @GetMapping("/{id}/prizes")
    public ResponseEntity<List<PrizeDto>> getPrizes(@PathVariable UUID id) {
        List<PrizeDto> prizes = challengeService.getPrizes(id);
        return ResponseEntity.ok(prizes);
    }

    @Operation(summary = "Définir les primes (top 3)", description = "Définit les primes du rang 1 au rang 3")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Primes mises à jour")
    })
    @PutMapping("/{id}/prizes")
    public ResponseEntity<List<PrizeDto>> updatePrizes(
            @PathVariable UUID id,
            @Valid @RequestBody List<PrizeDto> prizes
    ) {
        List<PrizeDto> updated = challengeService.updatePrizes(id, prizes);
        return ResponseEntity.ok(updated);
    }

    @Operation(summary = "Synthèse des candidatures (Sync MS1 -> MS2)",
            description = "Agrège les candidatures depuis MS2 Participants via OpenFeign et vérifie le quorum")
    @GetMapping("/{id}/applications-summary")
    public ResponseEntity<ChallengeApplicationsSummaryResponse> getApplicationsSummary(@PathVariable UUID id) {
        return ResponseEntity.ok(challengeIntegrationService.getApplicationsSummary(id));
    }

    @Operation(summary = "Suivi des soumissions (Sync MS1 -> MS3)",
            description = "Agrège les soumissions et verdicts depuis MS3 Soumissions via OpenFeign")
    @GetMapping("/{id}/submissions-progress")
    public ResponseEntity<ChallengeSubmissionsProgressResponse> getSubmissionsProgress(@PathVariable UUID id) {
        return ResponseEntity.ok(challengeIntegrationService.getSubmissionsProgress(id));
    }

    @Operation(summary = "Audit inter-services et clôture (Sync MS1 -> MS2 + MS3 + MS4)",
            description = "Vérifie candidatures (MS2), soumissions (MS3) et évaluations (MS4) avant de clôturer le défi")
    @PostMapping("/{id}/close-and-audit")
    public ResponseEntity<ChallengeAuditReportResponse> closeAndAudit(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean force
    ) {
        return ResponseEntity.ok(challengeIntegrationService.closeAndAuditChallenge(id, force));
    }

    @Operation(summary = "Podium Top 3 enrichi (Sync MS1 -> MS3 + MS4 + MS6 + MS2)",
            description = "Calcule le podium à partir des évaluations MS4, soumissions MS3, profils MS2 et réputation MS6")
    @GetMapping("/{id}/podium")
    public ResponseEntity<ChallengePodiumResponse> getPodium(@PathVariable UUID id) {
        return ResponseEntity.ok(challengeIntegrationService.resolvePodium(id, false));
    }

    @Operation(summary = "Attribuer les primes et notifier MS6 (Sync + Async RabbitMQ)",
            description = "Résout le podium Top 3, clôture le défi et publie l'événement challengePrizesQueue vers MS6")
    @PostMapping("/{id}/award-prizes")
    public ResponseEntity<ChallengePodiumResponse> awardPrizes(@PathVariable UUID id) {
        return ResponseEntity.ok(challengeIntegrationService.resolvePodium(id, true));
    }

    @Operation(summary = "Publier un verdict dans RabbitMQ (démo Async 3)",
            description = "Publie un événement verdictNotificationQueue pour tester la transition automatique PUBLISHED -> IN_PROGRESS")
    @PostMapping("/{id}/simulate-verdict")
    public ResponseEntity<Map<String, String>> simulateVerdict(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "PASSED") String verdict,
            @RequestParam(required = false) UUID submissionId,
            @RequestParam(required = false) UUID applicantId
    ) {
        UUID subId = submissionId != null ? submissionId : UUID.randomUUID();
        UUID appId = applicantId != null ? applicantId : UUID.randomUUID();
        challengeEventProducer.publishVerdictSimulation(subId.toString(), id.toString(), appId.toString(), verdict);
        return ResponseEntity.accepted().body(Map.of(
                "status", "PUBLISHED_TO_RABBITMQ",
                "queue", "verdictNotificationQueue",
                "challengeId", id.toString(),
                "verdict", verdict
        ));
    }
}
