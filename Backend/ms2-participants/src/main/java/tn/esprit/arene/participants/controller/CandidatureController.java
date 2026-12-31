package tn.esprit.arene.participants.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.config.SecurityConfig;
import tn.esprit.arene.participants.dto.CandidatureCreateRequest;
import tn.esprit.arene.participants.dto.CandidatureEnrichedResponse;
import tn.esprit.arene.participants.dto.CandidatureResponse;
import tn.esprit.arene.participants.dto.CandidatureUpdateRequest;
import tn.esprit.arene.participants.service.CandidatureService;

import java.util.List;
import java.util.UUID;

/**
 * Contrôleur REST des candidatures : expose le CRUD enrichi et les routes
 * de démonstration OpenFeign vers MS1 Challenges.
 */
@RestController
@Tag(name = "Candidatures", description = "Gestion des candidatures aux défis et communication synchrone MS1")
public class CandidatureController {

    private final CandidatureService candidatureService;

    public CandidatureController(CandidatureService candidatureService) {
        this.candidatureService = candidatureService;
    }

    @PreAuthorize(SecurityConfig.READ_ROLES)
    @GetMapping("/api/applications/challenges/{challengeId}")
    @Operation(summary = "Démonstration OpenFeign : consulter un défi de MS1 par son id")
    public ChallengeDto getChallengeDistant(@PathVariable UUID challengeId) {
        return candidatureService.consulterChallengeDistant(challengeId);
    }

    @PreAuthorize(SecurityConfig.READ_ROLES)
    @GetMapping("/api/applications")
    @Operation(summary = "Lister les candidatures (filtres optionnels challengeId, deposantId, equipeId)")
    public List<CandidatureResponse> lister(
            @RequestParam(required = false) UUID challengeId,
            @RequestParam(required = false) UUID deposantId,
            @RequestParam(required = false) UUID equipeId) {
        return candidatureService.lister(challengeId, deposantId, equipeId);
    }

    @PreAuthorize(SecurityConfig.READ_ROLES)
    @GetMapping("/api/applications/{id}")
    @Operation(summary = "Consulter une candidature enrichie avec les détails du défi MS1 via OpenFeign")
    public CandidatureEnrichedResponse trouver(@PathVariable UUID id) {
        return candidatureService.trouverEnrichie(id);
    }

    @PreAuthorize(SecurityConfig.WRITE_ROLES)
    @PostMapping("/api/applications")
    @Operation(summary = "Postuler à un défi (vérifications métier et appel OpenFeign vers MS1)")
    public ResponseEntity<CandidatureResponse> creer(@Valid @RequestBody CandidatureCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(candidatureService.creer(request));
    }

    @PreAuthorize(SecurityConfig.WRITE_ROLES)
    @PutMapping("/api/applications/{id}")
    @Operation(summary = "Modifier la motivation, la date ou le statut d'une candidature")
    public CandidatureResponse modifier(@PathVariable UUID id, @Valid @RequestBody CandidatureUpdateRequest request) {
        return candidatureService.modifier(id, request);
    }

    @PreAuthorize(SecurityConfig.WRITE_ROLES)
    @DeleteMapping("/api/applications/{id}")
    @Operation(summary = "Retirer / supprimer une candidature")
    public ResponseEntity<Void> supprimer(@PathVariable UUID id) {
        candidatureService.supprimer(id);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize(SecurityConfig.READ_ROLES)
    @GetMapping("/api/challenges/{challengeId}/applications")
    @Operation(summary = "Lister les candidatures d'un défi (contrat OpenAPI MS2)")
    public List<CandidatureResponse> listerParChallenge(@PathVariable UUID challengeId) {
        return candidatureService.lister(challengeId, null, null);
    }

    @PreAuthorize(SecurityConfig.WRITE_ROLES)
    @PostMapping("/api/challenges/{challengeId}/applications")
    @Operation(summary = "Postuler à un défi via son URI hiérarchique (contrat OpenAPI MS2)")
    public ResponseEntity<CandidatureResponse> creerPourChallenge(
            @PathVariable UUID challengeId,
            @Valid @RequestBody CandidatureCreateRequest request) {
        CandidatureCreateRequest scoped = new CandidatureCreateRequest(
                challengeId,
                request.type(),
                request.deposantId(),
                request.equipeId(),
                request.motivation(),
                request.applicationDate()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(candidatureService.creer(scoped));
    }
}
