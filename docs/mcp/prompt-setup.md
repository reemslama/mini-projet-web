# Prompt-based setup (Method B)

This is a reusable prompt you can give to a coding agent so it configures Arene MCP itself. It is intentionally **provider-agnostic**: it tells the agent to inspect its own environment and use its own MCP config mechanism.

> **Before using:** make sure you have a Keycloak JWT available as an environment variable (e.g. `ARENE_MCP_TOKEN`). **Do not paste the token into the prompt.** MS8 is being scaffolded; the agent should verify the running endpoint and tool list, not guess.

## The prompt (copy-paste)

```text
You are configuring the Arene MCP server for this project.

Goal: connect this coding agent to the Arene MCP server (MS8) and verify it works.

Hard constraints:
- Do NOT guess MCP config formats. Use the official config mechanism for the coding agent you are running in.
- Do NOT invent Arene MCP tool names, parameters, or endpoint paths. Verify them against the running server.
- Do NOT print, log, or commit any secret token. Use environment variables for credentials.
- If something is unknown, report it as "needs verification" and tell me what to check.

Known project context (verify before using):
- Arene repo: this workspace.
- MCP service (planned/scaffolding): ms8-mcp-server, port 8089, API gateway route /mcp/**.
- Auth: Keycloak JWT Bearer token (expected). Token should be available as env var ARENE_MCP_TOKEN (or tell me which env var to use).
- Gateway local example: http://localhost:18080 (see docs/api-gateway.md). Gateway default 8080.
- Planned tools (verify via tools/list): list_challenges, get_submission_context, get_verification, get_reputation, launch_verification (gated).

Steps to perform:

1. Identify which coding agent/runtime you are (name + version if available) and where its MCP configuration is stored (user scope and project scope). Cite the official doc/source you used.
2. Inspect the current environment:
   - Is the API gateway reachable? (check http://localhost:18080/actuator/health or 8080)
   - Is MS8 reachable/registered? (check Eureka or direct port 8089 health if available)
   - Is ARENE_MCP_TOKEN (or the token env var I specify) set? Confirm presence only; never print its value.
3. Determine the correct MCP endpoint URL:
   - Prefer the gateway route /mcp/**.
   - Confirm the exact endpoint path exposed by the running MS8 (do not guess). If you cannot confirm, propose the most likely URL and label it as unverified.
4. Show me the exact config change you plan to make (file path + content) BEFORE writing it. Use env-var substitution for the token; do not inline secrets.
5. After I confirm, register/add the Arene MCP server using the agent's native MCP config mechanism.
6. Validate:
   - Show the MCP server connection/status.
   - List the available Arene tools.
   - Run ONE safe read-only tool call (prefer list_challenges) if it exists.
   - Do NOT call launch_verification or any gated/action tool.
7. Report:
   - What you changed (files/commands).
   - Connection status.
   - Tools discovered.
   - Anything that required manual action or could not be verified.
   - Security note: confirm no token was written to a committed file.
```

## How to use this prompt

1. Open your coding agent in the Arene repo (`/home/ameen/mini-projet-web` or your clone).
2. Make sure `ARENE_MCP_TOKEN` is set in your shell environment (do not paste it).
3. Paste the prompt above.
4. Review the config diff the agent proposes **before** approving it.
5. Confirm the agent did not write your token into a tracked file:

```bash
git diff -- .mcp.json .cursor/mcp.json .pi/mcp.json opencode.json opencode.jsonc .codex/config.toml
```

## When to use prompt-based setup vs manual

| Use prompt-based setup when... | Use manual setup when... |
|---|---|
| You want the agent to detect its own config format | You need to audit every field |
| You are onboarding quickly on a supported agent | The agent's auto-config is wrong/untrusted |
| You want a verification report | You are debugging auth/transport issues |

## Safety checklist

- [ ] Token is in an env var, not in the prompt.
- [ ] Agent shows config diff before writing.
- [ ] No secret committed (`git diff` clean of tokens).
- [ ] Only a read-only tool was called during verification.
- [ ] `launch_verification` was not called.
