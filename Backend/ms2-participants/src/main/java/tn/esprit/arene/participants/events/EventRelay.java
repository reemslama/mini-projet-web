package tn.esprit.arene.participants.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.esprit.arene.participants.config.RabbitConfig;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

@Component
public class EventRelay {

    private static final Logger log = LoggerFactory.getLogger(EventRelay.class);
    private final RabbitTemplate rabbit;

    public EventRelay(RabbitTemplate rabbit) { this.rabbit = rabbit; }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onApplicationRegistered(Events.ApplicationRegistered e) {
        try {
            // propage le jeton de l'utilisateur dans l'en-tete du message
            var auth = SecurityContextHolder.getContext().getAuthentication();
            rabbit.convertAndSend(RabbitConfig.EXCHANGE, "application.registered", e, message -> {
                if (auth instanceof JwtAuthenticationToken jwt) {
                    message.getMessageProperties()
                            .setHeader("Authorization", "Bearer " + jwt.getToken().getTokenValue());
                }
                return message;
            });
            log.info("Événement application.registered publié : {}", e);
        } catch (AmqpException ex) {
            log.warn("RabbitMQ indisponible, événement non publié : {}", ex.getMessage());
        }
    }
}