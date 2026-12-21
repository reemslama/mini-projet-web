package tn.arene.ms4evaluation.controllers;

import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.arene.ms4evaluation.dto.ChallengeDTO;
import tn.arene.ms4evaluation.dto.SubmissionDTO;
import tn.arene.ms4evaluation.entities.Evaluation;
import tn.arene.ms4evaluation.entities.Rubric;
import tn.arene.ms4evaluation.feignClient.ChallengeClient;
import tn.arene.ms4evaluation.feignClient.SubmissionClient;
import tn.arene.ms4evaluation.services.EvaluationService;
import tn.arene.ms4evaluation.services.RubricService;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/evaluations")
@RequiredArgsConstructor
public class EvaluationRestController {

    private final SubmissionClient submissionClient;
    private final ChallengeClient challengeClient;
    private final EvaluationService evaluationService;
    private final RubricService rubricService;

    // Communication MS4 -> MS3
    @GetMapping("/submission/{id}")
    public SubmissionDTO getSubmission(@PathVariable UUID id) {

        try {
            SubmissionDTO submission = submissionClient.findById(id);

            if (submission == null || submission.challengeId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Réponse MS3 incomplète");
            }

            return submission;

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Soumission introuvable : " + id);

        } catch (DecodeException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS3 invalide");

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Erreur de communication avec MS3");
        }
    }

    // Communication MS4 -> MS1
    @GetMapping("/challenge/{id}")
    public ChallengeDTO getChallenge(@PathVariable UUID id) {

        try {
            ChallengeDTO challenge = challengeClient.findById(id);

            if (challenge == null || challenge.id() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Réponse MS1 incomplète");
            }

            return challenge;

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Challenge introuvable : " + id);

        } catch (DecodeException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS1 invalide");

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Erreur de communication avec MS1");
        }
    }

    // CREATE Evaluation
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Evaluation addEvaluation(
            @RequestBody Evaluation evaluation) {

        return evaluationService.addEvaluation(evaluation);
    }

    // CREATE Rubric
    @PostMapping("/rubrics")
    @ResponseStatus(HttpStatus.CREATED)
    public Rubric addRubric(@RequestBody Rubric rubric) {

        return rubricService.addRubric(rubric);
    }

    // READ ALL
    @GetMapping
    public List<Evaluation> findAll() {

        return evaluationService.findAll();
    }

    // READ RUBRIC BY CHALLENGE (grille pondérée du défi)
    @GetMapping("/rubrics")
    public List<Rubric> getRubrics(@RequestParam UUID challengeId) {
        return rubricService.findByChallengeId(challengeId);
    }

    // READ BY ID
    @GetMapping("/{id}")
    public Evaluation getById(@PathVariable UUID id) {

        return evaluationService.getById(id);
    }

    // READ ENRICHED
    @GetMapping("/{id}/details")
    public Map<String, Object> getDetails(
            @PathVariable UUID id) {

        Evaluation evaluation =
                evaluationService.getById(id);

        SubmissionDTO submission =
                getSubmission(evaluation.getSubmissionId());

        ChallengeDTO challenge =
                getChallenge(submission.challengeId());

        return Map.of(
                "evaluation", evaluation,
                "submission", submission,
                "challenge", challenge
        );
    }

    // UPDATE
    @PutMapping("/{id}")
    public Evaluation updateEvaluation(
            @PathVariable UUID id,
            @RequestBody Evaluation evaluation) {

        return evaluationService.updateEvaluation(id, evaluation);
    }

    // DELETE
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEvaluation(@PathVariable UUID id) {

        evaluationService.deleteEvaluation(id);
    }
}