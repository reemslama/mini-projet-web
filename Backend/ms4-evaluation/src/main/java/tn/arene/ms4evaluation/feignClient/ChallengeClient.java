package tn.arene.ms4evaluation.feignClient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.arene.ms4evaluation.dto.ChallengeDTO;

import java.util.UUID;

@FeignClient(name = "ms1-challenges")
public interface ChallengeClient {

    @GetMapping("/api/challenges/{id}")
    ChallengeDTO findById(@PathVariable("id") UUID id);
}