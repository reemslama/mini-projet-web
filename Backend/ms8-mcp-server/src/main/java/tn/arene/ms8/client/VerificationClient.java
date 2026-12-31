package tn.arene.ms8.client;

import java.util.Map;
import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Feign client for MS5 similarity verification.
 * <p>
 * MS5 exposes similarity analysis (not the legacy /api/verifications API): the MCP
 * "verification" tools map to this real contract.
 * </p>
 */
@FeignClient(name = "ms5-verification", url = "${ms5.feign.url:}", path = "/api/similarity")
public interface VerificationClient {

	/** Latest similarity report for a submission (404 if none computed yet). */
	@GetMapping("/{submissionId}")
	Map<String, Object> getVerification(@PathVariable("submissionId") UUID submissionId);

	/**
	 * Launches similarity analysis for a submission. MS5 accepts {submissionId, challengeId?}
	 * and resolves missing data server-side via MS3.
	 */
	@PostMapping("/analyze")
	Map<String, Object> launchVerification(@RequestBody Map<String, Object> body);
}
