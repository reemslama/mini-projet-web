package tn.arene.ms4evaluation.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import tn.arene.ms4evaluation.config.RabbitMQConfig;
import tn.arene.ms4evaluation.events.EvaluationCompletedEvent;
import tn.arene.ms4evaluation.events.WinnerDeclaredEvent;

@Component
@RequiredArgsConstructor
@Slf4j
public class EvaluationEventProducer {

    private final RabbitTemplate rabbitTemplate;

    // F6 : Envoyer une evaluation vers MS6
    public void publishEvaluationCompleted(
            EvaluationCompletedEvent event) {

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EXCHANGE,
                RabbitMQConfig.EVALUATION_KEY,
                event
        );

        log.info("Evaluation envoyee vers MS6 : {}",
                event.evaluationId());
    }

    // F7 : Envoyer un gagnant vers MS1
    public void publishWinnerDeclared(
            WinnerDeclaredEvent event) {

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EXCHANGE,
                RabbitMQConfig.WINNER_KEY,
                event
        );

        log.info("Gagnant envoye vers MS1 : {}",
                event.winnerId());
    }
}