package tn.arene.ms4evaluation.events;

import java.util.UUID;

public record WinnerDeclaredEvent(
        UUID winnerId,
        UUID challengeId,
        UUID submissionId,
        UUID applicantId,
        int rank,
        double score
) {
}