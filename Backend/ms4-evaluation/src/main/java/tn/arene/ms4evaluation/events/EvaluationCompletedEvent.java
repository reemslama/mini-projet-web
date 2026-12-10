package tn.arene.ms4evaluation.events;

import java.util.UUID;

public record EvaluationCompletedEvent(
        UUID evaluationId,
        UUID submissionId,
        UUID challengeId,
        UUID applicantId,
        double weightedScore
) {
}