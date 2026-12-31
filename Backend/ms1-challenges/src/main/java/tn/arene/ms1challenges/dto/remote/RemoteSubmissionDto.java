package tn.arene.ms1challenges.dto.remote;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.UUID;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteSubmissionDto(
        UUID id,
        UUID challengeId,
        UUID applicantId,
        String repoUrl,
        String branch,
        String status,
        String commitSha,
        LocalDateTime submittedAt
) {
}
