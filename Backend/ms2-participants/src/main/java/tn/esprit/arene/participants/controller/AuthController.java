package tn.esprit.arene.participants.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.arene.participants.dto.RegisterRequest;
import tn.esprit.arene.participants.entity.Niveau;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.service.KeycloakAdminService;
import tn.esprit.arene.participants.service.UtilisateurService;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Inscription self-service (Keycloak + profil participant)")
public class AuthController {

    private final KeycloakAdminService keycloakAdminService;
    private final UtilisateurService utilisateurService;

    public AuthController(KeycloakAdminService keycloakAdminService, UtilisateurService utilisateurService) {
        this.keycloakAdminService = keycloakAdminService;
        this.utilisateurService = utilisateurService;
    }

    @PostMapping("/register")
    @Operation(summary = "Créer un compte (Keycloak + profil développeur)")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        String requestedRole = request.getRole() == null ? "DEVELOPER" : request.getRole().trim().toUpperCase();
        if (!requestedRole.equals("DEVELOPER") && !requestedRole.equals("COMPANY")) {
            requestedRole = "DEVELOPER";
        }

        try {
            keycloakAdminService.createUser(
                    request.getEmail().trim(),
                    request.getPrenom().trim(),
                    request.getNom().trim(),
                    request.getPassword(),
                    requestedRole.toLowerCase()
            );
        } catch (Exception e) {
            String message = e.getMessage() == null ? "Échec de création du compte Keycloak." : e.getMessage();
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("message", "Impossible de créer le compte d'authentification. " + message));
        }

        Utilisateur existing = utilisateurService.lister().stream()
                .filter(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(request.getEmail().trim()))
                .findFirst()
                .orElse(null);

        Utilisateur saved;
        if (existing != null) {
            existing.setPrenom(request.getPrenom().trim());
            existing.setNom(request.getNom().trim());
            existing.setPseudo(request.getPseudo().trim());
            saved = utilisateurService.modifier(existing.getId(), existing);
        } else {
            Utilisateur u = new Utilisateur();
            u.setPrenom(request.getPrenom().trim());
            u.setNom(request.getNom().trim());
            u.setEmail(request.getEmail().trim());
            u.setPseudo(request.getPseudo().trim());
            u.setNiveau(Niveau.JUNIOR);
            saved = utilisateurService.creer(u);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
