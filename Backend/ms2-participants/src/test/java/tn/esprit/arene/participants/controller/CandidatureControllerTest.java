package tn.esprit.arene.participants.controller;

import feign.Request;
import feign.RetryableException;
import feign.codec.DecodeException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.entity.Niveau;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.exception.RemoteResourceNotFoundException;
import tn.esprit.arene.participants.repository.UtilisateurRepository;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
class CandidatureControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @MockitoBean
    private ChallengeClient challengeClient;

    private ChallengeDto openChallenge(UUID id) {
        return new ChallengeDto(
                id,
                "Challenge OpenFeign",
                "Description test",
                UUID.randomUUID(),
                LocalDateTime.now().plusDays(10),
                List.of("java", "spring"),
                "PUBLISHED",
                LocalDateTime.now().minusDays(1),
                LocalDateTime.now()
        );
    }

    private Utilisateur newUser(String tag) {
        return utilisateurRepository.save(new Utilisateur(
                "Test", "User" + tag,
                "user" + tag + "@arene.tn", "pseudo_" + tag, "gh_" + tag,
                "Tunisie", "Tunis", Niveau.INTERMEDIAIRE, List.of("Java")
        ));
    }

    private Request dummyRequest() {
        return Request.create(Request.HttpMethod.GET, "http://ms1-challenges/api/challenges/1",
                Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
    }

    @Test
    void applyValidSoloReturns201AndDuplicateReturns409() throws Exception {
        UUID challengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));
        when(challengeClient.findById(challengeId)).thenReturn(openChallenge(challengeId));

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Je souhaite participer à ce défi."
                }
                """.formatted(challengeId, user.getId());

        // Scénario 1 : 201 Created
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.challengeId").value(challengeId.toString()))
                .andExpect(jsonPath("$.deposantId").value(user.getId().toString()));

        // Scénario 2 : deuxième candidature au même défi -> 409 Conflict
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict());
    }

    @Test
    void applyToClosedChallengeReturns409() throws Exception {
        UUID challengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));
        ChallengeDto closed = new ChallengeDto(
                challengeId, "Closed", "Desc", UUID.randomUUID(),
                LocalDateTime.now().plusDays(5), List.of(), "CLOSED",
                LocalDateTime.now().minusDays(5), LocalDateTime.now().minusDays(4)
        );
        when(challengeClient.findById(challengeId)).thenReturn(closed);

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Tentative sur défi clos"
                }
                """.formatted(challengeId, user.getId());

        // Scénario 3 : 409 Conflict
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict());
    }

    @Test
    void applyWithMissingChallengeReturns404() throws Exception {
        UUID missingChallengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));
        when(challengeClient.findById(missingChallengeId))
                .thenThrow(new RemoteResourceNotFoundException("Défi introuvable"));

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Challenge inexistant"
                }
                """.formatted(missingChallengeId, user.getId());

        // Scénario 4 : 404 Not Found
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isNotFound());
    }

    @Test
    void applyWithFutureDateReturns400() throws Exception {
        UUID challengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));
        String futureDate = LocalDate.now().plusDays(3).toString();

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Date future",
                  "applicationDate": "%s"
                }
                """.formatted(challengeId, user.getId(), futureDate);

        // Règle 5 : 400 Bad Request
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest());
    }

    @Test
    void applyWhenMs1UnavailableReturns503AndDecodeErrorReturns502() throws Exception {
        UUID challengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Test erreurs distantes"
                }
                """.formatted(challengeId, user.getId());

        // Scénario 5 : MS1 arrêté / absent d'Eureka -> 503 Service Unavailable
        doThrow(new RetryableException(503, "Connection refused", Request.HttpMethod.GET, (Long) null, dummyRequest()))
                .when(challengeClient).findById(challengeId);

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isServiceUnavailable());

        // Réponse JSON illisible -> 502 Bad Gateway
        doThrow(new DecodeException(200, "Invalid JSON", dummyRequest()))
                .when(challengeClient).findById(challengeId);

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadGateway());
    }

    @Test
    void getEnrichedApplicationUsesResilience4jFallbackWhenMs1IsDown() throws Exception {
        UUID challengeId = UUID.randomUUID();
        Utilisateur user = newUser(UUID.randomUUID().toString().substring(0, 8));
        when(challengeClient.findById(challengeId)).thenReturn(openChallenge(challengeId));

        String payload = """
                {
                  "challengeId": "%s",
                  "type": "SOLO",
                  "deposantId": "%s",
                  "motivation": "Test enrichissement"
                }
                """.formatted(challengeId, user.getId());

        String responseJson = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String createdId = responseJson.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");

        when(challengeClient.findById(challengeId))
                .thenThrow(new RetryableException(503, "MS1 down", Request.HttpMethod.GET, (Long) null, dummyRequest()));

        mockMvc.perform(get("/api/applications/{id}", createdId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.challengeStatusNote", containsString("fallback")));
    }
}
