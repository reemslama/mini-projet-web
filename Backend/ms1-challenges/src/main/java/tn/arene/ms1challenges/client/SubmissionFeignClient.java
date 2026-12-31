package tn.arene.ms1challenges.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import tn.arene.ms1challenges.dto.remote.RemoteSubmissionDto;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "ms3-soumissions", url = "${ms3.feign.url:}")
public interface SubmissionFeignClient {

    @GetMapping("/api/submissions")
    List<RemoteSubmissionDto> getSubmissionsByChallenge(@RequestParam("challengeId") UUID challengeId);
}
