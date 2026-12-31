package tn.esprit.arene.participants.dto;

import tn.esprit.arene.participants.client.ReputationClient;
import java.time.LocalDateTime;
import java.util.*;

public final class InsightDtos {
    private InsightDtos() {}

    public record RecommendedChallenge(UUID challengeId, String title, LocalDateTime deadline,
                                       int matchScore, List<String> matchedSkills) {}

    public record ApplicationView(UUID candidatureId, UUID challengeId, String challengeTitle,
                                  String challengeStatus, LocalDateTime deadline, String candidatureStatus) {}

    public record Dashboard(UUID userId, String fullName, Map<String, Long> candidaturesByStatus,
                            List<ApplicationView> candidatures, LocalDateTime nextDeadline,
                            ReputationClient.Reputation reputation, List<ReputationClient.Badge> badges,
                            List<String> warnings) {}

    public record Suggestion(UUID userId, String pseudo, int reputationScore) {}

    public record TeammateSuggestions(UUID userId, UUID challengeId, String challengeTitle,
                                      List<String> coveredSkills, List<String> missingSkills,
                                      Map<String, List<Suggestion>> suggestions, List<String> warnings) {}
}