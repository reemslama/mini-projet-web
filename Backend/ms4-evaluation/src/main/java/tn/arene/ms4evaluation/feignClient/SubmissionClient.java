package tn.arene.ms4evaluation.feignClient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import tn.arene.ms4evaluation.dto.SubmissionDTO;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "ms3-soumissions")
public interface SubmissionClient {

    @GetMapping("/api/submissions/{id}")
    SubmissionDTO findById(@PathVariable("id") UUID id);

    @GetMapping("/api/submissions")
    List<SubmissionDTO> findByChallengeId(
            @RequestParam("challengeId") UUID challengeId);
}