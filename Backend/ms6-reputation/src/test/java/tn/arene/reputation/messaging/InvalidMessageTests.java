package tn.arene.reputation.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.amqp.core.Message;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import tn.arene.reputation.consumer.ChallengePrizesConsumer;
import tn.arene.reputation.services.IReputationService;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Un message invalide doit lever une exception, sinon RabbitMQ le croit traite et il est perdu. */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.rabbitmq.listener.simple.auto-startup=false"
})
class InvalidMessageTests {

    private static final String ID = "33333333-3333-3333-3333-333333333333";

    @Autowired
    EvaluationCompletedListener evaluations;

    @Autowired
    WinnerDeclaredListener winners;

    @Autowired
    ChallengePrizesConsumer prizes;

    @Autowired
    IReputationService service;

    @Test
    void malformedJsonThrowsInEveryListener() {
        assertThatThrownBy(() -> evaluations.onEvaluationCompleted(message("pas du json")))
                .isInstanceOf(JsonProcessingException.class);
        assertThatThrownBy(() -> winners.onWinnerDeclared(message("pas du json")))
                .isInstanceOf(JsonProcessingException.class);
        assertThatThrownBy(() -> prizes.onPrizesAwarded("pas du json"))
                .isInstanceOf(JsonProcessingException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",
            "{}",
            "{'challengeId':'" + ID + "','weightedScore':80}",
            "{'applicantId':'" + ID + "','weightedScore':80}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "'}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "','weightedScore':null}",
            "{'applicantId':'pas-un-uuid','challengeId':'" + ID + "','weightedScore':80}"
    })
    void incompleteEvaluationThrows(String json) {
        assertThatThrownBy(() -> evaluations.onEvaluationCompleted(message(json)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{'challengeId':'" + ID + "','rank':1}",
            "{'applicantId':'" + ID + "','rank':1}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "'}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "','rank':0}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "','rank':4}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "','rank':1.5}",
            "{'applicantId':'" + ID + "','challengeId':'" + ID + "','rank':'1'}"
    })
    void incompleteWinnerThrows(String json) {
        assertThatThrownBy(() -> winners.onWinnerDeclared(message(json)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{'winners':[{'developerId':'" + ID + "','rank':1}]}",
            "{'challengeId':'" + ID + "'}",
            "{'challengeId':'" + ID + "','winners':[]}",
            "{'challengeId':'" + ID + "','winners':[{'developerId':'" + ID + "'}]}",
            "{'challengeId':'" + ID + "','winners':[{'developerId':'" + ID + "','rank':4}]}"
    })
    void incompletePrizesThrow(String json) {
        assertThatThrownBy(() -> prizes.onPrizesAwarded(json.replace('\'', '"')))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void oneInvalidWinnerMeansNoWinnerIsSaved() {
        UUID dev = UUID.randomUUID();
        String json = "{'challengeId':'%s','winners':[{'developerId':'%s','rank':1},{'developerId':'%s','rank':4}]}"
                .formatted(ID, dev, ID).replace('\'', '"');

        assertThatThrownBy(() -> prizes.onPrizesAwarded(json)).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.findEvents(dev)).isEmpty();
    }

    /** Apostrophes a la place des guillemets pour garder un JSON lisible dans les tests. */
    private static Message message(String json) {
        return new Message(json.replace('\'', '"').getBytes(StandardCharsets.UTF_8));
    }
}
