package tn.arene.ms1challenges.dto;

import java.util.List;
import java.util.UUID;

public record ChallengeSubmissionsProgressResponse(
        UUID challengeId,
        String challengeTitle,
        String challengeStatus,
        int totalSubmissions,
        long draftCount,
        long submittedCount,
        long passedCount,
        long failedCount,
        double passRatePercent,
        boolean readyForJuryEvaluation,
        List<SubmissionPreview> submissions
) {
    public record SubmissionPreview(
            UUID submissionId,
            UUID applicantId,
            String repoUrl,
            String status
    ) {
    }
}
