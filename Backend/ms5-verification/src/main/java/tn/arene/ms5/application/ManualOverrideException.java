package tn.arene.ms5.application;

/** Un verdict manuel existe déjà dans MS3 : ne jamais l'écraser. */
public class ManualOverrideException extends RuntimeException {

	public ManualOverrideException(String message) {
		super(message);
	}
}
