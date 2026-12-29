# OpenCode — Arene MCP setup

> Verified config format: OpenCode MCP docs (V2 config). MS8 endpoint/tool details: **planned / verify against running MS8**.

## Official reference (verified)

- <https://opencode.ai/docs/mcp-servers/>
- <https://opencode.ai/docs/config/>
- <https://opencode.ai/docs/migrate-v1/> (V1->V2 differences)

## Where MCP config is defined

| Scope | File | Notes |
|---|---|---|
| Project | `opencode.jsonc` (or `opencode.json`) in project root, or `.opencode/opencode.json(c)` | Project config; closest/most specific wins per OpenCode config rules |
| Global | `~/.config/opencode/opencode.json(c)` | Applies to all projects |

OpenCode V2 places MCP servers under `mcp.servers` (not directly under `mcp`). (Verified.)

## Register the Arene MCP server

### Option A — CLI

```bash
opencode mcp add arene --url http://localhost:18080/ms8/mcp
```

For project-local config, add `--local` equivalent if supported by your version (see docs: `pi` uses `-l`; OpenCode's add command writes project config by default per docs, `--global` for global). Check:

```bash
opencode mcp add --help
```

To pass a header (per docs, use repeated `--header` flags; quote env refs so the shell doesn't expand them):

```bash
opencode mcp add arene --url http://localhost:18080/ms8/mcp --header 'Authorization=Bearer {env:ARENE_MCP_TOKEN}'
```

### Option B — Edit `opencode.jsonc` manually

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

This uses OpenCode's verified remote-server shape and `{env:NAME}` substitution. `oauth: false` is appropriate when using a static bearer/API-key style header (verified in docs).

## Environment variables / auth

```bash
export ARENE_MCP_TOKEN="<YOUR_KEYCLOAK_JWT>"
```

OpenCode expands `{env:ARENE_MCP_TOKEN}` from the environment. Do not put the literal token in `opencode.jsonc`.

## Verify

```bash
opencode mcp list
```

In an OpenCode session, use its MCP/status UI or ask:

```text
List tools from the arene MCP server. Call only a safe read-only tool.
```

If the server needs auth interaction in OAuth mode, `/mcps` is the interactive flow (verified) — but for Keycloak bearer header we use `oauth: false` + `headers`.

## Agent-specific notes / limitations

- **V2 config shape matters:** `mcp.servers.<name>` (verified). V1 used a different shape.
- Use `disabled: true` to keep a server configured but disconnected; there is no `enabled` field in V2. (Verified.)
- `{env:NAME}` is the supported env substitution syntax in JSON config. (Verified.)
- Remote servers use streamable HTTP transport. (Verified.)
- `oauth: false` disables OAuth; use it when authenticating with a bearer header. (Verified.)
- OpenCode also supports per-server `timeout`, `protocol`, `pool`, `codemode`; defaults are fine unless debugging.
- MS8 tool names/schemas are planned; trust `tools/list`.
