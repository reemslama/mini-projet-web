package tn.esprit.arene.participants.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;
import tn.esprit.arene.participants.dto.InsightDtos.*;
import tn.esprit.arene.participants.service.ParticipantInsightService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Insights", description = "Fonctionnalités synchrones multi-services")
public class InsightController {

    private final ParticipantInsightService service;

    public InsightController(ParticipantInsightService service) { this.service = service; }

    @GetMapping("/{id}/recommended-challenges")
    public List<RecommendedChallenge> recommended(@PathVariable UUID id) {
        return service.recommendedChallenges(id);
    }

    @GetMapping("/{id}/dashboard")
    public Dashboard dashboard(@PathVariable UUID id) {
        return service.dashboard(id);
    }

    @GetMapping("/{id}/teammate-suggestions")
    public TeammateSuggestions teammates(@PathVariable UUID id, @RequestParam UUID challengeId) {
        return service.teammateSuggestions(id, challengeId);
    }
}