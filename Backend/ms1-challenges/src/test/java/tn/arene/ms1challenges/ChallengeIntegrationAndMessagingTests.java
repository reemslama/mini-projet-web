package tn.arene.ms1challenges;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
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
import tn.arene.ms1challenges.messaging.ChallengeEventConsumer;
import tn.arene.ms1challenges.repositories.ChallengeRepository;
import tn.arene.ms1challenges.services.IChallengeService;
import tn.arene.ms1challenges.services.impl.ChallengeIntegrationService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest
class ChallengeIntegrationAndMessagingTests {

    @Autowired
    private ChallengeRepository challengeRepository;

    @Autowired
    private IChallengeService challengeService;

    @Autowired
    private ChallengeIntegrationService integrationService;

    @Autowired
    private ChallengeEventConsumer eventConsumer;

    @MockitoBean
    private ParticipantFeignClient participantFeignClient;

    @MockitoBean
    private SubmissionFeignClient submissionFeignClient;

    @MockitoBean
    private EvaluationFeignClient evaluationFeignClient;

    @MockitoBean
    private ReputationFeignClient reputationFeignClient;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    private Challenge publishedChallenge;

    @BeforeEach
    void setUp() {
        challengeRepository.deleteAll();
        publishedChallenge = challengeRepository.save(Challenge.builder()
                .title("Défi Microservices Spring")
                .description("Architecture distribuée avec OpenFeign et RabbitMQ")
                .enterpriseId(UUID.randomUUID())
                .deadline(LocalDateTime.now().plusDays(7))
                .tags(List.of("spring", "rabbitmq"))
                .status(ChallengeStatus.PUBLISHED)
                .publishedAt(LocalDateTime.now())
                .prizes(List.of(
                        new Prize(1, 2000.0, "EUR"),
                        new Prize(2, 1000.0, "EUR")
                ))
                .build());
    }

    @Test
    @DisplayName("Sync 1-to-1 (MS1 -> MS2): Synthèse des candidatures et quorum")
    void testApplicationsSummary() {
        UUID cid = publishedChallenge.getId();
        when(participantFeignClient.getApplicationsByChallenge(cid)).thenReturn(List.of(
                new RemoteCandidatureDto(UUID.randomUUID(), cid, "SOLO", UUID.randomUUID(), "Alice", null, null, "ACCEPTED", "Motivée", LocalDateTime.now()),
                new RemoteCandidatureDto(UUID.randomUUID(), cid, "EQUIPE", UUID.randomUUID(), "Bob", UUID.randomUUID(), "Team Alpha", "PENDING", "Prêts", LocalDateTime.now())
        ));

        ChallengeApplicationsSummaryResponse summary = integrationService.getApplicationsSummary(cid);

        assertEquals(2, summary.totalApplications());
        assertEquals(1, summary.acceptedCount());
        assertEquals(1, summary.pendingCount());
        assertEquals(50.0, summary.acceptanceRatePercent());
        assertTrue(summary.minimumQuorumReached());
    }

    @Test
    @DisplayName("Sync 1-to-1 (MS1 -> MS3): Avancement des soumissions")
    void testSubmissionsProgress() {
        UUID cid = publishedChallenge.getId();
        when(submissionFeignClient.getSubmissionsByChallenge(cid)).thenReturn(List.of(
                new RemoteSubmissionDto(UUID.randomUUID(), cid, UUID.randomUUID(), "https://github.com/a/r1", "main", "PASSED", "abc", LocalDateTime.now()),
                new RemoteSubmissionDto(UUID.randomUUID(), cid, UUID.randomUUID(), "https://github.com/b/r2", "main", "FAILED", "def", LocalDateTime.now())
        ));

        ChallengeSubmissionsProgressResponse progress = integrationService.getSubmissionsProgress(cid);

        assertEquals(2, progress.totalSubmissions());
        assertEquals(1, progress.passedCount());
        assertEquals(1, progress.failedCount());
        assertEquals(50.0, progress.passRatePercent());
        assertTrue(progress.readyForJuryEvaluation());
    }

