package tn.esprit.arene.participants.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;
import tn.esprit.arene.participants.entity.Notification;
import tn.esprit.arene.participants.repository.NotificationRepository;
import java.util.List;
import java.util.UUID;

@RestController
@Tag(name = "Notifications", description = "Alimentées par les événements RabbitMQ")
public class NotificationController {

    private final NotificationRepository repository;

    public NotificationController(NotificationRepository repository) { this.repository = repository; }

    @GetMapping("/api/users/{id}/notifications")
    public List<Notification> list(@PathVariable UUID id) {
        return repository.findByUserIdOrderByCreatedAtDesc(id);
    }
}