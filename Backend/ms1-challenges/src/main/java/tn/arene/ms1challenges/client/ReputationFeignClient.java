package tn.arene.ms1challenges.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.arene.ms1challenges.dto.remote.RemoteReputationDto;

import java.util.UUID;

@FeignClient(name = "ms6-reputation", url = "${ms6.feign.url:}")
public interface ReputationFeignClient {

    @GetMapping("/api/developers/{id}/reputation")
    RemoteReputationDto getDeveloperReputation(@PathVariable("id") UUID id);
}
