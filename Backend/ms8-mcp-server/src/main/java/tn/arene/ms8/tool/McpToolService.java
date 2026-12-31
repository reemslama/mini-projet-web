package tn.arene.ms8.tool;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms8.client.ChallengeClient;
import tn.arene.ms8.client.ReputationClient;
import tn.arene.ms8.client.SubmissionClient;
import tn.arene.ms8.client.VerificationClient;
import tn.arene.ms8.mcp.McpModels.ToolCallResult;
import tn.arene.ms8.mcp.McpModels.ToolDefinition;

/**
 * MCP tool registry/execution.
 *
 * v1 read tools: list_challenges, get_submission_context, get_verification, get_reputation.
 * v1.1 write tool (feature-flagged): launch_verification(submissionId only).
 */
@Service
public class McpToolService {

	private static final Set<String> LAUNCH_ALLOWED_KEYS = Set.of("submissionId");

	private final ChallengeClient challengeClient;
	private final SubmissionClient submissionClient;
	private final VerificationClient verificationClient;
	private final ReputationClient reputationClient;
	private final ObjectMapper objectMapper;
	private final boolean launchEnabled;

	public McpToolService(ChallengeClient challengeClient, SubmissionClient submissionClient,
			VerificationClient verificationClient, ReputationClient reputationClient,
			ObjectMapper objectMapper,
			@Value("${ms8.tools.launch-verification.enabled:false}") boolean launchEnabled) {
		this.challengeClient = challengeClient;
		this.submissionClient = submissionClient;
		this.verificationClient = verificationClient;
		this.reputationClient = reputationClient;
		this.objectMapper = objectMapper;
		this.launchEnabled = launchEnabled;
	}

	public List<ToolDefinition> listTools() {
		return List.of(
				tool("list_challenges", "List Arene challenges (MS1). Read-only.",
						Map.of("type", "object", "properties",
								Map.of("status", Map.of("type", "string", "description", "Optional challenge status filter")),
								"additionalProperties", false)),
				tool("get_submission_context", "Get enriched submission context by submissionId (MS3). Read-only.",
						Map.of("type", "object", "properties",
								Map.of("submissionId", Map.of("type", "string", "format", "uuid")),
								"required", List.of("submissionId"), "additionalProperties", false)),
				tool("get_verification",
						"Get the latest MS5 similarity/verification report for a submission (by submissionId). Read-only.",
						Map.of("type", "object", "properties",
								Map.of("submissionId",
										Map.of("type", "string", "format", "uuid", "description", "Submission UUID")),
								"required", List.of("submissionId"), "additionalProperties", false)),
				tool("get_reputation", "Get developer reputation by developerId (MS6). Read-only.",
						Map.of("type", "object", "properties",
								Map.of("developerId", Map.of("type", "string", "format", "uuid")),
								"required", List.of("developerId"), "additionalProperties", false)),
				tool("launch_verification",
						"Launch MS5 similarity verification for a submission (mutating but idempotent). "
								+ "Gated by ms8.tools.launch-verification.enabled (default false).",
						Map.of("type", "object", "properties",
								Map.of("submissionId", Map.of("type", "string", "format", "uuid",
										"description", "Submission UUID. Only this field is accepted.")),
								"required", List.of("submissionId"), "additionalProperties", false)));
	}

	public ToolCallResult callTool(String name, Map<String, Object> args) {
		try {
			Object raw = callToolRaw(name, args);
			return ToolCallResult.text(json(raw));
		}
		catch (IllegalArgumentException e) {
			return ToolCallResult.error("Invalid arguments: " + e.getMessage());
		}
		catch (Exception e) {
			// Avoid leaking internal details/tokens; Feign errors surface as message.
			String message = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
			return ToolCallResult.error("Tool execution failed: " + message);
		}
	}

	/**
	 * Execute a tool and return the raw result object (for REST/action facades).
	 * Throws IllegalArgumentException for bad input; propagates downstream errors.
	 */
	public Object callToolRaw(String name, Map<String, Object> args) {
		return switch (name) {
			case "list_challenges" -> challengeClient.listChallenges(optionalString(args, "status"));
			case "get_submission_context" -> submissionClient.getSubmissionContext(requiredUuid(args, "submissionId"));
			case "get_verification" -> verificationClient.getVerification(requiredUuidAny(args, "submissionId", "verificationId"));
			case "get_reputation" -> reputationClient.getReputation(requiredUuid(args, "developerId"));
			case "launch_verification" -> launchVerificationRaw(args);
			default -> throw new IllegalArgumentException("Unknown tool: " + name);
		};
	}

	private Object launchVerificationRaw(Map<String, Object> args) {
		if (!launchEnabled) {
			throw new IllegalArgumentException(
					"launch_verification is disabled (ms8.tools.launch-verification.enabled=false)");
		}
		validateOnlyAllowedKeys(args, LAUNCH_ALLOWED_KEYS, "launch_verification");
		UUID submissionId = requiredUuid(args, "submissionId");
		// Only submissionId is sent; MS5 enriches server-side.
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("submissionId", submissionId.toString());
		return verificationClient.launchVerification(body);
	}

	private static void validateOnlyAllowedKeys(Map<String, Object> args, Set<String> allowed, String toolName) {
		if (args == null) {
			return;
		}
		for (String key : args.keySet()) {
			if (!allowed.contains(key)) {
				throw new IllegalArgumentException(
						toolName + " does not accept argument '" + key + "'. Allowed: " + allowed);
			}
		}
	}

	private static UUID requiredUuid(Map<String, Object> args, String field) {
		return requiredUuidAny(args, field);
	}

	private static UUID requiredUuidAny(Map<String, Object> args, String... fields) {
		if (args == null) {
			throw new IllegalArgumentException(fields[0] + " is required");
		}
		for (String field : fields) {
			if (args.containsKey(field) && args.get(field) != null) {
				Object value = args.get(field);
				if (!(value instanceof String s) || s.isBlank()) {
					throw new IllegalArgumentException(field + " must be a UUID string");
				}
				try {
					return UUID.fromString(s.trim());
				}
				catch (IllegalArgumentException e) {
					throw new IllegalArgumentException(field + " must be a valid UUID");
				}
			}
		}
		throw new IllegalArgumentException(fields[0] + " is required");
	}

	private static String optionalString(Map<String, Object> args, String field) {
		if (args == null || args.get(field) == null) {
			return null;
		}
		Object value = args.get(field);
		if (!(value instanceof String s)) {
			throw new IllegalArgumentException(field + " must be a string");
		}
		String trimmed = s.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	private String json(Object value) {
		try {
			return objectMapper.writeValueAsString(value);
		}
		catch (JsonProcessingException e) {
			throw new IllegalStateException("Failed to serialize tool result", e);
		}
	}

	private static ToolDefinition tool(String name, String description, Map<String, Object> inputSchema) {
		return new ToolDefinition(name, description, inputSchema);
	}
}
