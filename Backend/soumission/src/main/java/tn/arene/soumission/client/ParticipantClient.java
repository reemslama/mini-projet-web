package tn.arene.soumission.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

/**
 * Client OpenFeign vers MS2 Participants (résolu dynamiquement via Eureka).
 */
@FeignClient(name = "participants", url = "${ms2.feign.url:}", path = "/api/users")
public interface ParticipantClient {

    @GetMapping("/{id}")
    ParticipantDto findById(@PathVariable("id") UUID id);
}
