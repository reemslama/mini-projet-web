package tn.arene.ms8.client;

import java.util.Map;
import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** Feign client for MS3 submissions (read-only context). */
@FeignClient(name = "ms3-soumissions", url = "${ms3.feign.url:}", path = "/api/submissions")
public interface SubmissionClient {

	@GetMapping("/{id}/context")
	Map<String, Object> getSubmissionContext(@PathVariable("id") UUID id);
}
