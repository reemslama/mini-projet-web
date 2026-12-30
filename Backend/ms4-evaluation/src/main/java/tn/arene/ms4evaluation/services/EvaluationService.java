package tn.arene.ms4evaluation.services;

import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import tn.arene.ms4evaluation.dto.SubmissionDTO;
import tn.arene.ms4evaluation.entities.Evaluation;
import tn.arene.ms4evaluation.entities.Score;
import tn.arene.ms4evaluation.entities.RubricCriterion;
import tn.arene.ms4evaluation.feignClient.SubmissionClient;
import tn.arene.ms4evaluation.repositories.EvaluationRepository;
import tn.arene.ms4evaluation.repositories.ExpertRepository;
import tn.arene.ms4evaluation.repositories.RubricRepository;
import tn.arene.ms4evaluation.messaging.EvaluationEventProducer;
import tn.arene.ms4evaluation.events.EvaluationCompletedEvent;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.HashSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class EvaluationService {

    private final EvaluationRepository evaluationRepository;
    private final SubmissionClient submissionClient;
    private final ExpertRepository expertRepository;
    private final RubricRepository rubricRepository;
    private final EvaluationEventProducer eventProducer;

    // F2 : Evaluation intelligente d'une soumission
    @Transactional
    public Evaluation addEvaluation(Evaluation evaluation) {

        // 1. Vérifier submissionId
        if (evaluation.getSubmissionId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "submissionId obligatoire");
        }

        // 2. Communication synchrone avec MS3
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

        if (submission == null
                || submission.challengeId() == null
                || submission.applicantId() == null
                || !evaluation.getSubmissionId().equals(
                submission.id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS3 incomplète ou invalide");
        }

        // Seules les soumissions dont le verdict déterministe est PASS peuvent être notées.
        if (!"PASSED".equalsIgnoreCase(submission.status())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seule une soumission au verdict PASS peut être évaluée");
        }

        // 3. Vérifier l'expert
        if (evaluation.getExpert() == null
                || evaluation.getExpert().getId() == null) {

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
        if (evaluation.getRubric() == null
                || evaluation.getRubric().getId() == null) {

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
        if (evaluation.getEvaluatedAt() != null
                && evaluation.getEvaluatedAt()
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

        // 9. Calcul automatique de la note pondérée
        calculateWeightedScore(evaluation);

        // 10. Enregistrement de l'évaluation
        Evaluation saved =
                evaluationRepository.save(evaluation);

        // F6 : Préparer l'événement RabbitMQ vers MS6
        EvaluationCompletedEvent event =
                new EvaluationCompletedEvent(
                        saved.getId(),
                        saved.getSubmissionId(),
                        submission.challengeId(),
                        submission.applicantId(),
                        saved.getWeightedScore()
                );

        // Publication après validation de la transaction
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        eventProducer.publishEvaluationCompleted(
                                event);
                    }
                }
        );

        return saved;
    }

    // Calcul automatique de la note finale sur 100
    private void calculateWeightedScore(Evaluation evaluation) {

        List<RubricCriterion> criteria =
                evaluation.getRubric().getCriteria();

        List<Score> scores = evaluation.getScores();

        if (criteria == null || criteria.isEmpty()
                || scores == null
                || scores.size() != criteria.size()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tous les critères doivent être évalués");
        }

        double weightedScore = 0;
        double totalWeight = 0;

        Set<String> rubricLabels = new HashSet<>();
        Set<String> evaluatedCriteria = new HashSet<>();

        // Vérifier la validité de la grille
        for (RubricCriterion criterion : criteria) {

            if (criterion == null
                    || criterion.getLabel() == null
                    || criterion.getLabel().isBlank()
                    || !rubricLabels.add(criterion.getLabel())
                    || !Double.isFinite(criterion.getWeight())
                    || criterion.getWeight() <= 0
                    || !Double.isFinite(criterion.getMaxScore())
                    || criterion.getMaxScore() <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Grille d'évaluation invalide");
            }

            totalWeight += criterion.getWeight();
        }

        // Vérifier la somme des pondérations
        if (Math.abs(totalWeight - 100.0) > 0.000001) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "La somme des pondérations doit être égale à 100");
        }

        for (Score score : scores) {

            if (score == null
                    || score.getCriterionLabel() == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Critère obligatoire");
            }

            RubricCriterion criterion = criteria.stream()
                    .filter(c -> Objects.equals(
                            c.getLabel(),
                            score.getCriterionLabel()))
                    .findFirst()
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST,
                                    "Critère inconnu"));

            // Empêcher les critères en double
            if (!evaluatedCriteria.add(
                    score.getCriterionLabel())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Critère évalué plusieurs fois");
            }

            // Vérifier la note
            if (!Double.isFinite(score.getScore())
                    || score.getScore() < 0
                    || score.getScore() > criterion.getMaxScore()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Note invalide pour "
                                + criterion.getLabel());
            }

            // Calcul pondéré
            weightedScore +=
                    (score.getScore() / criterion.getMaxScore())
                            * criterion.getWeight();

            // Association Score - Evaluation
            score.setId(null);
            score.setEvaluation(evaluation);
        }

        // Note finale sur 100
        evaluation.setWeightedScore(
                Math.round(weightedScore * 100.0) / 100.0);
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
    @Transactional
    public Evaluation updateEvaluation(
            UUID id, Evaluation request) {

        Evaluation evaluation = getById(id);

        if (request.getEvaluatedAt() != null
                && request.getEvaluatedAt()
                .isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date future interdite");
        }

        evaluation.setComment(request.getComment());

        if (request.getEvaluatedAt() != null) {
            evaluation.setEvaluatedAt(
                    request.getEvaluatedAt());
        }

        return evaluationRepository.save(evaluation);
    }

    // DELETE
    @Transactional
    public void deleteEvaluation(UUID id) {
        evaluationRepository.delete(getById(id));
    }
}