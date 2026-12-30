package tn.esprit.arene.participants.controller;

import tn.esprit.arene.participants.dto.EquipeRequest;
import tn.esprit.arene.participants.entity.Equipe;
import tn.esprit.arene.participants.service.EquipeService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/teams")
@Tag(name = "Équipes", description = "Équipes et membres")
public class EquipeController {

    private final EquipeService service;

    public EquipeController(EquipeService service) { this.service = service; }

    @PostMapping
    public ResponseEntity<Equipe> creer(@Valid @RequestBody EquipeRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creer(req));
    }

    @GetMapping
    public List<Equipe> lister() { return service.lister(); }

    @GetMapping("/{id}")
    public Equipe trouver(@PathVariable UUID id) { return service.trouver(id); }

    @PostMapping("/{id}/members/{userId}")
    public Equipe ajouter(@PathVariable UUID id, @PathVariable UUID userId) {
        return service.ajouterMembre(id, userId);
    }

    @DeleteMapping("/{id}/members/{userId}")
    public ResponseEntity<Void> retirer(@PathVariable UUID id, @PathVariable UUID userId) {
        service.retirerMembre(id, userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable UUID id) {
        service.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}
