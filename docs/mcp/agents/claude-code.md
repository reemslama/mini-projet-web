# Claude Code — Arene MCP setup

> Verified config format: Claude Code MCP docs. MS8 endpoint/tool details: **planned / verify against running MS8**.

## Official reference (verified)

- <https://code.claude.com/docs/en/mcp>
- <https://code.claude.com/docs/en/mcp-quickstart>

## Where MCP config is defined

| Scope | File | Shared? | Use when |
|---|---|---|---|
| `local` (default) | `~/.claude.json` (entry for current project) | No (private to you, this project) | Personal local testing |
| `project` | `.mcp.json` in project root | Yes (commit to repo) | Team-shared server config (no secrets) |
| `user` | `~/.claude.json` (top-level `mcpServers`) | No (all your projects) | Personal, cross-project |

Notes (per docs): `claude mcp add` writes these files; you can also edit `.mcp.json` directly. On Windows `~/.claude.json` is `%USERPROFILE%\.claude.json`. Claude Code reads `.mcp.json` at project root (not `.claude/.mcp.json`).

## Register the Arene MCP server

### Option A — CLI (recommended)

Project-scoped (shareable, **no secrets**):

```bash
claude mcp add --scope project --transport http arene http://localhost:18080/ms8/mcp
```

Local (private to you, this project):

```bash
claude mcp add --transport http arene http://localhost:18080/ms8/mcp
```

User (private, all projects):

```bash
claude mcp add --scope user --transport http arene http://localhost:18080/ms8/mcp
```

> The exact flag name for custom HTTP headers can vary by Claude Code version. Use `claude mcp add --help` and the official docs for your installed version to pass an `Authorization` header. Do not put a real token in a committed command/script.

### Option B — Edit `.mcp.json` directly (project scope)

Create `.mcp.json` in the project root:

```json
{
  "mcpServers": {
    "arene": {
      "type": "http",
      "url": "http://localhost:18080/ms8/mcp"
    }
  }
}
```

**Auth header:** MS8 expects a Keycloak JWT (planned). Claude Code's project `.mcp.json` format supports `type`/`url` for HTTP servers (verified in docs). If your Claude Code version supports headers in the config, use an env-var placeholder and keep the file uncommitted or secret-free. Otherwise configure the header via the supported CLI mechanism for your version. **Verify against your installed `claude` CLI help** — do not guess unsupported fields.

After saving, start a new Claude Code session in the project and approve the server if prompted.

## Environment variables / auth

- Store the token in an env var:
  ```bash
  export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
  ```
- Never commit the token. If you use a local-scope server in `~/.claude.json`, be aware that file may contain local config; still avoid embedding secrets.
- If your org uses managed MCP config, follow the managed policy (see Claude Code "Managed MCP" docs).

## Verify

```bash
claude mcp list
claude mcp get arene
```

Inside a Claude Code session:

```text
/mcp
```

Then ask:

```text
List tools from the arene MCP server. Call only a read-only tool (e.g. list_challenges) if available.
```

## Agent-specific notes / limitations

- Claude Code has `local`, `project`, and `user` scopes with different files; do not confuse `.mcp.json` (project) with `~/.claude.json` (local/user). (Verified.)
- Project-scoped servers from `.mcp.json` require approval on first use. (Verified.)
- If a server was previously configured at a different scope, remove/re-add it to change scope. (Verified.)
- HTTP transport is supported via `--transport http` and `type: "http"`. (Verified.)
- Exact custom-header support/flags may differ by Claude Code version; check `claude mcp add --help` and the official docs for your version. (Verify.)
- MS8 tool names/schemas are planned; trust `tools/list` from the running server.
