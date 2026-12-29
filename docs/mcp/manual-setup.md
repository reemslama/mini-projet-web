# Manual setup

Step-by-step manual integration for Arene MCP (MS8). Use this when you want full control over config files.

> **Status:** MS8 is being scaffolded. Config formats below are verified against official agent docs (links in each agent page). MS8-specific values (endpoint path, tool names/schemas) are **planned / verify against running MS8**.

## A. Common prerequisites (all agents)

1. **Arene running locally**
   - Keycloak (JWT issuer). See [`../dossier/partie2-keycloak-securite.md`](../dossier/partie2-keycloak-securite.md).
   - Eureka + API gateway. See [`../api-gateway.md`](../api-gateway.md).
   - Target microservices (MS1/MS3/MS5/MS6 etc.) depending on the tool you call.
   - MS8 `ms8-mcp-server` (planned) on port `8089`, reachable via gateway route `/ms8/**` (StripPrefix=1).

2. **A Keycloak JWT**
   - Obtain a token for a test user with the required role(s).
   - Export it as an env var:
     ```bash
     export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
     ```
   - Never commit the token. Never paste it into an AI chat.

3. **The MCP server URL**
   - Preferred (via gateway): `http://localhost:18080/ms8/mcp` (local verification port) or `http://localhost:8080/mcp` (gateway default). Confirm the exact path with running MS8.
   - Direct (bypass gateway, for debugging only): `http://localhost:8089/<confirm-path>`.

4. **Know your agent's config mechanism**
   - Config formats differ (JSON, TOML, CLI). Use the matching page:
     - [Claude Code](./agents/claude-code.md)
     - [Codex CLI](./agents/codex.md)
     - [OpenCode](./agents/opencode.md)
     - [Pi](./agents/pi.md)
     - [Other agents](./agents/other-agents.md)

## B. Manual configuration flow

### Step 1 — Confirm MS8 is reachable

```bash
# Gateway health (should be UP)
curl -s http://localhost:18080/actuator/health

# Confirm gateway knows the MS8 route / service (once MS8 is registered)
# Eureka UI: http://localhost:8761
```

If MS8 exposes an actuator/health endpoint directly:

```bash
curl -s http://localhost:8089/actuator/health   # planned; confirm
```

> The MCP endpoint itself may not respond to a plain GET the way a REST endpoint does. A "method not allowed" / 4xx / protocol-specific response can still mean the server is reachable. Confirm using your agent's MCP list/connect command.

### Step 2 — Add the MCP server to your agent

Follow the agent-specific page. The key inputs are:

| Input | Value |
|---|---|
| Server name | `arene` (arbitrary, but keep it consistent) |
| Transport | HTTP / remote / streamable HTTP (agent terminology varies) |
| URL | `http://localhost:18080/ms8/mcp` (confirm exact path) |
| Auth header | `Authorization: Bearer <token>` (via env var — do not hardcode) |

### Step 3 — Restart / reload the agent

Some agents load MCP config at startup; others support reload. The agent-specific page notes this.

### Step 4 — Verify connection

Use the agent's MCP status command/UI:

- Claude Code: `claude mcp list` and/or `/mcp` inside a session
- Codex: check configured MCP servers / startup status per Codex docs
- OpenCode: `opencode mcp list` (or project equivalent)
- Pi: `pi mcp list` and `/mcp` inside a session
- Cursor: Settings -> MCP
- Windsurf: Settings -> Tools / MCP

Then ask the agent:

```text
List tools from the "arene" MCP server. Do not call any tool that modifies state.
```

### Step 5 — Smoke test a read-only tool

Once tools are visible, call a read-only planned tool:

```text
Call the arene tool that lists challenges (planned name: list_challenges). Return the raw result summary.
```

If it fails with 401/403, your token is missing/expired/missing role. If it fails with connection error, see [troubleshooting.md](./troubleshooting.md).

## C. Environment variables (recommended)

| Variable | Purpose | Example |
|---|---|---|
| `ARENE_MCP_TOKEN` | Keycloak JWT for MS8 | (do not document a real value) |
| `ARENE_GATEWAY_URL` | Gateway base URL | `http://localhost:18080` |
| `ARENE_MCP_URL` | Full MCP endpoint URL | `http://localhost:18080/ms8/mcp` |

Use your shell/profile or a local `.env` that is **gitignored**. Do not commit secrets.

## D. What "success" looks like

- The agent shows `arene` as connected/ready.
- The agent can list Arene tools (names match the planned list, once implemented).
- A read-only tool call returns structured data (or a meaningful domain error from Arene, not a transport/auth error).
- Gated tools (e.g. `launch_verification`) are visible but require proper authorization — confirm behavior, do not bypass.

## E. When MS8 implementation differs

Because MS8 is being scaffolded, expect possible differences:

- Endpoint path may differ (confirm actual path).
- Tool names/schemas may differ (confirm via `tools/list`).
- Auth mechanism may be header-based bearer, OAuth, or gateway-injected (confirm; do not assume).
- Transport may be streamable HTTP; older SSE transport is less likely but confirm with server.

When you find a difference, update this `docs/mcp/` folder with the verified value and keep the "planned" label off verified items.
