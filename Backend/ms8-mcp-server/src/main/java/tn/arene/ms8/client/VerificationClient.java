package tn.arene.ms8.client;

import java.util.Map;
import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

/** Feign client for MS5 verification (read + gated launch). */
@FeignClient(name = "ms5-verification", url = "${ms5.feign.url:}", path = "/api/verifications")
public interface VerificationClient {

	@GetMapping("/{id}")
	Map<String, Object> getVerification(@PathVariable("id") UUID id);

	/**
	 * Launches a verification. MS5 only requires submissionId; it enriches the rest server-side.
	 * Actor is a fixed MCP identifier (not user-controlled tool arg).
	 */
	@PostMapping
	Map<String, Object> launchVerification(@RequestBody Map<String, Object> body,
			@RequestHeader(value = "X-Requested-By", defaultValue = "mcp:ms8") String requestedBy);
}
