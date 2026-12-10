package tn.esprit.arene.participants.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "notifications",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "challenge_id", "type"}))
public class Notification {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "challenge_id") private UUID challengeId;
    @Column(nullable = false) private String type;
    @Column(length = 500) private String message;
    private boolean lu = false;
    private LocalDateTime createdAt = LocalDateTime.now();

    public static Notification of(UUID userId, UUID challengeId, String type, String message) {
        Notification n = new Notification();
        n.userId = userId; n.challengeId = challengeId; n.type = type; n.message = message;
        return n;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public UUID getChallengeId() { return challengeId; }
    public String getType() { return type; }
    public String getMessage() { return message; }
    public boolean isLu() { return lu; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}