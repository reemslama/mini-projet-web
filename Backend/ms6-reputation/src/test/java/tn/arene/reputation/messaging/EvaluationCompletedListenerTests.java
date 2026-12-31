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
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.services.IReputationService;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static tn.arene.reputation.entities.ReputationEventType.SUBMISSION_PASSED;
import static tn.arene.reputation.entities.ReputationEventType.SUBMISSION_REJECTED;

/** Le listener est appele directement : aucun RabbitMQ necessaire. */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.rabbitmq.listener.simple.auto-startup=false"
})
@ExtendWith(OutputCaptureExtension.class)
class EvaluationCompletedListenerTests {

    @Autowired
    EvaluationCompletedListener listener;

    @Autowired
    IReputationService service;

    private final UUID dev = UUID.randomUUID();
    private final UUID challenge = UUID.randomUUID();

    @ParameterizedTest
    @CsvSource({
            "0,     SUBMISSION_REJECTED, 0",
            "49.99, SUBMISSION_REJECTED, 0",
            "50,    SUBMISSION_PASSED,   20",
            "80.5,  SUBMISSION_PASSED,   20"
    })
    void thresholdDecidesPassedOrRejected(String weightedScore, ReputationEventType type, int points) {
        evaluate(weightedScore);

        assertThat(service.findEvents(dev)).extracting("type").containsExactly(type);
        assertThat(service.findByDeveloper(dev).score()).isEqualTo(points);
    }

    @Test
    void secondPassingEvaluationCountsOnce(CapturedOutput output) {
        evaluate("80");
        evaluate("95");

        assertThat(service.findByDeveloper(dev).score()).isEqualTo(20);
        assertThat(service.findByDeveloper(dev).submissionsPassed()).isEqualTo(1);
        assertThat(output).contains("Doublon ignoré").doesNotContain("Rejet ignoré");
    }

    @Test
    void rejectedAfterPassedIsIgnored(CapturedOutput output) {
        evaluate("80");
        evaluate("20");

        assertThat(service.findEvents(dev)).extracting("type").containsExactly(SUBMISSION_PASSED);
        assertThat(service.findByDeveloper(dev).score()).isEqualTo(20);
        assertThat(output).contains("Rejet ignoré").doesNotContain("Doublon ignoré");
    }

    @Test
    void passedAfterRejectedStillCounts() {
        evaluate("20");
        evaluate("80");

        assertThat(service.findEvents(dev)).extracting("type")
                .containsExactlyInAnyOrder(SUBMISSION_REJECTED, SUBMISSION_PASSED);
        assertThat(service.findByDeveloper(dev).score()).isEqualTo(20);
    }

    @Test
    void missingScoreIsNotCountedAsRejected() {
        send("{\"applicantId\":\"%s\",\"challengeId\":\"%s\"}".formatted(dev, challenge));

        assertThat(service.findEvents(dev)).isEmpty();
    }

    /** Meme JSON que EvaluationCompletedEvent de MS4. */
    private void evaluate(String weightedScore) {
        send("{\"evaluationId\":\"%s\",\"submissionId\":\"%s\",\"challengeId\":\"%s\",\"applicantId\":\"%s\",\"weightedScore\":%s}"
                .formatted(UUID.randomUUID(), UUID.randomUUID(), challenge, dev, weightedScore));
    }

    private void send(String json) {
        listener.onEvaluationCompleted(new Message(json.getBytes(StandardCharsets.UTF_8)));
    }
}
