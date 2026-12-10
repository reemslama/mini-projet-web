package tn.esprit.arene.participants.client;

import java.util.List;
import java.util.UUID;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "ms6-reputation")
public interface ReputationClient {

    @GetMapping("/api/developers/{id}/reputation")
    Reputation reputation(@PathVariable("id") UUID id);

    @GetMapping("/api/developers/{id}/badges")
    List<Badge> badges(@PathVariable("id") UUID id);

    @GetMapping("/api/rankings")
    List<Ranking> rankings(@RequestParam("skill") String skill,
                           @RequestParam("page") int page,
                           @RequestParam("size") int size);

    record Reputation(UUID developerId, Integer score, Integer challengesWon,
                      Integer submissionsPassed, List<String> skills) {}
    record Badge(String code, String label) {}
    record Ranking(Integer rank, UUID developerId, String displayName, Integer score) {}
}