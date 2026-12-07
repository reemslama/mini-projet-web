package tn.esprit.arene.participants.dto;

import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.StatutCandidature;
import tn.esprit.arene.participants.entity.TypeCandidature;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Projection API d'une candidature.
 */
public record CandidatureResponse(
        UUID id,
        UUID challengeId,
        TypeCandidature type,
        UUID deposantId,
        String deposantNomComplet,
        UUID equipeId,
        String equipeNom,
        StatutCandidature statut,
        String motivation,
        LocalDateTime dateCandidature,
        LocalDateTime dateMiseAJour) {

    public static CandidatureResponse from(Candidature c) {
        return new CandidatureResponse(
                c.getId(),
                c.getChallengeId(),
                c.getType(),
                c.getDeposant() != null ? c.getDeposant().getId() : null,
                c.getDeposant() != null ? c.getDeposant().getNomComplet() : null,
                c.getEquipe() != null ? c.getEquipe().getId() : null,
                c.getEquipe() != null ? c.getEquipe().getNom() : null,
                c.getStatut(),
                c.getMotivation(),
                c.getDateCandidature(),
                c.getDateMiseAJour()
        );
    }
}
