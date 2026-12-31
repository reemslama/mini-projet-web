package tn.arene.soumission.controllers;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;

import feign.Request;
import feign.RetryableException;
import feign.codec.DecodeException;
import tn.arene.soumission.client.ChallengeClient;
import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.client.ParticipantClient;
import tn.arene.soumission.client.ParticipantDto;
import tn.arene.soumission.exceptions.ResourceNotFoundException;
import tn.arene.soumission.repositories.SubmissionRepository;
import tn.arene.soumission.repositories.VerdictRepository;

/**
 * Vérifie l'intégration OpenFeign de MS3 vers MS1 (Challenges) et MS2 (Participants),
 * les règles métier et le traitement des erreurs distantes (404, 409, 502, 503).
 */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.jpa.open-in-view=false",
        "ms3.security.enabled=false",
        "arene.feign.enabled=true"
})
@AutoConfigureMockMvc
class SubmissionFeignIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private VerdictRepository verdictRepository;

    @MockitoBean
    private ChallengeClient challengeClient;

    @MockitoBean
    private ParticipantClient participantClient;

    @BeforeEach
    void cleanDb() {
        verdictRepository.deleteAll();
        submissionRepository.deleteAll();
    }

    private ParticipantDto participant(UUID id) {
        return new ParticipantDto(id, "Amira", "Ben Salah", "amira@arene.tn", "amira_dev",
                "amira-bs", "SENIOR", true, "ACTIF");
    }

    private ChallengeDto challenge(UUID id, String status, LocalDateTime deadline) {
        return new ChallengeDto(id, "Défi Spring Cloud", "Desc", UUID.randomUUID(),
                deadline, List.of("java"), status, LocalDateTime.now().minusDays(1), LocalDateTime.now());
    }

    private Request dummyRequest() {
        return Request.create(Request.HttpMethod.GET, "http://participants/api/users/1",
                Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
    }

    @Test
    void createSubmissionValidatesRemotesAndRejectsDuplicatesWith409() throws Exception {
        UUID challengeId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        when(participantClient.findById(applicantId)).thenReturn(participant(applicantId));
        when(challengeClient.findById(challengeId))
                .thenReturn(challenge(challengeId, "PUBLISHED", LocalDateTime.now().plusDays(5)));

        String body = """
                {
                  "challengeId": "%s",
                  "applicantId": "%s",
                  "repoUrl": "https://github.com/amira/arene-solution.git",
                  "branch": "main"
                }
                """.formatted(challengeId, applicantId);

        // Scénario 1 : 201 Created
        String createdJson = mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();

        String submissionId = objectMapper.readTree(createdJson).get("id").asText();

        // Détail enrichi via 2 appels Feign
        mvc.perform(get("/api/submissions/{id}/details", submissionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicant.pseudo").value("amira_dev"))
                .andExpect(jsonPath("$.challenge.title").value("Défi Spring Cloud"));

        // Scénario 2 : doublon -> 409 Conflict
        mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());

        // Soumission définitive sans paramètre deadline -> utilise la deadline de MS1 via Feign
        mvc.perform(post("/api/submissions/{id}/submit", submissionId).param("commitSha", "deadbeef"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUBMITTED"));
    }

    @Test
    void createSubmissionOnClosedChallengeReturns409() throws Exception {
        UUID challengeId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        when(participantClient.findById(applicantId)).thenReturn(participant(applicantId));
        when(challengeClient.findById(challengeId))
                .thenReturn(challenge(challengeId, "CLOSED", LocalDateTime.now().plusDays(5)));

        String body = """
                {
                  "challengeId": "%s",
                  "applicantId": "%s",
                  "repoUrl": "https://github.com/amira/arene-solution.git"
                }
                """.formatted(challengeId, applicantId);

        mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void createSubmissionWithMissingParticipantReturns404() throws Exception {
        UUID challengeId = UUID.randomUUID();
        UUID missingApplicantId = UUID.randomUUID();
        when(participantClient.findById(missingApplicantId))
                .thenThrow(new ResourceNotFoundException("Participant introuvable"));

        String body = """
                {
                  "challengeId": "%s",
                  "applicantId": "%s",
                  "repoUrl": "https://github.com/amira/arene-solution.git"
                }
                """.formatted(challengeId, missingApplicantId);

        mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());
    }

    @Test
    void remoteServiceDownReturns503AndDecodeErrorReturns502() throws Exception {
        UUID challengeId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();

        String body = """
                {
                  "challengeId": "%s",
                  "applicantId": "%s",
                  "repoUrl": "https://github.com/amira/arene-solution.git"
                }
                """.formatted(challengeId, applicantId);

        doThrow(new RetryableException(503, "Service down", Request.HttpMethod.GET, (Long) null, dummyRequest()))
                .when(participantClient).findById(applicantId);

        mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isServiceUnavailable());

        doThrow(new DecodeException(200, "Corrupt JSON", dummyRequest()))
                .when(participantClient).findById(applicantId);

        mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isBadGateway());
    }

    @Test
    void detailsEndpointUsesResilience4jFallbackWhenMs1IsUnavailable() throws Exception {
        UUID challengeId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        when(participantClient.findById(applicantId)).thenReturn(participant(applicantId));
        when(challengeClient.findById(challengeId))
                .thenReturn(challenge(challengeId, "PUBLISHED", LocalDateTime.now().plusDays(5)));

        String body = """
                {
                  "challengeId": "%s",
                  "applicantId": "%s",
                  "repoUrl": "https://github.com/amira/arene-solution.git"
                }
                """.formatted(challengeId, applicantId);

        String createdJson = mvc.perform(post("/api/submissions").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String submissionId = objectMapper.readTree(createdJson).get("id").asText();

        when(challengeClient.findById(challengeId))
                .thenThrow(new RetryableException(503, "MS1 down", Request.HttpMethod.GET, (Long) null, dummyRequest()));

        mvc.perform(get("/api/submissions/{id}/details", submissionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.challengeStatusNote", containsString("fallback")));
    }
}
