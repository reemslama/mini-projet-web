package tn.arene.ms1challenges.dto.remote;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.UUID;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteCandidatureDto(
        UUID id,
        UUID challengeId,
        String type,
        UUID deposantId,
        String deposantNomComplet,
        UUID equipeId,
        String equipeNom,
        String statut,
        String motivation,
        LocalDateTime dateCandidature
) {
}
