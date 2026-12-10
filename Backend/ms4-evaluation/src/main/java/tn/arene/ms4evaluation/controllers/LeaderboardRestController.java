package tn.arene.ms4evaluation.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import tn.arene.ms4evaluation.dto.LeaderboardEntry;
import tn.arene.ms4evaluation.entities.Winner;
import tn.arene.ms4evaluation.services.LeaderboardService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/evaluations")
@RequiredArgsConstructor
public class LeaderboardRestController {

    private final LeaderboardService leaderboardService;

    // F3 : Classement automatique
    @GetMapping("/leaderboard/{challengeId}")
    public List<LeaderboardEntry> getLeaderboard(
            @PathVariable UUID challengeId) {

        return leaderboardService
                .generateLeaderboard(challengeId);
    }

    // F4 : Désignation des gagnants
    @PostMapping("/winners/{challengeId}")
    @ResponseStatus(HttpStatus.CREATED)
    public List<Winner> declareWinners(
            @PathVariable UUID challengeId) {

        return leaderboardService
                .declareWinners(challengeId);
    }

    // Consulter les gagnants
    @GetMapping("/winners/{challengeId}")
    public List<Winner> getWinners(
            @PathVariable UUID challengeId) {

        return leaderboardService.getWinners(challengeId);
    }
}