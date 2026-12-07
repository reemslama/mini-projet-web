package tn.esprit.arene.participants.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

/**
 * Client OpenFeign vers MS1 Challenges (résolu dynamiquement via Eureka, sans URL en dur).
 */
@FeignClient(name = "ms1-challenges")
public interface ChallengeClient {

    @GetMapping("/api/challenges/{id}")
    ChallengeDto findById(@PathVariable("id") UUID id);
}
