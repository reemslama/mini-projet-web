package tn.arene.ms8.mcp;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import tn.arene.ms8.tool.McpToolService;

/**
 * REST facade over the same Arene tools exposed via MCP.
 * <p>
 * This makes the server usable as a ChatGPT GPT Action (OpenAPI) / "plugin-style" integration,
 * while /mcp remains the MCP JSON-RPC endpoint for MCP clients (Codex, Claude Code, etc.).
 * </p>
 */
@RestController
@RequestMapping(path = "/actions", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Actions", description = "REST tool endpoints for GPT Actions / plugin-style clients")
public class ActionController {

	private final McpToolService toolService;

	public ActionController(McpToolService toolService) {
		this.toolService = toolService;
	}

	@GetMapping("/challenges")
	@Operation(summary = "List challenges", description = "Read-only. Mirrors MCP tool list_challenges.")
	public Object listChallenges(@RequestParam(required = false) String status) {
		return toolService.callToolRaw("list_challenges", status == null ? Map.of() : Map.of("status", status));
	}

	@GetMapping("/submissions/{submissionId}/context")
	@Operation(summary = "Get submission context", description = "Read-only. Mirrors MCP tool get_submission_context.")
	public Object getSubmissionContext(@PathVariable UUID submissionId) {
		return toolService.callToolRaw("get_submission_context", Map.of("submissionId", submissionId.toString()));
	}

	@GetMapping("/verifications/{submissionId}")
	@Operation(summary = "Get verification report", description = "Read-only. Returns latest MS5 similarity report for a submission. Mirrors MCP tool get_verification.")
	public Object getVerification(@PathVariable UUID submissionId) {
		return toolService.callToolRaw("get_verification", Map.of("submissionId", submissionId.toString()));
	}

	@GetMapping("/developers/{developerId}/reputation")
	@Operation(summary = "Get developer reputation", description = "Read-only. Mirrors MCP tool get_reputation.")
	public Object getReputation(@PathVariable UUID developerId) {
		return toolService.callToolRaw("get_reputation", Map.of("developerId", developerId.toString()));
	}

	@PostMapping(path = "/verifications/launch", consumes = MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary = "Launch verification (gated)", description = "Mutating/idempotent. Mirrors MCP tool launch_verification. Disabled by default.")
	public Object launchVerification(@RequestBody Map<String, Object> body) {
		return toolService.callToolRaw("launch_verification", body == null ? Map.of() : body);
	}
}
