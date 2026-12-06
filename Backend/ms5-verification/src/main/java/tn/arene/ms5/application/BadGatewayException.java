package tn.arene.ms5.application;

/** Réponse JSON illisible ou inattendue d'un service distant -> HTTP 502. */
public class BadGatewayException extends RuntimeException {

	public BadGatewayException(String message, Throwable cause) {
		super(message, cause);
	}

	public BadGatewayException(String message) {
		super(message);
	}
}
