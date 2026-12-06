package tn.arene.ms4evaluation.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChallengeDTO(
        UUID id,
        String title,
        String description,
        UUID enterpriseId,
        LocalDateTime deadline,
        List<String> tags,
        String status,
        LocalDateTime createdAt,
        LocalDateTime publishedAt
) {
}