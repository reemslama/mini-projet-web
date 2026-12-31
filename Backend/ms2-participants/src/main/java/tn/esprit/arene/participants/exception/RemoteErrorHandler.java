package tn.esprit.arene.participants.exception;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RemoteErrorHandler {

    @ExceptionHandler(FeignException.NotFound.class)
    ResponseEntity<Map<String, Object>> notFound(FeignException e) {
        return body(404, "Défi introuvable dans MS1");
    }

    @ExceptionHandler({RetryableException.class, FeignException.ServiceUnavailable.class})
    ResponseEntity<Map<String, Object>> unavailable(Exception e) {
        return body(503, "Service MS1 Challenges indisponible");
    }

    @ExceptionHandler({FeignException.Unauthorized.class, FeignException.Forbidden.class})
    ResponseEntity<Map<String, Object>> refused(FeignException e) {
        return body(502, "MS1 a refusé le jeton transmis");
    }

    @ExceptionHandler(DecodeException.class)
    ResponseEntity<Map<String, Object>> badGateway(Exception e) {
        return body(502, "Réponse illisible de MS1 Challenges");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, Object>> status(ResponseStatusException e) {
        return body(e.getStatusCode().value(), e.getReason());
    }

    private ResponseEntity<Map<String, Object>> body(int status, String message) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("status", status);
        m.put("message", message);
        m.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(status).body(m);
    }
}