# MS8 — MCP Server (Arene)

MCP server for Arene (Spring Boot). Exposes Arene tools over MCP JSON-RPC HTTP and a REST "Actions" facade (for GPT Actions / plugin-style clients).

## Endpoints

- `POST /mcp` — MCP JSON-RPC (`initialize`, `ping`, `tools/list`, `tools/call`; common `resources/list`/`prompts/list` probes return empty lists)
- `GET /mcp/sse` — minimal SSE discovery (emits `endpoint` event -> `/mcp`)
- `GET /actions/*` — REST tool facade (OpenAPI-documented) for GPT Actions
- `GET /.well-known/ai-plugin.json` — legacy ChatGPT plugin manifest (educational; plugins deprecated in favor of Actions/MCP connectors)
- `GET /.well-known/mcp.json` — small MCP metadata
- `GET /v3/api-docs`, `/swagger-ui.html` — OpenAPI

## Tools

Read-only: `list_challenges`, `get_submission_context`, `get_verification`, `get_reputation`.
Mutating (gated, default off): `launch_verification(submissionId)` (`ms8.tools.launch-verification.enabled=false`).

## Security

- `ms8.security.enabled=false` by default (local/educational). Set `true` for JWT-protected MCP/actions.
- When enabled: Keycloak JWT (issuer + JWK set), user JWT propagated downstream via Feign.
- Tool inputs validated (UUIDs, strict arg allowlist for mutating tool).

## Config

```properties
server.port=8089
ms8.security.enabled=false
ms8.public-base-url=${MS8_PUBLIC_BASE_URL:http://localhost:8089}
ms8.tools.launch-verification.enabled=false
```

## Run

```bash
cd Backend/ms8-mcp-server
mvn spring-boot:run
```

## Docker / Gateway

- Container port: `8089` (compose maps `127.0.0.1:18089:8089`)
- Gateway route: `/ms8/**` -> `lb://ms8-mcp-server` (StripPrefix=1)
- MCP via gateway: `POST /ms8/mcp`
- Actions via gateway: `GET /ms8/actions/challenges`
- Public base URL for manifests (ngrok gateway): `MS8_PUBLIC_BASE_URL=https://<ngrok-domain>/ms8`

## ChatGPT packaging (educational)

- **GPT Action (recommended):** import OpenAPI from `https://<public>/ms8/v3/api-docs` (or direct `/v3/api-docs`) and use the `/actions/*` endpoints.
- **MCP connector (if available in your plan):** use `https://<public>/ms8/mcp`.
- **Legacy plugin manifest:** `https://<public>/ms8/.well-known/ai-plugin.json` (deprecated by ChatGPT; kept for learning).

## Status note

This is a clean educational MCP skeleton with production-minded guardrails (auth toggle, strict args, gated writes), not a full MCP Streamable HTTP reference implementation. For full spec transport, migrate to the official Spring AI MCP Server starter when version-aligned.
