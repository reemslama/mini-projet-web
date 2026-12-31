package tn.arene.ms1challenges.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChallengeAuditReportResponse(
        UUID challengeId,
        String challengeTitle,
        String previousStatus,
        String currentStatus,
        boolean closed,
        int totalApplications,
        int totalSubmissions,
        int unverifiedSubmissions,
        int totalEvaluations,
        List<String> blockers,
        LocalDateTime auditedAt
) {
}
