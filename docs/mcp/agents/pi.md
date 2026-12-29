# Pi Coding Agent — Arene MCP setup

> Verified config format: Pi MCP docs. MS8 endpoint/tool details: **planned / verify against running MS8**.

## Official reference (verified)

- <https://docs.earendil.com/pi/latest/mcp>
- Schema: <https://pi.dev/schemas/mcp.schema.json>
- Package/reference pages: <https://pi.dev/packages/pi-mcp-extension>

## Where MCP config is defined

| Scope | File | Notes |
|---|---|---|
| User (default) | `~/.pi/agent/mcp.json` | Personal, all projects |
| Project | `.pi/mcp.json` | Read only after project trust is granted (per docs). Add with `-l` / `--local`. |

A project entry replaces a user-level entry with the same name. (Verified.)

## Register the Arene MCP server

### Option A — CLI

User-level:

```bash
pi mcp add arene --url http://localhost:18080/ms8/mcp --header "Authorization=Bearer ${ARENE_MCP_TOKEN}"
```

Project-level (writes `.pi/mcp.json`):

```bash
pi mcp add -l arene --url http://localhost:18080/ms8/mcp --header "Authorization=Bearer ${ARENE_MCP_TOKEN}"
```

> Check `pi mcp add --help` on your installed version for the exact header flag syntax. The Pi docs show `--header` in examples and also support `--bearer-token-env-var` for bearer-token auth.

Bearer-token env var form (verified in docs example):

```bash
pi mcp add arene --url http://localhost:18080/ms8/mcp --bearer-token-env-var ARENE_MCP_TOKEN
```

### Option B — Edit `.pi/mcp.json` manually

```json
{
  "$schema": "https://pi.dev/schemas/mcp.schema.json",
  "mcpServers": {
    "arene": {
      "url": "http://localhost:18080/ms8/mcp",
      "headers": {
        "Authorization": "Bearer ${ARENE_MCP_TOKEN}"
      },
      "description": "Arene platform tools (MS8) — challenges, submissions, verification, reputation"
    }
  }
}
```

Notes (verified): HTTP servers use `url`/`headers`. `${VAR}` is expanded in headers/env values. Do not commit real tokens.

## Environment variables / auth

```bash
export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
```

Pi expands `${ARENE_MCP_TOKEN}` in the config. You can also use a command substitution value (`"!..."`) per docs, but env var is simplest.

## Verify

```bash
pi mcp list
```

Inside an interactive Pi session:

```text
/mcp
```

Then:

```text
List tools from arene. Call only a safe read-only tool.
```

After changing config outside a session, run `/reload` (verified).

## Agent-specific notes / limitations

- Pi uses `mcpServers` map (same general shape as many MCP clients). (Verified.)
- Project config `.pi/mcp.json` requires project trust. (Verified.)
- `pi mcp add` / `pi mcp list` / `/mcp` are the main management surfaces. (Verified.)
- `exposure`/`toolExposure` control how tools are surfaced to the model (`codemode` default, `direct`, `deferred`, `hidden`). If tools don't appear as direct tools, this may be why — check `/mcp` or set `toolExposure` as needed. (Verified.)
- Pi supports OAuth for HTTP servers; for a plain Keycloak bearer token, header-based auth with `oauth` not involved is simpler (confirm with your Pi version/MS8 behavior).
- MS8 tool names/schemas are planned; trust `tools/list`.
