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

import tn.arene.ms4evaluation.dto.ChallengeDTO;
import tn.arene.ms4evaluation.dto.SubmissionDTO;
import tn.arene.ms4evaluation.dto.LeaderboardEntry;
import tn.arene.ms4evaluation.entities.Evaluation;
import tn.arene.ms4evaluation.entities.Winner;
import tn.arene.ms4evaluation.feignClient.ChallengeClient;
import tn.arene.ms4evaluation.feignClient.SubmissionClient;
import tn.arene.ms4evaluation.repositories.EvaluationRepository;
import tn.arene.ms4evaluation.repositories.WinnerRepository;
import tn.arene.ms4evaluation.messaging.EvaluationEventProducer;
import tn.arene.ms4evaluation.events.WinnerDeclaredEvent;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LeaderboardService {

    private final ChallengeClient challengeClient;
    private final SubmissionClient submissionClient;
    private final EvaluationRepository evaluationRepository;
    private final WinnerRepository winnerRepository;
    private final EvaluationEventProducer eventProducer;

    // Communication synchrone avec MS1
    private ChallengeDTO getChallenge(UUID challengeId) {

        try {
            ChallengeDTO challenge =
                    challengeClient.findById(challengeId);

            if (challenge == null || challenge.id() == null
                    || challenge.status() == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Réponse MS1 incomplète");
            }

            return challenge;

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
    }

    // Communication synchrone avec MS3
    private List<SubmissionDTO> getSubmissions(
            UUID challengeId) {

        try {
            List<SubmissionDTO> submissions =
                    submissionClient.findByChallengeId(
                            challengeId);

            if (submissions == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Réponse MS3 incomplète");
            }

            for (SubmissionDTO submission : submissions) {

                if (submission == null
                        || submission.id() == null
                        || submission.applicantId() == null
                        || !challengeId.equals(
                        submission.challengeId())) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_GATEWAY,
                            "Soumission distante invalide");
                }
            }

            return submissions;

        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Ressource MS3 introuvable");

        } catch (DecodeException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Réponse MS3 invalide");

        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "MS3 indisponible");
        }
    }

    // F3 : Classement automatique
    @Transactional(readOnly = true)
    public List<LeaderboardEntry> generateLeaderboard(
            UUID challengeId) {

        // Vérifier le challenge dans MS1
        ChallengeDTO challenge = getChallenge(challengeId);

        if (!"PUBLISHED".equals(challenge.status())
                && !"IN_PROGRESS".equals(challenge.status())
                && !"JUDGING".equals(challenge.status())
                && !"CLOSED".equals(challenge.status())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Challenge non disponible pour le classement");
        }

        // Récupérer les soumissions depuis MS3
        List<SubmissionDTO> submissions =
                getSubmissions(challengeId);

        // Calculer le classement
        return calculateLeaderboard(submissions, false);
    }

    // Calcul des moyennes et classement
    private List<LeaderboardEntry> calculateLeaderboard(
            List<SubmissionDTO> submissions,
            boolean requireAllEvaluated) {

        List<LeaderboardEntry> leaderboard =
                new ArrayList<>();

        for (SubmissionDTO submission : submissions) {

            List<Evaluation> evaluations =
                    evaluationRepository.findBySubmissionId(
                            submission.id());

            // Vérifier les évaluations
            if (evaluations.isEmpty()) {

                if (requireAllEvaluated) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Toutes les soumissions doivent être évaluées");
                }

                continue;
            }

            // Calcul de la moyenne
            double average = evaluations.stream()
                    .mapToDouble(Evaluation::getWeightedScore)
                    .average()
                    .orElse(0);

            LeaderboardEntry entry =
                    LeaderboardEntry.builder()
                            .submissionId(submission.id())
                            .applicantId(submission.applicantId())
                            .averageScore(average)
                            .evaluationsCount(evaluations.size())
                            .build();

            leaderboard.add(entry);
        }

        // Tri décroissant par score
        leaderboard.sort(
                Comparator.comparingDouble(
                                LeaderboardEntry::getAverageScore)
                        .reversed()
                        .thenComparing(
                                LeaderboardEntry::getSubmissionId)
        );

        // Attribution des rangs
        for (int i = 0; i < leaderboard.size(); i++) {

            LeaderboardEntry entry = leaderboard.get(i);

            entry.setRank(i + 1);

            entry.setAverageScore(
                    Math.round(entry.getAverageScore() * 100.0)
                            / 100.0);
        }

        return leaderboard;
    }

    // F4 : Désignation automatique des gagnants
    @Transactional
    public List<Winner> declareWinners(UUID challengeId) {

        // 1. Vérifier le challenge dans MS1
        ChallengeDTO challenge = getChallenge(challengeId);

        // 2. Le challenge doit être clôturé
        if (!"CLOSED".equals(challenge.status())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Le challenge doit être clôturé");
        }

        // 3. Empêcher une double désignation
        if (winnerRepository.existsByChallengeId(challengeId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Les gagnants sont déjà désignés");
        }

        // 4. Récupérer les soumissions depuis MS3
        List<SubmissionDTO> submissions =
                getSubmissions(challengeId);

        if (submissions.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aucune soumission disponible");
        }

        // 5. Vérifier que toutes les soumissions
        // possèdent au moins une évaluation
        List<LeaderboardEntry> leaderboard =
                calculateLeaderboard(submissions, true);

        // 6. Sélectionner les trois meilleurs participants
        List<Winner> winners = new ArrayList<>();
        List<UUID> selectedApplicants = new ArrayList<>();

        for (LeaderboardEntry entry : leaderboard) {

            if (winners.size() == 3) {
                break;
            }

            if (selectedApplicants.contains(
                    entry.getApplicantId())) {
                continue;
            }

            Winner winner = Winner.builder()
                    .challengeId(challengeId)
                    .submissionId(entry.getSubmissionId())
                    .applicantId(entry.getApplicantId())
                    .rank(winners.size() + 1)
                    .score(entry.getAverageScore())
                    .build();

            winners.add(winner);
            selectedApplicants.add(entry.getApplicantId());
        }

        // 7. Enregistrer les gagnants
        List<Winner> savedWinners =
                winnerRepository.saveAll(winners);

        // F7 : Communication asynchrone avec MS1
        // Publication après validation de la transaction
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {

                        for (Winner winner : savedWinners) {

                            eventProducer.publishWinnerDeclared(
                                    new WinnerDeclaredEvent(
                                            winner.getId(),
                                            winner.getChallengeId(),
                                            winner.getSubmissionId(),
                                            winner.getApplicantId(),
                                            winner.getRank(),
                                            winner.getScore()
                                    )
                            );
                        }
                    }
                }
        );

        return savedWinners;
    }

    // Consulter les gagnants enregistrés
    public List<Winner> getWinners(UUID challengeId) {

        return winnerRepository
                .findByChallengeIdOrderByRankAsc(challengeId);
    }
}