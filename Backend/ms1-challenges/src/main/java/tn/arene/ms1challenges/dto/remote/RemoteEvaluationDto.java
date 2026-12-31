package tn.arene.ms1challenges.dto.remote;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.UUID;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteEvaluationDto(
        UUID id,
        UUID submissionId,
        String comment,
        double weightedScore,
        LocalDateTime evaluatedAt
) {
}
