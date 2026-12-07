package tn.esprit.arene.participants.exception;

/** Ressource distante introuvable (404) traduite par le FeignErrorDecoder. */
public class RemoteResourceNotFoundException extends RuntimeException {
    public RemoteResourceNotFoundException(String message) {
        super(message);
    }
}
