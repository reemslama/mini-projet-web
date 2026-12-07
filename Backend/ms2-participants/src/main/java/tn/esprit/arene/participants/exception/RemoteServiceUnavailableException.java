package tn.esprit.arene.participants.exception;

/** Service distant indisponible ou absent d'Eureka (503). */
public class RemoteServiceUnavailableException extends RuntimeException {
    public RemoteServiceUnavailableException(String message) {
        super(message);
    }

    public RemoteServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
