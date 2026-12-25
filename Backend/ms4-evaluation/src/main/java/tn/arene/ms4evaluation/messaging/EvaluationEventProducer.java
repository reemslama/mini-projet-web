package tn.arene.ms4evaluation.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.MessagePostProcessor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import tn.arene.ms4evaluation.config.RabbitMQConfig;
import tn.arene.ms4evaluation.events.EvaluationCompletedEvent;
import tn.arene.ms4evaluation.events.WinnerDeclaredEvent;

@Component
@RequiredArgsConstructor
@Slf4j
public class EvaluationEventProducer {

    private final RabbitTemplate rabbitTemplate;

    // F6 : MS4 vers MS6
    public void publishEvaluationCompleted(
            EvaluationCompletedEvent event) {

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EXCHANGE,
                RabbitMQConfig.EVALUATION_KEY,
                event,
                propagateJwt()
        );

        log.info("Evaluation envoyee vers MS6 : {}",
                event.evaluationId());
    }

    // F7 : MS4 vers MS1
    public void publishWinnerDeclared(
            WinnerDeclaredEvent event) {

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EXCHANGE,
                RabbitMQConfig.WINNER_KEY,
                event,
                propagateJwt()
        );

        log.info("Gagnant envoye vers MS1 : {}",
                event.winnerId());
    }

    // Propagation du JWT dans les headers RabbitMQ
    private MessagePostProcessor propagateJwt() {

        return message -> {

            Authentication authentication =
                    SecurityContextHolder.getContext()
                            .getAuthentication();

            if (authentication instanceof JwtAuthenticationToken jwt
                    && authentication.isAuthenticated()) {

                message.getMessageProperties().setHeader(
                        "Authorization",
                        "Bearer " + jwt.getToken().getTokenValue()
                );

                log.info("JWT propage dans le message RabbitMQ");

            } else {
                log.warn("Message publie sans JWT utilisateur");
            }

            return message;
        };
    }
}