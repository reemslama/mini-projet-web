package tn.esprit.arene.participants.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tn.esprit.arene.participants.entity.TypeCandidature;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Requête de création d'une candidature à un défi de MS1.
 */
public record CandidatureCreateRequest(
        UUID challengeId,
        @NotNull(message = "Le type de candidature (SOLO ou EQUIPE) est obligatoire")
        TypeCandidature type,
        @NotNull(message = "L'identifiant du déposant est obligatoire")
        UUID deposantId,
        UUID equipeId,
        @NotBlank(message = "La motivation est obligatoire")
        String motivation,
        LocalDate applicationDate) {
}
