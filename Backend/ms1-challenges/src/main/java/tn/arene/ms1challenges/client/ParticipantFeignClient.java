package tn.arene.ms1challenges.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.arene.ms1challenges.dto.remote.RemoteCandidatureDto;
import tn.arene.ms1challenges.dto.remote.RemoteParticipantDto;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "participants", url = "${ms2.feign.url:}")
public interface ParticipantFeignClient {

    @GetMapping("/api/challenges/{challengeId}/applications")
    List<RemoteCandidatureDto> getApplicationsByChallenge(@PathVariable("challengeId") UUID challengeId);

    @GetMapping("/api/users/{id}")
    RemoteParticipantDto getUserById(@PathVariable("id") UUID id);
}
