package tn.arene.ms4evaluation.events;

import java.util.UUID;

public record SubmissionEligibleEvent(
        UUID submissionId,
        UUID challengeId,
        UUID applicantId
) {
}