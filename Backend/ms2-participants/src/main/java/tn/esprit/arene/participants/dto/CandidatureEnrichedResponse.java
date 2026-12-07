package tn.esprit.arene.participants.dto;

import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.StatutCandidature;
import tn.esprit.arene.participants.entity.TypeCandidature;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Projection enrichie d'une candidature combinant le déposant/équipe locaux
 * et les détails du défi récupérés depuis MS1 via OpenFeign.
 */
public record CandidatureEnrichedResponse(
        UUID id,
        UUID challengeId,
        TypeCandidature type,
        UUID deposantId,
        String deposantNomComplet,
        String deposantEmail,
        UUID equipeId,
        String equipeNom,
        StatutCandidature statut,
        String motivation,
        LocalDateTime dateCandidature,
        LocalDateTime dateMiseAJour,
        ChallengeDto challenge,
        String challengeStatusNote) {

    public static CandidatureEnrichedResponse of(Candidature c, ChallengeDto challenge, String note) {
        return new CandidatureEnrichedResponse(
                c.getId(),
                c.getChallengeId(),
                c.getType(),
                c.getDeposant() != null ? c.getDeposant().getId() : null,
                c.getDeposant() != null ? c.getDeposant().getNomComplet() : null,
                c.getDeposant() != null ? c.getDeposant().getEmail() : null,
                c.getEquipe() != null ? c.getEquipe().getId() : null,
                c.getEquipe() != null ? c.getEquipe().getNom() : null,
                c.getStatut(),
                c.getMotivation(),
                c.getDateCandidature(),
                c.getDateMiseAJour(),
                challenge,
                note
        );
    }
}
