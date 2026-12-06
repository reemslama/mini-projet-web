package tn.arene.ms4evaluation.services;

import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.arene.ms4evaluation.entities.Rubric;
import tn.arene.ms4evaluation.feignClient.ChallengeClient;
import tn.arene.ms4evaluation.repositories.RubricRepository;

@Service
@RequiredArgsConstructor
public class RubricService {

    private final RubricRepository rubricRepository;
    private final ChallengeClient challengeClient;

    public Rubric addRubric(Rubric rubric) {

        if (rubric.getChallengeId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "challengeId obligatoire");
        }

        try {
            challengeClient.findById(rubric.getChallengeId());

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Challenge introuvable");

        } catch (DecodeException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS1 invalide");

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "MS1 indisponible");
        }

        rubric.setId(null);
        return rubricRepository.save(rubric);
    }
}