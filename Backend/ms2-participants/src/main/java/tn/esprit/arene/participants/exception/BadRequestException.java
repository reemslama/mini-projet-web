package tn.esprit.arene.participants.exception;

/** Erreur 400 Bad Request pour les validations métier d'entrée (ex: date future). */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
