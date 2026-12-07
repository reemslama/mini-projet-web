package tn.esprit.arene.participants.controller;

import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;

@RestController
public class FeignTestController {

    private final ChallengeClient challengeClient;

    public FeignTestController(ChallengeClient challengeClient) {
        this.challengeClient = challengeClient;
    }

    @GetMapping("/api/participants/test-challenge/{id}")
    public ChallengeDto test(@PathVariable("id") UUID id) {
        return challengeClient.findById(id);
    }
}