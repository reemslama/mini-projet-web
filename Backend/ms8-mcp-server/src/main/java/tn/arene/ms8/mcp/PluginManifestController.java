package tn.arene.ms8.mcp;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Serves a legacy ChatGPT plugin manifest (/.well-known/ai-plugin.json) and a small metadata doc.
 * <p>
 * Note: ChatGPT "plugins" were deprecated in favor of GPT Actions (OpenAPI) and, more recently,
 * MCP connectors. This endpoint is kept for educational packaging and compatibility.
 * </p>
 */
@RestController
public class PluginManifestController {

	private final String publicBaseUrl;

	public PluginManifestController(@Value("${ms8.public-base-url:http://localhost:8089}") String publicBaseUrl) {
		this.publicBaseUrl = publicBaseUrl.endsWith("/") ? publicBaseUrl.substring(0, publicBaseUrl.length() - 1) : publicBaseUrl;
	}

	@GetMapping(path = "/.well-known/ai-plugin.json", produces = MediaType.APPLICATION_JSON_VALUE)
	public Map<String, Object> aiPluginManifest() {
		Map<String, Object> manifest = new LinkedHashMap<>();
		manifest.put("schema_version", "v1");
		manifest.put("name_for_human", "Arene MCP");
		manifest.put("name_for_model", "arene_mcp");
		manifest.put("description_for_human", "Read Arene challenges, submissions, verifications and reputation. (Educational MCP demo)");
		manifest.put("description_for_model",
				"Use this to list challenges, fetch submission context, get verification status, and get developer reputation from Arene. "
						+ "Prefer read tools. launch_verification is gated and idempotent. Do not guess UUIDs.");
		manifest.put("auth", Map.of("type", "none"));
		manifest.put("api", Map.of("type", "openapi", "url", publicBaseUrl + "/v3/api-docs", "is_user_authenticated", false));
		manifest.put("logo_url", publicBaseUrl + "/logo.png");
		manifest.put("contact_email", "support@example.com");
		manifest.put("legal_info_url", publicBaseUrl + "/legal");
		return manifest;
	}

	@GetMapping(path = "/.well-known/mcp.json", produces = MediaType.APPLICATION_JSON_VALUE)
	public Map<String, Object> mcpMetadata() {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("name", "ms8-mcp-server");
		m.put("version", "0.0.1");
		m.put("mcp", Map.of("endpoint", publicBaseUrl + "/mcp", "sse", publicBaseUrl + "/mcp/sse"));
		m.put("actions_openapi", publicBaseUrl + "/v3/api-docs");
		return m;
	}
}
