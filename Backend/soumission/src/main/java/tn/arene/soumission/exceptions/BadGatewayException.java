package tn.arene.soumission.exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** Réponse JSON illisible ou inattendue d'un service distant -> HTTP 502. */
@ResponseStatus(HttpStatus.BAD_GATEWAY)
public class BadGatewayException extends RuntimeException {

	public BadGatewayException(String message, Throwable cause) {
		super(message, cause);
	}

	public BadGatewayException(String message) {
		super(message);
	}
}
