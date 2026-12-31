package tn.arene.ms1challenges.dto.remote;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;
import java.util.UUID;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteReputationDto(
        Long id,
        UUID developerId,
        String displayName,
        int score,
        int challengesWon,
        int submissionsPassed,
        List<BadgeItem> badges
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record BadgeItem(Long id, String code, String label) {
    }
}
