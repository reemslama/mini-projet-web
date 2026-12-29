package tn.arene.ms8.mcp;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Minimal JSON-RPC/MCP DTOs for the MS8 skeleton. */
public final class McpModels {

	private McpModels() {
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record JsonRpcRequest(
			@JsonProperty("jsonrpc") String jsonrpc,
			@JsonProperty("id") Object id,
			@JsonProperty("method") String method,
			@JsonProperty("params") Map<String, Object> params) {
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record JsonRpcResponse(
			@JsonProperty("jsonrpc") String jsonrpc,
			@JsonProperty("id") Object id,
			@JsonProperty("result") Object result,
			@JsonProperty("error") JsonRpcError error) {

		public static JsonRpcResponse ok(Object id, Object result) {
			return new JsonRpcResponse("2.0", id, result, null);
		}

		public static JsonRpcResponse error(Object id, int code, String message) {
			return new JsonRpcResponse("2.0", id, null, new JsonRpcError(code, message, null));
		}
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record JsonRpcError(
			@JsonProperty("code") int code,
			@JsonProperty("message") String message,
			@JsonProperty("data") Object data) {
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record ToolDefinition(
			@JsonProperty("name") String name,
			@JsonProperty("description") String description,
			@JsonProperty("inputSchema") Map<String, Object> inputSchema) {
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record ToolCallResult(
			@JsonProperty("content") List<ToolContent> content,
			@JsonProperty("isError") Boolean isError) {

		public static ToolCallResult text(String text) {
			return new ToolCallResult(List.of(new ToolContent("text", text)), false);
		}

		public static ToolCallResult error(String text) {
			return new ToolCallResult(List.of(new ToolContent("text", text)), true);
		}
	}

	@JsonInclude(JsonInclude.Include.NON_NULL)
	public record ToolContent(
			@JsonProperty("type") String type,
			@JsonProperty("text") String text) {
	}
}
