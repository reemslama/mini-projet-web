package tn.arene.ms1challenges.dto;

import java.util.List;
import java.util.UUID;

public record ChallengePodiumResponse(
        UUID challengeId,
        String challengeTitle,
        String challengeStatus,
        double totalPrizePool,
        String currency,
        boolean prizesAwardedEventPublished,
        List<PodiumEntry> podium
) {
    public record PodiumEntry(
            int rank,
            UUID developerId,
            String developerName,
            UUID submissionId,
            double evaluationScore,
            double prizeAmount,
            String currency,
            int reputationScore,
            int challengesWon,
            List<String> badges
    ) {
    }
}
