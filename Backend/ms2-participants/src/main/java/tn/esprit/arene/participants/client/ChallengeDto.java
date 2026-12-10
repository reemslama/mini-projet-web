package tn.esprit.arene.participants.client;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChallengeDto(UUID id, String title, String status,
                           LocalDateTime deadline, List<String> tags) {}