package tn.arene.soumission.clients;

import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import tn.arene.soumission.dto.remote.ChallengeDto;

/**
 * Client OpenFeign vers MS1. Le nom "ms1-challenges" est résolu par Eureka :
 * aucune URL ni aucun port n'est écrit en dur.
 */
@FeignClient(name = "ms1-challenges", url = "${ms1.feign.url:}", path = "/api/challenges")
public interface ChallengeClient {

	@GetMapping("/{id}")
	ChallengeDto findById(@PathVariable("id") UUID id);
}
