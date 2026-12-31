package tn.arene.ms1challenges.services.impl;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.arene.ms1challenges.client.EvaluationFeignClient;
import tn.arene.ms1challenges.client.ParticipantFeignClient;
import tn.arene.ms1challenges.client.ReputationFeignClient;
import tn.arene.ms1challenges.client.SubmissionFeignClient;
import tn.arene.ms1challenges.dto.ChallengeApplicationsSummaryResponse;
import tn.arene.ms1challenges.dto.ChallengeAuditReportResponse;
import tn.arene.ms1challenges.dto.ChallengePodiumResponse;
import tn.arene.ms1challenges.dto.ChallengeSubmissionsProgressResponse;
import tn.arene.ms1challenges.dto.remote.RemoteCandidatureDto;
import tn.arene.ms1challenges.dto.remote.RemoteEvaluationDto;
import tn.arene.ms1challenges.dto.remote.RemoteParticipantDto;
import tn.arene.ms1challenges.dto.remote.RemoteReputationDto;
import tn.arene.ms1challenges.dto.remote.RemoteSubmissionDto;
import tn.arene.ms1challenges.entities.Challenge;
import tn.arene.ms1challenges.entities.ChallengeStatus;
import tn.arene.ms1challenges.entities.Prize;
import tn.arene.ms1challenges.exceptions.ConflictException;
import tn.arene.ms1challenges.exceptions.RemoteServiceUnavailableException;
import tn.arene.ms1challenges.exceptions.ResourceNotFoundException;
import tn.arene.ms1challenges.messaging.ChallengeEventProducer;
import tn.arene.ms1challenges.repositories.ChallengeRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChallengeIntegrationService {

    private final ChallengeRepository challengeRepository;
    private final ParticipantFeignClient participantFeignClient;
    private final SubmissionFeignClient submissionFeignClient;
    private final EvaluationFeignClient evaluationFeignClient;
    private final ReputationFeignClient reputationFeignClient;
    private final ChallengeEventProducer challengeEventProducer;

    /**
     * Sync 1-to-1 (MS1 -> MS2 participants):
     * Agrège les candidatures d'un défi et vérifie le quorum de participation.
     */
    @CircuitBreaker(name = "ms1RemoteCb", fallbackMethod = "fallbackApplicationsSummary")
    @Transactional(readOnly = true)
    public ChallengeApplicationsSummaryResponse getApplicationsSummary(UUID challengeId) {
        Challenge challenge = findChallengeOrThrow(challengeId);
        List<RemoteCandidatureDto> apps = safeList(participantFeignClient.getApplicationsByChallenge(challengeId));

        long accepted = apps.stream().filter(a -> "ACCEPTED".equalsIgnoreCase(a.statut())).count();
        long pending = apps.stream().filter(a -> "PENDING".equalsIgnoreCase(a.statut())).count();
        long rejected = apps.stream().filter(a -> "REJECTED".equalsIgnoreCase(a.statut())).count();
        long solo = apps.stream().filter(a -> "SOLO".equalsIgnoreCase(a.type())).count();
        long team = apps.stream().filter(a -> "EQUIPE".equalsIgnoreCase(a.type())).count();

        double acceptanceRate = apps.isEmpty() ? 0.0 : Math.round((accepted * 10000.0) / apps.size()) / 100.0;
        boolean quorumReached = accepted >= 1 || apps.size() >= 2;

        List<ChallengeApplicationsSummaryResponse.ApplicantPreview> previews = apps.stream()
                .map(a -> new ChallengeApplicationsSummaryResponse.ApplicantPreview(
                        a.id(),
                        a.type(),
                        a.statut(),
                        a.equipeNom() != null && !a.equipeNom().isBlank() ? a.equipeNom() : a.deposantNomComplet()
                ))
                .toList();

        return new ChallengeApplicationsSummaryResponse(
                challenge.getId(),
                challenge.getTitle(),
                challenge.getStatus().name(),
                apps.size(),
                accepted,
                pending,
                rejected,
                solo,
                team,
                acceptanceRate,
                quorumReached,
                previews
        );
    }

    /**
     * Sync 1-to-1 (MS1 -> MS3 ms3-soumissions):
     * Suit l'avancement des dépôts soumis et leur taux de réussite aux tests de vérification.
     */
    @CircuitBreaker(name = "ms1RemoteCb", fallbackMethod = "fallbackSubmissionsProgress")
    @Transactional(readOnly = true)
    public ChallengeSubmissionsProgressResponse getSubmissionsProgress(UUID challengeId) {
        Challenge challenge = findChallengeOrThrow(challengeId);
        List<RemoteSubmissionDto> subs = safeList(submissionFeignClient.getSubmissionsByChallenge(challengeId));

        long draft = subs.stream().filter(s -> "DRAFT".equalsIgnoreCase(s.status())).count();
        long submitted = subs.stream().filter(s -> "SUBMITTED".equalsIgnoreCase(s.status())).count();
        long passed = subs.stream().filter(s -> "PASSED".equalsIgnoreCase(s.status())).count();
        long failed = subs.stream().filter(s -> "FAILED".equalsIgnoreCase(s.status())).count();

        long decided = passed + failed;
        double passRate = decided == 0 ? 0.0 : Math.round((passed * 10000.0) / decided) / 100.0;
        boolean readyForJury = passed > 0 && (challenge.getStatus() == ChallengeStatus.PUBLISHED
                || challenge.getStatus() == ChallengeStatus.IN_PROGRESS);

        List<ChallengeSubmissionsProgressResponse.SubmissionPreview> previews = subs.stream()
                .map(s -> new ChallengeSubmissionsProgressResponse.SubmissionPreview(
                        s.id(), s.applicantId(), s.repoUrl(), s.status()
                ))
                .toList();

        return new ChallengeSubmissionsProgressResponse(
                challenge.getId(),
                challenge.getTitle(),
                challenge.getStatus().name(),
                subs.size(),
                draft,
                submitted,
                passed,
                failed,
                passRate,
                readyForJury,
                previews
        );
    }

    /**
     * Sync 1-to-N (MS1 -> MS2 + MS3 + MS4):
     * Audite les candidatures (MS2), les soumissions (MS3) et les évaluations (MS4)
     * avant de clôturer officiellement le défi.
     */
    @Transactional
    public ChallengeAuditReportResponse closeAndAuditChallenge(UUID challengeId, boolean force) {
        Challenge challenge = findChallengeOrThrow(challengeId);
        if (challenge.getStatus() == ChallengeStatus.CANCELLED) {
            throw new ConflictException("Impossible d'auditer/clôturer un défi annulé.");
        }
        String previousStatus = challenge.getStatus().name();

        List<RemoteCandidatureDto> apps = safeList(participantFeignClient.getApplicationsByChallenge(challengeId));
        List<RemoteSubmissionDto> subs = safeList(submissionFeignClient.getSubmissionsByChallenge(challengeId));
        List<RemoteEvaluationDto> allEvals = safeList(evaluationFeignClient.getAllEvaluations());

        Set<UUID> submissionIds = subs.stream().map(RemoteSubmissionDto::id).collect(Collectors.toSet());
        List<RemoteEvaluationDto> challengeEvals = allEvals.stream()
                .filter(e -> e.submissionId() != null && submissionIds.contains(e.submissionId()))
                .toList();

        int unverifiedCount = (int) subs.stream()
                .filter(s -> "SUBMITTED".equalsIgnoreCase(s.status()))
                .count();
        long passedCount = subs.stream()
                .filter(s -> "PASSED".equalsIgnoreCase(s.status()))
                .count();

        List<String> blockers = new ArrayList<>();
        if (unverifiedCount > 0) {
            blockers.add(unverifiedCount + " soumission(s) en attente de verdict (SUBMITTED).");
        }
        if (passedCount > 0 && challengeEvals.isEmpty()) {
            blockers.add("Aucune évaluation du jury enregistrée (MS4) pour les soumissions PASSED.");
        }

        if (!force && !blockers.isEmpty()) {
            throw new ConflictException("Clôture bloquée par l'audit inter-services : " + String.join(" | ", blockers));
        }

        boolean closedNow = false;
        if (challenge.getStatus() != ChallengeStatus.CLOSED) {
            challenge.setStatus(ChallengeStatus.CLOSED);
            challengeRepository.save(challenge);
            closedNow = true;
            log.info("Défi {} clôturé après audit inter-services (force={}).", challengeId, force);
        }

        return new ChallengeAuditReportResponse(
                challenge.getId(),
                challenge.getTitle(),
                previousStatus,
                challenge.getStatus().name(),
                closedNow || challenge.getStatus() == ChallengeStatus.CLOSED,
                apps.size(),
                subs.size(),
                unverifiedCount,
                challengeEvals.size(),
                blockers,
                LocalDateTime.now()
        );
    }

    /**
     * Sync 1-to-N (MS1 -> MS3 + MS4 + MS6 + MS2) + Async optional (RabbitMQ):
     * Résout le podium Top 3 à partir des notes du jury (MS4), des soumissions (MS3),
     * des profils (MS2) et de la réputation (MS6), et attribue les primes MS1.
     */
    @Transactional
    public ChallengePodiumResponse resolvePodium(UUID challengeId, boolean awardPrizes) {
        Challenge challenge = findChallengeOrThrow(challengeId);

        List<RemoteSubmissionDto> subs = safeList(submissionFeignClient.getSubmissionsByChallenge(challengeId));
        Map<UUID, RemoteSubmissionDto> subById = new HashMap<>();
        for (RemoteSubmissionDto s : subs) {
            if (s.id() != null) {
                subById.put(s.id(), s);
            }
        }

        List<RemoteEvaluationDto> evals = safeList(evaluationFeignClient.getAllEvaluations()).stream()
                .filter(e -> e.submissionId() != null && subById.containsKey(e.submissionId()))
                .sorted(Comparator.comparingDouble(RemoteEvaluationDto::weightedScore).reversed())
                .toList();

        Map<Integer, Prize> prizeByRank = new HashMap<>();
        String defaultCurrency = "EUR";
        double totalPool = 0.0;
        if (challenge.getPrizes() != null) {
            for (Prize p : challenge.getPrizes()) {
                prizeByRank.put(p.getRank(), p);
                totalPool += p.getAmount();
                if (p.getCurrency() != null && !p.getCurrency().isBlank()) {
                    defaultCurrency = p.getCurrency();
                }
            }
        }

        List<ChallengePodiumResponse.PodiumEntry> podium = new ArrayList<>();
        List<UUID> seenDevelopers = new ArrayList<>();
        int rank = 1;

        for (RemoteEvaluationDto eval : evals) {
            if (rank > 3) {
                break;
            }
            RemoteSubmissionDto sub = subById.get(eval.submissionId());
            if (sub == null || sub.applicantId() == null || seenDevelopers.contains(sub.applicantId())) {
                continue;
            }
            seenDevelopers.add(sub.applicantId());

            String devName = fetchDeveloperName(sub.applicantId());
            RemoteReputationDto rep = fetchReputationSafely(sub.applicantId());
            Prize prize = prizeByRank.get(rank);

            podium.add(new ChallengePodiumResponse.PodiumEntry(
                    rank,
                    sub.applicantId(),
                    devName,
                    sub.id(),
                    eval.weightedScore(),
                    prize != null ? prize.getAmount() : 0.0,
                    prize != null && prize.getCurrency() != null ? prize.getCurrency() : defaultCurrency,
                    rep != null ? rep.score() : 0,
                    rep != null ? rep.challengesWon() : 0,
                    rep != null && rep.badges() != null
                            ? rep.badges().stream().map(RemoteReputationDto.BadgeItem::code).toList()
                            : List.of()
            ));
            rank++;
        }

        boolean eventPublished = false;
        if (awardPrizes) {
            if (podium.isEmpty()) {
                throw new ConflictException("Impossible d'attribuer les primes : aucune soumission évaluée pour ce défi.");
            }
            if (challenge.getStatus() != ChallengeStatus.CLOSED) {
                challenge.setStatus(ChallengeStatus.CLOSED);
                challengeRepository.save(challenge);
            }
            challengeEventProducer.publishPrizesAwarded(challenge, podium);
            eventPublished = true;
        }

        return new ChallengePodiumResponse(
                challenge.getId(),
                challenge.getTitle(),
                challenge.getStatus().name(),
                totalPool,
                defaultCurrency,
                eventPublished,
                podium
        );
    }

    private String fetchDeveloperName(UUID developerId) {
        try {
            RemoteParticipantDto user = participantFeignClient.getUserById(developerId);
            return user != null ? user.fullName() : developerId.toString();
        } catch (Exception e) {
            log.debug("Profil MS2 indisponible pour {} : {}", developerId, e.getMessage());
            return "Développeur " + developerId.toString().substring(0, 8);
        }
    }

    private RemoteReputationDto fetchReputationSafely(UUID developerId) {
        try {
            return reputationFeignClient.getDeveloperReputation(developerId);
        } catch (Exception e) {
            log.debug("Réputation MS6 indisponible pour {} : {}", developerId, e.getMessage());
            return null;
        }
    }

    private Challenge findChallengeOrThrow(UUID challengeId) {
        return challengeRepository.findById(challengeId)
                .orElseThrow(() -> new ResourceNotFoundException("Défi non trouvé avec l'id : " + challengeId));
    }

    private <T> List<T> safeList(List<T> items) {
        return items != null ? items : List.of();
    }

    @SuppressWarnings("unused")
    private ChallengeApplicationsSummaryResponse fallbackApplicationsSummary(UUID challengeId, Throwable ex) {
        if (ex instanceof ResourceNotFoundException rnf) {
            throw rnf;
        }
        throw new RemoteServiceUnavailableException(
                "Service MS2 Participants temporairement indisponible pour le défi " + challengeId + " (" + ex.getMessage() + ")");
    }

    @SuppressWarnings("unused")
    private ChallengeSubmissionsProgressResponse fallbackSubmissionsProgress(UUID challengeId, Throwable ex) {
        if (ex instanceof ResourceNotFoundException rnf) {
            throw rnf;
        }
        throw new RemoteServiceUnavailableException(
                "Service MS3 Soumissions temporairement indisponible pour le défi " + challengeId + " (" + ex.getMessage() + ")");
    }
}
