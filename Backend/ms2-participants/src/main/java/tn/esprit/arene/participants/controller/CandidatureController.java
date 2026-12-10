package tn.esprit.arene.participants.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.arene.participants.dto.CandidatureDetail;
import tn.esprit.arene.participants.dto.CandidatureRequest;
import tn.esprit.arene.participants.dto.CandidatureUpdate;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.service.CandidatureService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/candidatures")
@Tag(name = "Candidatures", description = "Inscriptions aux défis")
public class CandidatureController {

    private final CandidatureService service;

    public CandidatureController(CandidatureService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Candidature> creer(@Valid @RequestBody CandidatureRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creer(req));
    }

    @GetMapping
    public List<Candidature> lister(@RequestParam(required = false) UUID challengeId,
                                    @RequestParam(required = false) UUID deposantId) {
        return service.lister(challengeId, deposantId);
    }

    @GetMapping("/{id}")
    public CandidatureDetail detail(@PathVariable UUID id) {
        return service.detail(id);
    }

    @PutMapping("/{id}")
    public Candidature modifier(@PathVariable UUID id, @RequestBody CandidatureUpdate req) {
        return service.modifier(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable UUID id) {
        service.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}