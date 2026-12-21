package tn.arene.ms4evaluation.services;

import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.arene.ms4evaluation.dto.ChallengeDTO;
import tn.arene.ms4evaluation.entities.Rubric;
import tn.arene.ms4evaluation.entities.RubricCriterion;
import tn.arene.ms4evaluation.feignClient.ChallengeClient;
import tn.arene.ms4evaluation.repositories.RubricRepository;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RubricService {

    private final RubricRepository rubricRepository;
    private final ChallengeClient challengeClient;

    public List<Rubric> findByChallengeId(UUID challengeId) {
        return rubricRepository.findByChallengeId(challengeId)
                .map(List::of)
                .orElse(List.of());
    }

    public Rubric addRubric(Rubric rubric) {

        // 1. Vérifier le challengeId
        if (rubric.getChallengeId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "challengeId obligatoire");
        }

        // 2. Communication synchrone avec MS1
        ChallengeDTO challenge;

        try {
            challenge = challengeClient.findById(
                    rubric.getChallengeId());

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

        // 3. Vérifier la réponse de MS1
        if (challenge == null || challenge.id() == null
                || challenge.status() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS1 incomplète");
        }

        // 4. Vérifier le statut du challenge
        if (!"DRAFT".equals(challenge.status())
                && !"PUBLISHED".equals(challenge.status())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ce challenge ne permet pas la création d'une grille");
        }

        // 5. Vérifier le nom
        if (rubric.getName() == null
                || rubric.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Nom de la grille obligatoire");
        }

        // 6. Empêcher les doublons
        if (rubricRepository.existsByChallengeId(
                rubric.getChallengeId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Une grille existe déjà pour ce challenge");
        }

        // 7. Vérifier les critères
        if (rubric.getCriteria() == null
                || rubric.getCriteria().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La grille doit contenir des critères");
        }

        double totalWeight = 0;

        for (RubricCriterion criterion : rubric.getCriteria()) {

            if (criterion == null
                    || criterion.getLabel() == null
                    || criterion.getLabel().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Label du critère obligatoire");
            }

            if (!Double.isFinite(criterion.getWeight())
                    || criterion.getWeight() <= 0
                    || criterion.getWeight() > 100) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Pondération invalide");
            }

            if (!Double.isFinite(criterion.getMaxScore())
                    || criterion.getMaxScore() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "La note maximale doit être positive");
            }

            totalWeight += criterion.getWeight();

            // Association entre la grille et le critère
            criterion.setId(null);
            criterion.setRubric(rubric);
        }

        // 8. Vérifier la somme des pondérations
        if (Math.abs(totalWeight - 100.0) > 0.000001) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La somme des pondérations doit être égale à 100");
        }

        // 9. Enregistrer la grille
        rubric.setId(null);

        return rubricRepository.save(rubric);
    }
}