package tn.esprit.arene.participants.exception;

/** Réponse distante illisible ou passerelle en échec (502 Bad Gateway). */
public class RemoteBadGatewayException extends RuntimeException {
    public RemoteBadGatewayException(String message) {
        super(message);
    }

    public RemoteBadGatewayException(String message, Throwable cause) {
        super(message, cause);
    }
}
