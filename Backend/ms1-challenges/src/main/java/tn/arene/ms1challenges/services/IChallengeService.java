
package tn.arene.ms1challenges.services;

import org.springframework.data.domain.Page;
import tn.arene.ms1challenges.dto.AcceptanceCriterionDto;
import tn.arene.ms1challenges.dto.ChallengeCreateRequest;
import tn.arene.ms1challenges.dto.ChallengeResponse;
import tn.arene.ms1challenges.dto.PrizeDto;
import tn.arene.ms1challenges.entities.ChallengeStatus;

import java.util.List;
import java.util.UUID;

public interface IChallengeService {

    // Create a new challenge
    ChallengeResponse createChallenge(ChallengeCreateRequest request);

    // Search and retrieve challenges with pagination
    Page<ChallengeResponse> searchChallenges(String tag, ChallengeStatus status, Double minPrize, int page, int size);

    // Retrieve a challenge by ID
    ChallengeResponse getChallengeById(UUID id);

    // Update an existing challenge
    ChallengeResponse updateChallenge(UUID id, ChallengeCreateRequest request);

    // Delete a challenge by ID
    void deleteChallenge(UUID id);

    // Publish a challenge
    ChallengeResponse publishChallenge(UUID id);

    // Update challenge status (e.g. PUBLISHED, CLOSED, CANCELLED)
    ChallengeResponse updateChallengeStatus(UUID id, ChallengeStatus status);

    // Retrieve acceptance criteria
    List<AcceptanceCriterionDto> getAcceptanceCriteria(UUID id);

    // Update acceptance criteria
    List<AcceptanceCriterionDto> updateAcceptanceCriteria(UUID id, List<AcceptanceCriterionDto> criteria);

    // Retrieve the top 3 prizes
    List<PrizeDto> getPrizes(UUID id);

    // Update the top 3 prizes
    List<PrizeDto> updatePrizes(UUID id, List<PrizeDto> prizes);
}
