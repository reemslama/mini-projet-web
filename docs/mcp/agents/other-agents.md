# Other agents (Cursor, Windsurf, and MCP-compatible clients)

> This page covers popular MCP-capable agents beyond Claude Code / Codex / OpenCode / Pi. Only include config formats that are verifiable from official docs. MS8 endpoint/tool details remain **planned / verify against running MS8**.

## Cursor (verified)

**Official docs:** <https://cursor.com/docs/mcp>

### Where config is defined

| Scope | File |
|---|---|
| Project | `.cursor/mcp.json` |
| Global | `~/.cursor/mcp.json` (Windows: `%USERPROFILE%\\.cursor\\mcp.json`) |

Project and global configs are merged; project takes precedence on name conflicts (per docs).

### Config format (verified)

Remote HTTP server:

```json
{
  "mcpServers": {
    "arene": {
      "url": "http://localhost:18080/ms8/mcp",
      "headers": {
        "Authorization": "Bearer ${env:ARENE_MCP_TOKEN}"
      }
    }
  }
}
```

Local stdio server shape (for reference only; MS8 is an HTTP server):

```json
{
  "mcpServers": {
    "example": {
      "command": "npx",
      "args": ["-y", "mcp-server"],
      "env": { "API_KEY": "value" }
    }
  }
}
```

### Notes

- Cursor supports `${env:NAME}` interpolation in config values including headers (verified).
- After editing, use Cursor Settings -> MCP to confirm the server is loaded.
- Do not commit real tokens; keep `ARENE_MCP_TOKEN` in your shell environment.

## Windsurf / Devin Desktop (verified, with naming transition)

**Official docs:** <https://docs.devin.ai/windsurf/plugins/cascade/mcp> (Cascade MCP integration)

> Windsurf was renamed/rebranded in the Devin Desktop transition. Config locations have changed across versions. Use the file opened by your product's "Open MCP config file" action when in doubt.

### Where config is defined (verified per official doc)

Cascade-managed config (current doc):

| OS | Path |
|---|---|
| macOS / Linux | `~/.config/devin/mcp_config.json` (or `$XDG_CONFIG_HOME/devin/mcp_config.json`) |
| Windows | `%AppData%/devin/mcp_config.json` (default) |

Legacy/editor-discovery paths also exist (`~/.codeium/windsurf/mcp_config.json` for stable, `~/.codeium/windsurf-next/mcp_config.json` for Next) — see official docs for your build.

### Config format (verified)

```json
{
  "mcpServers": {
    "arene": {
      "serverUrl": "http://localhost:18080/ms8/mcp",
      "headers": {
        "Authorization": "Bearer ${env:ARENE_MCP_TOKEN}"
      }
    }
  }
}
```

Notes (verified): for remote HTTP MCPs, config uses `serverUrl` (or `url` depending on context). Interpolation of `${env:...}` is supported in Cascade-managed config for `command`, `args`, `env`, `serverUrl`, `url`, `headers`. Press refresh after adding.

### Notes

- Because Windsurf/Devin Desktop paths differ by build, **treat the path as "verify in your installed product"** and prefer the UI's "Open MCP config file".
- Do not commit real tokens.

## Generic MCP-compatible agents (unverified / general guidance)

Many MCP clients follow one of these patterns:

- A JSON file with a top-level `mcpServers` (or equivalent) map.
- Either a `command`/`args` (stdio) or `url`/`serverUrl` (HTTP) per server.
- Optional `headers` / `env` for auth.

**But field names differ.** Do not guess. For any agent not listed above:

1. Find its official MCP config doc.
2. Confirm the config file location and schema.
3. Map only these known Arene values:
   - name: `arene`
   - URL: `http://localhost:18080/ms8/mcp` (confirm exact path)
   - auth: `Authorization: Bearer <ARENE_MCP_TOKEN>` (via env)
4. Verify with `tools/list`.

## Agents with no verified MCP HTTP config in this guide

If an agent claims MCP support but its config format is not verified here, do not follow guessed instructions. Check its official docs and add a verified section to this folder.
