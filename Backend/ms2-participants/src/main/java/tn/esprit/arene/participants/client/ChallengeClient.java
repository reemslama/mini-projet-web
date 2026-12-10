package tn.esprit.arene.participants.client;

import java.util.List;
import java.util.UUID;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "ms1-challenges")
public interface ChallengeClient {

    @GetMapping("/api/challenges/{id}")
    ChallengeDto findById(@PathVariable("id") UUID id);

    @GetMapping("/api/challenges")
    PageDto<ChallengeDto> search(@RequestParam("status") String status,
                                 @RequestParam("page") int page,
                                 @RequestParam("size") int size);

    record PageDto<T>(List<T> content, long totalElements, int totalPages, int number, int size) {}
}