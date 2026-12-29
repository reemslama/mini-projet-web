# Quick start

Connect an MCP-compatible agent to the Arene MCP server (MS8) in the shortest safe path.

> **Status:** MS8 is being scaffolded. Steps below use the task-spec values (port 8089, gateway route `/ms8/**` (StripPrefix=1), Keycloak JWT). Confirm the exact MCP endpoint URL against the running MS8 before debugging client config.

## 1) Prerequisites

- Arene infra running (Keycloak, Eureka, API gateway). See [`../api-gateway.md`](../api-gateway.md).
- MS8 running and reachable through the gateway (planned). Direct: `http://localhost:8089` (planned). Via gateway: `http://localhost:18080/ms8/mcp/...` (gateway port per local docs; confirm exact path).
- A Keycloak Bearer token (JWT) with appropriate roles. **Keep it in an env var, not in files you commit.**

## 2) Export your token (do not paste it into chat)

```bash
# Example: put your token in an env var for the current shell session.
# Replace the command below with your local way to obtain a Keycloak token.
export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
```

For how to obtain a Keycloak token in this project, see [`../dossier/partie2-keycloak-securite.md`](../dossier/partie2-keycloak-securite.md) and the evidence in [`../evidence/keycloak-token.txt`](../evidence/keycloak-token.txt) (do not copy real tokens from shared logs into prompts).

## 3) Pick the MCP URL

Use the gateway URL (preferred, matches Arene's single entry point):

```text
http://localhost:18080/ms8/mcp
```

Notes:
- `8088` is the gateway port used in local verification in this repo; gateway default is `8080` (see [`../api-gateway.md`](../api-gateway.md)).
- The gateway route is `/mcp/**` (task spec). The **exact MCP endpoint path** exposed by MS8 behind that route is **not confirmed here** — confirm with the running MS8 (logs/README). If MS8 exposes MCP at its root, the gateway URL may be `http://localhost:18080/ms8/mcp`; if it exposes a subpath, include it.
- Prefer gateway over direct `http://localhost:8089` so routing/auth behavior matches the real deployment.

## 4) Add the server to your agent

Use the config format for *your* agent (formats differ). Examples below show the shape; see the agent page for the authoritative/verified form.

### Claude Code (verified format)

```bash
# Project-scoped (creates/updates .mcp.json) — verify the exact header flag for your Claude Code version
claude mcp add --scope project --transport http arene http://localhost:18080/ms8/mcp
```

If your MS8 requires an `Authorization` header, consult the Claude Code MCP docs for the current way to pass HTTP headers for your version; do not hardcode the token in a committed file. See [agents/claude-code.md](./agents/claude-code.md).

### OpenAI Codex CLI (verified format)

```bash
codex mcp add arene --url http://localhost:18080/ms8/mcp
```

Then configure the required bearer/header per Codex config reference (env-based). See [agents/codex.md](./agents/codex.md).

### OpenCode (verified format)

Add to `opencode.jsonc` (project) or `~/.config/opencode/opencode.jsonc` (global):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "arene": {
        "type": "remote",
        "url": "http://localhost:18080/ms8/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:ARENE_MCP_TOKEN}"
        }
      }
    }
  }
}
```

See [agents/opencode.md](./agents/opencode.md).

### Pi Coding Agent (verified format)

```bash
pi mcp add -l arene --url http://localhost:18080/ms8/mcp --header "Authorization=Bearer ${ARENE_MCP_TOKEN}"
```

Or edit `.pi/mcp.json`. See [agents/pi.md](./agents/pi.md).

### Cursor / Windsurf

See [agents/other-agents.md](./agents/other-agents.md) (verified config locations/formats; auth header support varies by version).

## 5) Verify

In your agent, confirm the server is connected and tools are listed.

Expected planned tools (confirm with real `tools/list`):

- `list_challenges`
- `get_submission_context`
- `get_verification`
- `get_reputation`
- `launch_verification` (gated)

Example prompt to give the agent:

```text
List the MCP tools available from the "arene" server. Then call the read-only tool that lists challenges (if present) and show the result. Do not call gated/action tools.
```

## 6) If it fails

Go to [troubleshooting.md](./troubleshooting.md). Capture: the MCP URL, whether the gateway is up, whether the token is set (not its value), the agent's MCP error, and MS8/gateway logs.
