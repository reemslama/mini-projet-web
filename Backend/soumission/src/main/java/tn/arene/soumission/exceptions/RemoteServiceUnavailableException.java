package tn.arene.soumission.exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** Service distant arrêté ou absent d'Eureka -> HTTP 503. */
@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class RemoteServiceUnavailableException extends RuntimeException {

	public RemoteServiceUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}

	public RemoteServiceUnavailableException(String message) {
		super(message);
	}
}
