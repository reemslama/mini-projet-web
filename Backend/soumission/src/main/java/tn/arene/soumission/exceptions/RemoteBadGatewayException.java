package tn.arene.soumission.exceptions;

/** Réponse distante illisible ou erreur passerelle (502 Bad Gateway). */
public class RemoteBadGatewayException extends RuntimeException {
	public RemoteBadGatewayException(String message) {
		super(message);
	}

	public RemoteBadGatewayException(String message, Throwable cause) {
		super(message, cause);
	}
}
