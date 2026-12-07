package tn.esprit.arene.participants.client;

import java.util.UUID;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "ms1-challenges")
public interface ChallengeClient {

    @GetMapping("/api/challenges/{id}")   // check the real path, see below
    ChallengeDto findById(@PathVariable("id") UUID id);
}