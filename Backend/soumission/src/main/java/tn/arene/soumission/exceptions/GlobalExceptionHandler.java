package tn.arene.soumission.exceptions;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;
import io.github.resilience4j.circuitbreaker.CallNotPermittedException;
import tn.arene.soumission.dto.ErrorResponse;

/** Traduit les exceptions applicatives en enveloppe {@link ErrorResponse}. */
@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler({ ResourceNotFoundException.class, FeignException.NotFound.class })
	public ResponseEntity<ErrorResponse> handleNotFound(Exception exception, WebRequest request) {
		return build(HttpStatus.NOT_FOUND, exception.getMessage(), request);
	}

	@ExceptionHandler(ConflictException.class)
	public ResponseEntity<ErrorResponse> handleConflict(ConflictException exception, WebRequest request) {
		return build(HttpStatus.CONFLICT, exception.getMessage(), request);
	}

	@ExceptionHandler({ RetryableException.class, RemoteServiceUnavailableException.class,
			CallNotPermittedException.class, FeignException.class })
	public ResponseEntity<ErrorResponse> handleServiceUnavailable(Exception exception, WebRequest request) {
		return build(HttpStatus.SERVICE_UNAVAILABLE, "Microservice distant indisponible : " + exception.getMessage(), request);
	}

	@ExceptionHandler({ BadGatewayException.class, RemoteBadGatewayException.class, DecodeException.class })
	public ResponseEntity<ErrorResponse> handleBadGateway(Exception exception, WebRequest request) {
		return build(HttpStatus.BAD_GATEWAY, exception.getMessage(), request);
	}

	@ExceptionHandler({ IllegalArgumentException.class, HttpMessageNotReadableException.class,
			MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class })
	public ResponseEntity<ErrorResponse> handleBadRequest(Exception exception, WebRequest request) {
		return build(HttpStatus.BAD_REQUEST, exception.getMessage(), request);
	}

	private ResponseEntity<ErrorResponse> build(HttpStatus status, String message, WebRequest request) {
		String path = request.getDescription(false).replaceFirst("^uri=", "");
		ErrorResponse body = new ErrorResponse(
				Instant.now(),
				status.value(),
				status.getReasonPhrase(),
				message,
				path);
		return ResponseEntity.status(status).body(body);
	}
}
