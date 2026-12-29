# Arene MCP — Integration Guide

> Status: **MS8 (`ms8-mcp-server`) is being scaffolded.** This guide documents the intended integration shape from the task spec. Anything not confirmed against a running MS8 is marked **planned / verify against running MS8**.

This folder explains how to connect an MCP-compatible coding agent to the Arene MCP server (MS8) so the agent can call Arene tools during development.

## What is MCP (briefly)?

[Model Context Protocol (MCP)](https://modelcontextprotocol.io/) is an open protocol that lets an AI client (your coding agent) connect to an external server that exposes tools and resources. Instead of copy-pasting API responses into chat, the agent calls MCP tools directly and gets structured results.

In Arene's case, MS8 exposes Arene domain actions (challenges, submissions, verification, reputation) as MCP tools behind the existing API gateway and Keycloak security.

## MS8 status (from task spec — verify against running service)

| Item | Value | Status |
|---|---|---|
| Service name | `ms8-mcp-server` | Planned / in scaffolding |
| Port (direct) | `8089` | Planned |
| Gateway route | `/ms8/**` (gateway, StripPrefix=1) -> MS8 `/mcp` | Added in code (verify at runtime) |
| Auth | Keycloak JWT (Bearer token) | Planned |
| Transport | MCP over HTTP (exact transport/endpoint path: confirm with MS8) | Planned / verify |
| Eureka registration | Expected (consistent with other MS) | Planned / verify |

> **Do not guess the exact MCP endpoint path or transport details.** After MS8 is running, confirm its MCP endpoint (e.g. the URL the server advertises) from the MS8 logs, README, or OpenAPI/actuator info, then use that URL in the client config below.

## Planned tools (verify names/schemas against running MS8)

These tool names were provided in the task spec. Treat them as **planned** until you confirm them with `tools/list` against a running server.

| Tool | Purpose (intended) | Gated? | Status |
|---|---|---|---|
| `list_challenges` | List available Arene challenges | No | Planned |
| `get_submission_context` | Fetch context for a submission (challenge/spec/tests) | No | Planned |
| `get_verification` | Fetch verification result for a submission | No | Planned |
| `get_reputation` | Fetch reputation/profile information | No | Planned |
| `launch_verification` | Trigger a verification run | **Yes (gated)** | Planned |

> `launch_verification` is marked **gated** in the task spec. Confirm the exact gating/authorization rule in MS8 before relying on it.

## Prerequisites

- Arene stack running locally (at minimum: Keycloak, Eureka, API gateway, and the services MS8 depends on; see [`../Document-technique.md`](../Document-technique.md) and [`../api-gateway.md`](../api-gateway.md)).
- MS8 (`ms8-mcp-server`) built and running (port `8089`, registered in Eureka) — **once available**.
- API gateway running. Local docs use `http://localhost:18080` as the example gateway port (see `../api-gateway.md`); the gateway default is `8080`.
- A valid Keycloak JWT (Bearer token) for a user with the roles required by MS8.
- An MCP-compatible coding agent (Claude Code, Codex CLI, OpenCode, Pi, Cursor, Windsurf, etc.).

## Security (read this first)

- **Never paste tokens into chat, commits, issues, or docs.** Use environment variables or your agent's secret/header mechanism.
- Prefer a short-lived dev token and rotate/revoke it when done.
- Do not commit `.mcp.json` / `mcp_config.json` / `opencode.json` files that contain real tokens. Commit only placeholders like `${ARENE_MCP_TOKEN}`.
- MS8 is expected to require a Keycloak JWT; treat the MCP endpoint as authenticated even on localhost.
- `launch_verification` is gated (planned) — do not assume write/action tools are safe to call blindly.

## Quick links

- [Quick start](./quick-start.md) — fastest path to a working connection.
- [Manual setup](./manual-setup.md) — step-by-step, agent by agent.
- [Prompt-based setup](./prompt-setup.md) — a reusable prompt to give your coding agent.
- Agent-specific notes:
  - [Claude Code](./agents/claude-code.md)
  - [OpenAI Codex CLI](./agents/codex.md)
  - [OpenCode](./agents/opencode.md)
  - [Pi Coding Agent](./agents/pi.md)
  - [Other agents (Cursor, Windsurf, ...)](./agents/other-agents.md)
- [Troubleshooting](./troubleshooting.md)

## How to use this guide

1. Start with [Quick start](./quick-start.md) if you already know your agent.
2. Use the agent-specific page for exact config file location/format.
3. Use [Prompt-based setup](./prompt-setup.md) when you want the agent to configure itself.
4. When something fails, go to [Troubleshooting](./troubleshooting.md) and capture the evidence listed there.

## Official MCP / agent docs (verified)

These are the official references used for config formats in this guide (checked 2026-06):

- MCP protocol: <https://modelcontextprotocol.io/>
- Claude Code MCP: <https://code.claude.com/docs/en/mcp>
- OpenAI Codex MCP/config: <https://developers.openai.com/codex/mcp/> and <https://developers.openai.com/codex/config-reference>
- OpenCode MCP: <https://opencode.ai/docs/mcp-servers/>
- Pi MCP: <https://docs.earendil.com/pi/latest/mcp> (and schema: <https://pi.dev/schemas/mcp.schema.json>)
- Cursor MCP: <https://cursor.com/docs/mcp>
- Windsurf/Devin Desktop MCP (Cascade): <https://docs.devin.ai/windsurf/plugins/cascade/mcp>

> Agent CLIs/config formats change. If a command or field here differs from your installed version, trust the official doc for your version and update this guide.
