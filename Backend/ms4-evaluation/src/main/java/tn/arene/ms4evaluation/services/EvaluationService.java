package tn.arene.ms4evaluation.services;

import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.arene.ms4evaluation.dto.SubmissionDTO;
import tn.arene.ms4evaluation.entities.Evaluation;
import tn.arene.ms4evaluation.feignClient.SubmissionClient;
import tn.arene.ms4evaluation.repositories.EvaluationRepository;
import tn.arene.ms4evaluation.repositories.ExpertRepository;
import tn.arene.ms4evaluation.repositories.RubricRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EvaluationService {

    private final EvaluationRepository evaluationRepository;
    private final SubmissionClient submissionClient;
    private final ExpertRepository expertRepository;
    private final RubricRepository rubricRepository;

    // CREATE
    public Evaluation addEvaluation(Evaluation evaluation) {

        // 1. Vérifier submissionId
        if (evaluation.getSubmissionId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "submissionId obligatoire");
        }

        // 2. Communication OpenFeign avec MS3
        SubmissionDTO submission;

        try {
            submission = submissionClient.findById(
                    evaluation.getSubmissionId());

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Soumission introuvable");

        } catch (DecodeException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS3 invalide");

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Erreur de communication avec MS3");
        }

        if (submission == null || submission.challengeId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS3 incomplète");
        }

        // 3. Vérifier l'expert
        if (evaluation.getExpert() == null ||
                evaluation.getExpert().getId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expert obligatoire");
        }

        evaluation.setExpert(
                expertRepository.findById(
                                evaluation.getExpert().getId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Expert introuvable"))
        );

        // 4. Vérifier la grille
        if (evaluation.getRubric() == null ||
                evaluation.getRubric().getId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Grille obligatoire");
        }

        evaluation.setRubric(
                rubricRepository.findById(
                                evaluation.getRubric().getId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Grille introuvable"))
        );

        // 5. Vérifier la cohérence du challenge
        if (!Objects.equals(
                evaluation.getRubric().getChallengeId(),
                submission.challengeId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "La grille et la soumission concernent des challenges différents");
        }

        // 6. Vérifier les doublons
        if (evaluationRepository.existsBySubmissionIdAndExpert_Id(
                evaluation.getSubmissionId(),
                evaluation.getExpert().getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Soumission déjà évaluée par cet expert");
        }

        // 7. Vérifier la date
        if (evaluation.getEvaluatedAt() != null &&
                evaluation.getEvaluatedAt()
                        .isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date future interdite");
        }

        // 8. Préparer l'enregistrement
        evaluation.setId(null);

        if (evaluation.getEvaluatedAt() == null) {
            evaluation.setEvaluatedAt(LocalDateTime.now());
        }

        return evaluationRepository.save(evaluation);
    }

    // READ ALL
    public List<Evaluation> findAll() {
        return evaluationRepository.findAll();
    }

    // READ BY ID
    public Evaluation getById(UUID id) {

        return evaluationRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Evaluation introuvable"));
    }

    // UPDATE
    public Evaluation updateEvaluation(
            UUID id, Evaluation request) {

        Evaluation evaluation = getById(id);

        if (request.getEvaluatedAt() != null &&
                request.getEvaluatedAt()
                        .isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date future interdite");
        }

        evaluation.setComment(request.getComment());
        evaluation.setWeightedScore(request.getWeightedScore());

        if (request.getEvaluatedAt() != null) {
            evaluation.setEvaluatedAt(request.getEvaluatedAt());
        }

        return evaluationRepository.save(evaluation);
    }

    // DELETE
    public void deleteEvaluation(UUID id) {
        evaluationRepository.delete(getById(id));
    }
}