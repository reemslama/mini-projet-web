package tn.arene.ms8.mcp;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import tn.arene.ms8.mcp.McpModels.JsonRpcResponse;

/** Keeps MCP endpoint errors in JSON-RPC shape. */
@RestControllerAdvice(assignableTypes = McpController.class)
public class McpExceptionHandler {

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<JsonRpcResponse> badRequest(IllegalArgumentException e) {
		return ResponseEntity.badRequest().body(JsonRpcResponse.error(null, -32602, e.getMessage()));
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<JsonRpcResponse> internal(Exception e) {
		String message = e.getMessage() == null ? "Internal error" : e.getMessage();
		return ResponseEntity.internalServerError().body(JsonRpcResponse.error(null, -32603, message));
	}
}
