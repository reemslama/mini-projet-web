package tn.arene.ms5.adapter.integration;

import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import tn.arene.ms5.adapter.integration.dto.SubmissionDto;

/**
 * Client OpenFeign vers MS3. Le nom "ms3-soumissions" est résolu par Eureka :
 * aucune URL ni aucun port n'est écrit en dur par défaut.
 */
@FeignClient(name = "ms3-soumissions", url = "${ms3.feign.url:}", path = "/api/submissions")
public interface SubmissionFeignClient {

	@GetMapping("/{id}")
	SubmissionDto findById(@PathVariable("id") UUID id);
}
