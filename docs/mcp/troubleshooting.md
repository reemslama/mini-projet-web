# Troubleshooting — Arene MCP

Use this when an agent cannot connect to Arene MCP, cannot see tools, or tool calls fail.

> Rule: diagnose in order — **reachability → auth → MCP handshake/tools → tool execution**. Do not guess; capture evidence.

## Quick checklist

- [ ] API gateway is up (`http://localhost:18080/actuator/health` or your gateway port).
- [ ] MS8 (`ms8-mcp-server`) is running (planned) and registered in Eureka (if used).
- [ ] You are using the correct MCP URL (gateway `/mcp/**`, exact path confirmed with MS8).
- [ ] `ARENE_MCP_TOKEN` is set in the environment that launches the agent (presence only — do not print it).
- [ ] Token is a valid, non-expired Keycloak JWT with required roles.
- [ ] Your agent's MCP config file uses the correct format for that agent (JSON/TOML/fields differ).
- [ ] You restarted/reloaded the agent after config changes.

## 1) "Server not found" / "No MCP servers configured"

**Cause:** config file in wrong location, wrong key/shape, or wrong scope.

**Check:**
- Claude Code: did you edit `.mcp.json` at project root (project scope) or `~/.claude.json` (local/user)? Run `claude mcp list` and `claude mcp get arene`.
- Codex: is `[mcp_servers.arene]` in `~/.codex/config.toml` (or trusted-project `.codex/config.toml`)?
- OpenCode: is the server under `mcp.servers.arene` (V2) in `opencode.jsonc`?
- Pi: is it in `~/.pi/agent/mcp.json` or `.pi/mcp.json`? Did you run `/reload`?
- Cursor: is it in `.cursor/mcp.json` or `~/.cursor/mcp.json` under `mcpServers`?
- Windsurf: did you edit the file opened by "Open MCP config file" for your build?

**Fix:** move the config to the correct file/location for the agent and scope.

## 2) Connection refused / cannot reach URL

**Cause:** gateway/MS8 not running, wrong port, wrong path.

**Check:**

```bash
# Gateway up?
curl -i http://localhost:18080/actuator/health

# Eureka has MS8? (once implemented)
curl -s http://localhost:8761/eureka/apps | grep -i ms8 || true

# Direct MS8 port (planned)
curl -i http://localhost:8089/actuator/health || true
```

**Fix:**
- Start missing services.
- Confirm gateway port (`8080` default, `8088` used in local verification per `docs/api-gateway.md`).
- Confirm MS8 is registered and gateway route `/ms8/**` (StripPrefix=1) is active (task spec; verify gateway config/logs).

## 3) 401 / 403 / unauthorized

**Cause:** missing/expired/invalid token, wrong header format, missing Keycloak role.

**Check:**
- Is the token env var set in the same shell/session that launched the agent?
  ```bash
  test -n "$ARENE_MCP_TOKEN" && echo "ARENE_MCP_TOKEN is set" || echo "ARENE_MCP_TOKEN is NOT set"
  ```
- Is the token expired? Obtain a fresh Keycloak token.
- Does the user have the role required by MS8? (verify with MS8 security config / Keycloak realm.)
- Is the header name/value correct? Expected: `Authorization: Bearer <JWT>`.

**Fix:** refresh token, export it before launching the agent, confirm role mapping. Do not paste tokens into logs or chats.

## 4) 404 / wrong endpoint path

**Cause:** MCP endpoint path differs from the URL you configured.

**Check:**
- The task spec gives gateway route `/ms8/**` (StripPrefix=1) but the exact MCP server path behind it depends on MS8 implementation.
- Inspect MS8 logs/startup output for the MCP endpoint it exposes.
- Check gateway routing config/logs for how `/mcp/**` is forwarded (StripPrefix behavior matters).

**Fix:** update the URL to the confirmed endpoint. Keep the old value noted as unverified in your local notes, not as fact.

## 5) Server connects but no tools appear

**Cause:** wrong endpoint (not MCP), auth passed but server returned empty, protocol mismatch, or agent tool exposure mode.

**Check:**
- Ask the agent to show raw MCP connection/errors.
- For Pi: check `exposure`/`toolExposure`; tools may be discoverable via `tool_search`/codemode rather than direct. (Verified Pi behavior.)
- For OpenCode: `codemode` is enabled by default for servers; tools may be exposed through Code Mode. (Verified.)
- Confirm against a known-good MCP client or the agent's MCP inspector/list command.
- Confirm MS8 actually registers tools (planned list: `list_challenges`, `get_submission_context`, `get_verification`, `get_reputation`, `launch_verification`).

## 6) Tool call fails (after connection works)

**Cause:** missing downstream service, bad arguments, auth/role missing for that tool, gated tool.

**Check:**
- Read the tool error; identify whether it's a domain error (Arene) or transport error.
- Confirm required services are up (MS1/MS3/MS5/MS6 depending on tool).
- For `launch_verification`: it is **gated** (planned). Expect authorization/role checks.
- Validate tool input schema from `tools/list` — do not guess argument names.

## 7) Token accidentally exposed

**Act immediately:**

```bash
# See if a token-like value was written to tracked files
git diff --name-only
git grep -n "Bearer " -- .mcp.json .cursor/mcp.json .pi/mcp.json opencode.json opencode.jsonc .codex/config.toml docs/mcp || true
```

- Revoke/rotate the token in Keycloak.
- Remove the secret from files and history as needed.
- Replace with env-var placeholder (`${ARENE_MCP_TOKEN}` / `{env:ARENE_MCP_TOKEN}` as appropriate for the agent).

## Evidence to capture when asking for help

Include (without secrets):

- Agent name + version.
- OS/shell.
- Config file path used (and redacted snippet).
- MCP URL (redact token).
- Whether gateway health is UP.
- Whether MS8 is registered/running.
- The agent's exact MCP error message.
- Relevant MS8/gateway logs around the attempt.
- Output of the agent's MCP list/status command.

## Known unknowns (verify against running MS8)

- Exact MCP endpoint path behind `/mcp/**`.
- Exact MCP transport details exposed by MS8.
- Final tool names, input schemas, and output shapes.
- Exact authorization/role requirements per tool.
- Whether gateway strips prefix for `/mcp/**` and how MS8 expects the forwarded path.
