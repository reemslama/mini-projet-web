package tn.arene.ms1challenges.dto;

import java.util.List;
import java.util.UUID;

public record ChallengeApplicationsSummaryResponse(
        UUID challengeId,
        String challengeTitle,
        String challengeStatus,
        int totalApplications,
        long acceptedCount,
        long pendingCount,
        long rejectedCount,
        long soloCount,
        long teamCount,
        double acceptanceRatePercent,
        boolean minimumQuorumReached,
        List<ApplicantPreview> applicants
) {
    public record ApplicantPreview(
            UUID applicationId,
            String type,
            String status,
            String displayName
    ) {
    }
}
