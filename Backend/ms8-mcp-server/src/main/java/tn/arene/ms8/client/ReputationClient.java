package tn.arene.ms8.client;

import java.util.Map;
import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** Feign client for MS6 reputation (read-only). */
@FeignClient(name = "ms6-reputation", url = "${ms6.feign.url:}")
public interface ReputationClient {

	@GetMapping("/api/developers/{id}/reputation")
	Map<String, Object> getReputation(@PathVariable("id") UUID id);
}
