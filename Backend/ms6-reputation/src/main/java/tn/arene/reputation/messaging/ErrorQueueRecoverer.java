package tn.arene.reputation.messaging;

import org.springframework.amqp.core.AmqpTemplate;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.retry.RepublishMessageRecoverer;

import java.util.Map;

/** Envoie le message en echec vers la file d'erreur, sans le JWT de l'utilisateur que MS4 met dans les en-tetes. */
public class ErrorQueueRecoverer extends RepublishMessageRecoverer {

    public ErrorQueueRecoverer(AmqpTemplate template, String errorQueue) {
        // L'echange par defaut "" livre directement a la file dont le nom est la cle de routage
        super(template, "", errorQueue);
    }

    /** Appelee juste avant l'envoi : on retire le token, sans rien ajouter. */
    @Override
    protected Map<String, Object> additionalHeaders(Message message, Throwable cause) {
        message.getMessageProperties().getHeaders().remove("Authorization");
        return Map.of();
    }
}