    @Test
    @DisplayName("Sync 1-to-N (MS1 -> MS2 + MS3 + MS4): Audit bloque si soumission non vérifiée")
    void testCloseAndAuditBlockedThenForced() {
        UUID cid = publishedChallenge.getId();
        when(participantFeignClient.getApplicationsByChallenge(cid)).thenReturn(List.of());
        when(submissionFeignClient.getSubmissionsByChallenge(cid)).thenReturn(List.of(
                new RemoteSubmissionDto(UUID.randomUUID(), cid, UUID.randomUUID(), "https://github.com/a/r1", "main", "SUBMITTED", "abc", LocalDateTime.now())
        ));
        when(evaluationFeignClient.getAllEvaluations()).thenReturn(List.of());

        assertThrows(ConflictException.class, () -> integrationService.closeAndAuditChallenge(cid, false));

        ChallengeAuditReportResponse report = integrationService.closeAndAuditChallenge(cid, true);
        assertTrue(report.closed());
        assertEquals("CLOSED", report.currentStatus());
        assertEquals(1, report.unverifiedSubmissions());
    }

    @Test
    @DisplayName("Sync 1-to-N + Async 2 (MS1 -> MS3+MS4+MS6+MS2 + RabbitMQ): Podium et attribution des primes")
    void testResolvePodiumAndAwardPrizes() {
        UUID cid = publishedChallenge.getId();
        UUID dev1 = UUID.randomUUID();
        UUID sub1 = UUID.randomUUID();

        when(submissionFeignClient.getSubmissionsByChallenge(cid)).thenReturn(List.of(
                new RemoteSubmissionDto(sub1, cid, dev1, "https://github.com/dev1/repo", "main", "PASSED", "sha1", LocalDateTime.now())
        ));
        when(evaluationFeignClient.getAllEvaluations()).thenReturn(List.of(
                new RemoteEvaluationDto(UUID.randomUUID(), sub1, "Excellent travail", 94.5, LocalDateTime.now())
        ));
        when(participantFeignClient.getUserById(dev1)).thenReturn(
                new RemoteParticipantDto(dev1, "Chaima", "Dahdouh", "c@arene.tn", "cdahdouh", "chaima")
        );
        when(reputationFeignClient.getDeveloperReputation(dev1)).thenReturn(
                new RemoteReputationDto(1L, dev1, "Chaima Dahdouh", 320, 2, 5, List.of(new RemoteReputationDto.BadgeItem(1L, "FIRST_WIN", "First Win")))
        );

        ChallengePodiumResponse podium = integrationService.resolvePodium(cid, true);

        assertTrue(podium.prizesAwardedEventPublished());
        assertEquals(1, podium.podium().size());
        assertEquals("Chaima Dahdouh", podium.podium().get(0).developerName());
        assertEquals(2000.0, podium.podium().get(0).prizeAmount());
        assertEquals(320, podium.podium().get(0).reputationScore());
        verify(rabbitTemplate).convertAndSend(eq("challengePrizesQueue"), anyString());
    }

    @Test
    @DisplayName("Async 1 & Async 3: Publication défi + réception verdict PASSED -> IN_PROGRESS")
    void testAsyncPublishAndVerdictConsumer() {
        Challenge draft = challengeRepository.save(Challenge.builder()
                .title("Défi Async")
                .description("Test RabbitMQ")
                .enterpriseId(UUID.randomUUID())
                .deadline(LocalDateTime.now().plusDays(5))
                .status(ChallengeStatus.DRAFT)
                .build());

        challengeService.publishChallenge(draft.getId());
        verify(rabbitTemplate).convertAndSend(eq("challengePublishedQueue"), anyString());

        String verdictJson = "{\"challengeId\":\"" + draft.getId() + "\",\"verdict\":\"PASSED\"}";
        eventConsumer.onVerdictCompleted(verdictJson);

        Challenge updated = challengeRepository.findById(draft.getId()).orElseThrow();
        assertEquals(ChallengeStatus.IN_PROGRESS, updated.getStatus());
    }
}
