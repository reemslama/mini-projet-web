package tn.arene.ms4evaluation.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record SubmissionDTO(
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