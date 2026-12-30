package tn.arene.ms8.mcp;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** REST error shape for /actions endpoints (GPT Action / plugin-style clients). */
@RestControllerAdvice(assignableTypes = ActionController.class)
public class ActionExceptionHandler {

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<Map<String, Object>> badRequest(IllegalArgumentException e) {
		return ResponseEntity.badRequest().body(Map.of("error", "bad_request", "message", String.valueOf(e.getMessage())));
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<Map<String, Object>> internal(Exception e) {
		String message = e.getMessage() == null ? "Internal error" : e.getMessage();
		return ResponseEntity.internalServerError().body(Map.of("error", "internal_error", "message", message));
	}
}
