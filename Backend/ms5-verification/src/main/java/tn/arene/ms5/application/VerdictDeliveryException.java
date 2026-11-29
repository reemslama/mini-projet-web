package tn.arene.ms5.application;

/** MS3 reste indisponible après les tentatives configurées ; le verdict MS5 reste intact. */
public class VerdictDeliveryException extends RuntimeException {

	public VerdictDeliveryException(String message, Throwable cause) {
		super(message, cause);
	}
}
