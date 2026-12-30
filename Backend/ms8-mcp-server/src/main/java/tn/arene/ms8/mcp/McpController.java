package tn.arene.ms8.mcp;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import tn.arene.ms8.mcp.McpModels.JsonRpcRequest;
import tn.arene.ms8.mcp.McpModels.JsonRpcResponse;
import tn.arene.ms8.mcp.McpModels.ToolCallResult;
import tn.arene.ms8.tool.McpToolService;

/**
 * Minimal MCP-compatible HTTP/SSE skeleton.
 *
 * <p>Supported JSON-RPC methods: initialize, notifications/initialized, ping, tools/list, tools/call.
 * This is intentionally small and compile-safe; swap to Spring AI MCP Server starter when the
 * Boot/AI version matrix is verified (see README in this module).</p>
 */
@RestController
@RequestMapping("/mcp")
public class McpController {

	private final McpToolService toolService;
	private final ExecutorService sseExecutor = Executors.newCachedThreadPool();

	public McpController(McpToolService toolService) {
		this.toolService = toolService;
	}

	@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	public org.springframework.http.ResponseEntity<JsonRpcResponse> handle(@RequestBody JsonRpcRequest request) {
		if (request == null || request.method() == null || request.method().isBlank()) {
			return org.springframework.http.ResponseEntity.badRequest()
					.body(JsonRpcResponse.error(null, -32600, "Invalid JSON-RPC request: method is required"));
		}
		String method = request.method();
		Map<String, Object> params = request.params() == null ? Map.of() : request.params();

		// JSON-RPC notifications have no id and must not receive a response body.
		boolean notification = request.id() == null && method.startsWith("notifications/");

		JsonRpcResponse response = switch (method) {
			case "initialize" -> JsonRpcResponse.ok(request.id(), initializeResult());
			case "notifications/initialized", "initialized" -> JsonRpcResponse.ok(request.id(), Map.of("ok", true));
			case "ping" -> JsonRpcResponse.ok(request.id(), Map.of());
			case "tools/list" -> JsonRpcResponse.ok(request.id(), Map.of("tools", toolService.listTools()));
			case "tools/call" -> JsonRpcResponse.ok(request.id(), callTool(params));
			// Common MCP probes: return empty lists instead of method-not-found noise.
			case "resources/list" -> JsonRpcResponse.ok(request.id(), Map.of("resources", List.of()));
			case "resources/templates/list" -> JsonRpcResponse.ok(request.id(), Map.of("resourceTemplates", List.of()));
			case "prompts/list" -> JsonRpcResponse.ok(request.id(), Map.of("prompts", List.of()));
			default -> JsonRpcResponse.error(request.id(), -32601, "Method not found: " + method);
		};

		if (notification) {
			return org.springframework.http.ResponseEntity.noContent().build();
		}
		return org.springframework.http.ResponseEntity.ok(response);
	}

	/**
	 * Minimal SSE endpoint for MCP HTTP+SSE transport discovery.
	 * Emits the message endpoint URL; clients then POST JSON-RPC messages to /mcp.
	 */
	@GetMapping(path = "/sse", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
	public SseEmitter sse() {
		SseEmitter emitter = new SseEmitter(0L);
		sseExecutor.execute(() -> {
			try {
				emitter.send(SseEmitter.event().name("endpoint").data("/mcp"));
				// keep connection open; client closes when done. Heartbeat is TODO.
			}
			catch (IOException e) {
				emitter.completeWithError(e);
			}
		});
		return emitter;
	}

	private Map<String, Object> initializeResult() {
		Map<String, Object> result = new LinkedHashMap<>();
		result.put("protocolVersion", "2024-11-05");
		Map<String, Object> capabilities = new LinkedHashMap<>();
		capabilities.put("tools", Map.of("listChanged", false));
		result.put("capabilities", capabilities);
		result.put("serverInfo", Map.of("name", "ms8-mcp-server", "version", "0.0.1"));
		return result;
	}

	private ToolCallResult callTool(Map<String, Object> params) {
		Object nameObj = params.get("name");
		if (!(nameObj instanceof String name) || name.isBlank()) {
			return ToolCallResult.error("tools/call requires a string 'name'");
		}
		Object argsObj = params.get("arguments");
		Map<String, Object> args;
		if (argsObj == null) {
			args = Map.of();
		}
		else if (argsObj instanceof Map<?, ?> raw) {
			args = coerceMap(raw);
		}
		else {
			return ToolCallResult.error("tools/call 'arguments' must be an object");
		}
		return toolService.callTool(name, args);
	}

	@SuppressWarnings("unchecked")
	private static Map<String, Object> coerceMap(Map<?, ?> raw) {
		Map<String, Object> out = new LinkedHashMap<>();
		for (Map.Entry<?, ?> entry : raw.entrySet()) {
			if (!(entry.getKey() instanceof String key)) {
				throw new IllegalArgumentException("Tool arguments keys must be strings");
			}
			out.put(key, entry.getValue());
		}
		return out;
	}
}
