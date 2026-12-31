package tn.esprit.arene.participants.events;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public final class Events {
    private Events() {}

    /** Published by MS2. */
    public record ApplicationRegistered(UUID candidatureId, UUID challengeId, String applicantType,
                                        UUID applicantId, LocalDateTime registeredAt) {}

    /** Received from MS1 (accepts "challengeId" or "id"; other fields are ignored). */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ChallengePublished(@JsonAlias("id") UUID challengeId, String title, List<String> tags) {}

    /** Received from MS4. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record WinnersDeclared(UUID challengeId, List<Winner> winners) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Winner(int rank, UUID applicantId) {}
}