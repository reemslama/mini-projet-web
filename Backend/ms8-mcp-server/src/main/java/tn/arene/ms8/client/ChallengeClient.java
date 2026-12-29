package tn.arene.ms8.client;

import java.util.List;
import java.util.Map;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/** Feign client for MS1 challenges (read-only). */
@FeignClient(name = "ms1-challenges", url = "${ms1.feign.url:}", path = "/api/challenges")
public interface ChallengeClient {

	@GetMapping
	List<Map<String, Object>> listChallenges(@RequestParam(name = "status", required = false) String status);
}
