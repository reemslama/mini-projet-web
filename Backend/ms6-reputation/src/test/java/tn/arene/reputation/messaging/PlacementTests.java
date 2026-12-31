package tn.arene.reputation.messaging;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.amqp.core.Message;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import tn.arene.reputation.consumer.ChallengePrizesConsumer;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.dto.Responses.EventResponse;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.services.IReputationService;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static tn.arene.reputation.entities.ReputationEventType.CHALLENGE_PODIUM;
import static tn.arene.reputation.entities.ReputationEventType.CHALLENGE_WON;
import static tn.arene.reputation.entities.ReputationEventType.SUBMISSION_PASSED;

/** Rang -> points, avec la meme regle pour MS4 (winner.declared) et MS1 (challengePrizesQueue). */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.rabbitmq.listener.simple.auto-startup=false"
})
@ExtendWith(OutputCaptureExtension.class)
class PlacementTests {

    @Autowired
    WinnerDeclaredListener ms4;

    @Autowired
    ChallengePrizesConsumer ms1;

    @Autowired
    IReputationService service;

    private final UUID dev = UUID.randomUUID();
    private final UUID challenge = UUID.randomUUID();

    @ParameterizedTest
    @CsvSource({
            "1, CHALLENGE_WON,    100, 1",
            "2, CHALLENGE_PODIUM, 50,  0",
            "3, CHALLENGE_PODIUM, 30,  0"
    })
    void bothListenersUseTheSameRule(int rank, ReputationEventType type, int points, int wins) throws Exception {
        winnerFromMs4(rank);
        assertProfile(type, points, wins);

        UUID other = UUID.randomUUID();
        prizeFromMs1(other, rank);
        assertThat(service.findEvents(other)).extracting("type").containsExactly(type);
        assertThat(service.findByDeveloper(other).score()).isEqualTo(points);
    }

    @Test
    void podiumThenWonKeepsOnlyThePodium(CapturedOutput output) throws Exception {
        winnerFromMs4(2);
        prizeFromMs1(dev, 1);

        assertProfile(CHALLENGE_PODIUM, 50, 0);
        assertThat(output).contains("Place ignorée").doesNotContain("Doublon ignoré");
    }

    @Test
    void wonThenPodiumKeepsOnlyTheWin(CapturedOutput output) throws Exception {
        prizeFromMs1(dev, 1);
        winnerFromMs4(2);

        assertProfile(CHALLENGE_WON, 100, 1);
        assertThat(output).contains("Place ignorée").doesNotContain("Doublon ignoré");
    }

    @Test
    void secondPlaceThenThirdPlaceKeepsOnlyTheFirstReceived() throws Exception {
        winnerFromMs4(2);
        prizeFromMs1(dev, 3);

        assertProfile(CHALLENGE_PODIUM, 50, 0);
    }

    @Test
    void placesOnTwoChallengesBothCount() throws Exception {
        winnerFromMs4(2);
        service.ingest(new ReputationEventRequest(CHALLENGE_PODIUM, dev, UUID.randomUUID(), 30, null));

        // Reste sous les 120 points d'Amine : la base de test est partagee avec ReputationApplicationTests
        assertThat(service.findByDeveloper(dev).score()).isEqualTo(80);
    }

    @Test
    void podiumIsNotAWinEvenAfterRecompute() throws Exception {
        winnerFromMs4(2);
        service.ingest(new ReputationEventRequest(SUBMISSION_PASSED, dev, challenge, null, null));
        Long passedId = service.findEvents(dev).stream()
                .filter(e -> e.type() == SUBMISSION_PASSED).map(EventResponse::id).findFirst().orElseThrow();

        service.deleteEvent(passedId); // declenche recompute()

        assertProfile(CHALLENGE_PODIUM, 50, 0);
    }

    private void assertProfile(ReputationEventType type, int score, int wins) {
        assertThat(service.findEvents(dev)).extracting("type").containsExactly(type);
        var profile = service.findByDeveloper(dev);
        assertThat(profile.score()).isEqualTo(score);
        assertThat(profile.challengesWon()).isEqualTo(wins);
        assertThat(profile.badges().stream().anyMatch(b -> b.code().equals("FIRST_WIN"))).isEqualTo(wins > 0);
    }

    private void winnerFromMs4(int rank) throws Exception {
        String json = "{\"challengeId\":\"%s\",\"applicantId\":\"%s\",\"rank\":%d,\"score\":90.0}"
                .formatted(challenge, dev, rank);
        ms4.onWinnerDeclared(new Message(json.getBytes(StandardCharsets.UTF_8)));
    }

    private void prizeFromMs1(UUID developer, int rank) throws Exception {
        ms1.onPrizesAwarded("{\"challengeId\":\"%s\",\"winners\":[{\"developerId\":\"%s\",\"rank\":%d}]}"
                .formatted(challenge, developer, rank));
    }
}
