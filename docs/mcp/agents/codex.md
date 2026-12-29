# OpenAI Codex CLI — Arene MCP setup

> Verified config format: OpenAI Codex MCP/config reference. MS8 endpoint/tool details: **planned / verify against running MS8**.

## Official reference (verified)

- <https://developers.openai.com/codex/mcp>
- <https://developers.openai.com/codex/config-reference>
- Config file: `~/.codex/config.toml` (user-level), project-scoped `.codex/config.toml` (trusted projects) per Codex config reference.

## Where MCP config is defined

| Scope | File | Notes |
|---|---|---|
| User | `~/.codex/config.toml` | Default user-level config |
| Project | `.codex/config.toml` | Project-scoped; Codex loads project-scoped config only when you trust the project (per docs) |

MCP servers are configured under the `[mcp_servers]` table (TOML).

## Register the Arene MCP server

### Option A — CLI

Codex supports `codex mcp` for adding/managing servers (per docs). Example (verify exact subcommand flags with your installed version):

```bash
codex mcp add arene --url http://localhost:18080/ms8/mcp
```

If your version requires a different syntax, use `codex mcp --help`.

### Option B — Edit `~/.codex/config.toml` (or project `.codex/config.toml`)

For a **streamable HTTP** MCP server with a bearer token from an env var (verified fields: `url`, `bearer_token_env_var`):

```toml
[mcp_servers.arene]
url = "http://localhost:18080/ms8/mcp"
bearer_token_env_var = "ARENE_MCP_TOKEN"
```

Alternative (static/env-sourced headers) using verified fields `http_headers` / `env_http_headers`:

```toml
[mcp_servers.arene]
url = "http://localhost:18080/ms8/mcp"

[mcp_servers.arene.env_http_headers]
Authorization = "ARENE_MCP_AUTH_HEADER"
```

If using `env_http_headers`, set the env var to the full header value (e.g. `Bearer <token>`). Prefer the approach that keeps the token out of config files and shell history.

## Environment variables / auth

```bash
export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
```

For `env_http_headers` variant:

```bash
export ARENE_MCP_AUTH_HEADER="Bearer <YOUR_KEYCLOAK_JWT>"
```

Do not commit `.codex/config.toml` with real secrets. Prefer user-level config for personal tokens.

## Verify

- Use Codex's MCP listing/status command for your version (`codex mcp --help`).
- Start Codex and ask:

```text
List MCP tools available from the arene server. Call only a safe read-only tool.
```

## Agent-specific notes / limitations

- Codex config is TOML, not JSON. (Verified.)
- Project-scoped `.codex/config.toml` is loaded only for trusted projects. (Verified.)
- Codex supports `bearer_token_env_var` for HTTP MCP servers — this is the cleanest way to pass a Keycloak JWT without inlining it. (Verified in config reference.)
- `http_headers` are static; `env_http_headers` populate header values from env vars. (Verified.)
- Codex MCP supports streamable HTTP servers via `url`. (Verified.)
- If MS8 requires a non-standard auth scheme or custom header name, confirm with MS8 implementation before configuring.
- MS8 tool names/schemas are planned; trust `tools/list`.
