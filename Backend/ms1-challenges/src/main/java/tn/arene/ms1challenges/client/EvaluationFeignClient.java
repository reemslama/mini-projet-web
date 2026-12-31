package tn.arene.ms1challenges.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import tn.arene.ms1challenges.dto.remote.RemoteEvaluationDto;

import java.util.List;

@FeignClient(name = "ms4-evaluation", url = "${ms4.feign.url:}")
public interface EvaluationFeignClient {

    @GetMapping("/evaluations")
    List<RemoteEvaluationDto> getAllEvaluations();
}
