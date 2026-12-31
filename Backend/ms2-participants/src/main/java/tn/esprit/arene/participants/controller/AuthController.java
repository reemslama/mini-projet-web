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

        String email = request.getEmail().trim();
        String pseudo = request.getPseudo().trim();
        boolean emailTaken = utilisateurService.lister().stream()
                .anyMatch(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(email));
        boolean pseudoTaken = utilisateurService.lister().stream()
                .anyMatch(u -> u.getPseudo() != null && u.getPseudo().equalsIgnoreCase(pseudo));
        if (emailTaken || pseudoTaken) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", emailTaken ? "Un compte utilise déjà cet e-mail." : "Ce pseudo est déjà pris."));
        }

        try {
            keycloakAdminService.createUser(
                    email,
                    request.getPrenom().trim(),
                    request.getNom().trim(),
                    request.getPassword(),
                    requestedRole.toLowerCase()
            );
        } catch (IllegalStateException duplicate) {
            String message = duplicate.getMessage() == null ? "Compte déjà existant." : duplicate.getMessage();
            HttpStatus status = message.toLowerCase().contains("existe") || message.toLowerCase().contains("déjà")
                    ? HttpStatus.CONFLICT : HttpStatus.BAD_GATEWAY;
            return ResponseEntity.status(status).body(Map.of("message", message));
        } catch (Exception e) {
            String message = e.getMessage() == null ? "Échec de création du compte Keycloak." : e.getMessage();
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("message", "Impossible de créer le compte d'authentification. " + message));
        }

        Utilisateur u = new Utilisateur();
        u.setPrenom(request.getPrenom().trim());
        u.setNom(request.getNom().trim());
        u.setEmail(email);
        u.setPseudo(pseudo);
        u.setNiveau(Niveau.JUNIOR);
        Utilisateur saved;
        try {
            saved = utilisateurService.creer(u);
        } catch (Exception e) {
            String message = e.getMessage() == null ? "Échec de création du profil participant." : e.getMessage();
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", message));
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
