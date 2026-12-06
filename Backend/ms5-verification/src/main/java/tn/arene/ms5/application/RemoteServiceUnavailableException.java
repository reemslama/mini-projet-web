package tn.arene.ms5.application;

/** Service distant (MS3) arrêté ou absent d'Eureka -> HTTP 503. */
public class RemoteServiceUnavailableException extends RuntimeException {

	public RemoteServiceUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}

	public RemoteServiceUnavailableException(String message) {
		super(message);
	}
}
