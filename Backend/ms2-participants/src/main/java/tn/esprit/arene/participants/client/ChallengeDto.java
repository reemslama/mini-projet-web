package tn.esprit.arene.participants.client;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * DTO distant miroir de ChallengeResponse exposé par MS1 Challenges.
 */
public record ChallengeDto(
        UUID id,
        String title,
        String description,
        UUID enterpriseId,
        LocalDateTime deadline,
        List<String> tags,
        String status,
        LocalDateTime createdAt,
        LocalDateTime publishedAt) {

    public boolean isOpenForApplication() {
        return ("PUBLISHED".equalsIgnoreCase(status) || "IN_PROGRESS".equalsIgnoreCase(status))
                && (deadline == null || LocalDateTime.now().isBefore(deadline));
    }
}
