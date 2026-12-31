package tn.arene.soumission.client;

import java.util.UUID;

/**
 * DTO distant miroir de Utilisateur exposé par MS2 Participants.
 */
public record ParticipantDto(
        UUID id,
        String prenom,
        String nom,
        String email,
        String pseudo,
        String githubUsername,
        String niveau,
        boolean disponible,
        String statut) {
}
