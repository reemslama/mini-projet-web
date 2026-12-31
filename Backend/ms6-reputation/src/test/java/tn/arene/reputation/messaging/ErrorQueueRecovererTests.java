package tn.arene.reputation.messaging;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import tn.arene.reputation.config.RabbitMQConfig;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class ErrorQueueRecovererTests {

    @Test
    void failedMessageIsRepublishedWithoutTheUserToken() {
        RabbitTemplate template = mock(RabbitTemplate.class);
        MessageProperties properties = new MessageProperties();
        properties.setHeader("Authorization", "Bearer token-utilisateur");
        Message failed = new Message("{\"rank\":9}".getBytes(StandardCharsets.UTF_8), properties);

        new RabbitMQConfig().ms6MessageRecoverer(template)
                .recover(failed, new IllegalArgumentException("Champ obligatoire absent : applicantId"));

        ArgumentCaptor<Message> sent = ArgumentCaptor.forClass(Message.class);
        verify(template).send(eq(""), eq(RabbitMQConfig.ERROR_QUEUE), sent.capture());
        assertThat(sent.getValue().getBody()).isEqualTo("{\"rank\":9}".getBytes(StandardCharsets.UTF_8));
        assertThat(sent.getValue().getMessageProperties().getHeaders())
                .doesNotContainKey("Authorization")
                .containsEntry("x-exception-message", "Champ obligatoire absent : applicantId");
    }
}
