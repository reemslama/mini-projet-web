package tn.arene.ms1challenges.dto.remote;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.UUID;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteParticipantDto(
        UUID id,
        String prenom,
        String nom,
        String email,
        String pseudo,
        String githubUsername
) {
    public String fullName() {
        String p = prenom != null ? prenom : "";
        String n = nom != null ? nom : "";
        String combined = (p + " " + n).trim();
        return combined.isEmpty() ? (pseudo != null ? pseudo : "Développeur") : combined;
    }
}
