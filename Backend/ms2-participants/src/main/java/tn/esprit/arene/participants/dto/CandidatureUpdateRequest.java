package tn.esprit.arene.participants.dto;

import tn.esprit.arene.participants.entity.StatutCandidature;

import java.time.LocalDate;

/**
 * Requête de mise à jour d'une candidature (motivation, date ou statut).
 */
public record CandidatureUpdateRequest(
        String motivation,
        LocalDate applicationDate,
        StatutCandidature statut) {
}
