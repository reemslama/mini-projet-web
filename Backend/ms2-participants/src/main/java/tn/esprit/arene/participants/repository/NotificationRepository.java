package tn.esprit.arene.participants.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.arene.participants.entity.Notification;
import java.util.List;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(UUID userId);
    boolean existsByUserIdAndChallengeIdAndType(UUID userId, UUID challengeId, String type);
}