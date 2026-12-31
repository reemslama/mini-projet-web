package tn.arene.soumission.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

/**
 * Client OpenFeign vers MS1 Challenges (résolu dynamiquement via Eureka).
 */
@FeignClient(name = "ms1-challenges", url = "${ms1.feign.url:}", path = "/api/challenges")
public interface ChallengeClient {

    @GetMapping("/{id}")
    ChallengeDto findById(@PathVariable("id") UUID id);
}
