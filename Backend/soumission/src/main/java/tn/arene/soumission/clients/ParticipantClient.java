package tn.arene.soumission.clients;

import java.util.UUID;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import tn.arene.soumission.dto.remote.ParticipantDto;

/**
 * Client OpenFeign vers MS2. Le nom "participants" est résolu par Eureka :
 * aucune URL ni aucun port n'est écrit en dur.
 */
@FeignClient(name = "participants", url = "${ms2.feign.url:}", path = "/api/users")
public interface ParticipantClient {

	@GetMapping("/{id}")
	ParticipantDto findById(@PathVariable("id") UUID id);
}
