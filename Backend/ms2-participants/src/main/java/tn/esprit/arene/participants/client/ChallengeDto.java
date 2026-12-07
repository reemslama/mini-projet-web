package tn.esprit.arene.participants.client;

import java.util.UUID;

public record ChallengeDto(
        UUID id,
        String title,
        String status
) {}