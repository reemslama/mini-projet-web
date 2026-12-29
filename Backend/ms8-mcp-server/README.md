# MS8 — MCP Server (Arene)

Minimal MCP server skeleton for Arene (supports `docs/mcp/TASK.md`). **Name is MS8** (MS7 is reserved by `docs/MS7-spec.md`).

## Status

- **Transport (current):** minimal MCP-compatible JSON-RPC over HTTP `POST /mcp` + minimal SSE discovery at `GET /mcp/sse`.
- **TODO (preferred):** replace the skeleton controller with the official Spring AI MCP Server (WebMVC/SSE transport) once the Spring Boot / Spring AI version matrix is verified for this repo.
  - Candidate dependency (verify): `org.springframework.ai:spring-ai-starter-mcp-server-webmvc` (Spring AI BOM).
  - Reason for skeleton: avoid inventing unavailable Spring AI artifacts / incompatible versions in this environment.

## Tools

### v1 (read)
- `list_challenges` -> `GET /api/challenges` (MS1)
- `get_submission_context` -> `GET /api/submissions/{id}/context` (MS3)
- `get_verification` -> `GET /api/verifications/{id}` (MS5)
- `get_reputation` -> `GET /api/developers/{id}/reputation` (MS6)

### v1.1 (mutating, gated)
- `launch_verification(submissionId UUID)` -> `POST /api/verifications` (MS5)
  - **Disabled by default:** `ms8.tools.launch-verification.enabled=false`
  - **Idempotent/mutating:** MS5 returns existing verification (202/409 semantics handled by MS5)
  - **Strict input:** accepts only `submissionId` (UUID). No `repoUrl`/`command`/`actor` tool args.

## Security

- Keycloak JWT resource server (issuer + JWK set URI).
- Propagates the **user JWT** to downstream services via Feign (no service-account token for user actions).
- Strict UUID validation on tool arguments.

## Run (local)

```bash
cd Backend/ms8-mcp-server
mvn spring-boot:run
```

Default port: `8089`.

## Docker / Gateway

- Container port: `8089`
- Gateway route: `/ms8/**` -> `lb://ms8-mcp-server` (StripPrefix=1)
- MCP endpoint via gateway: `POST /ms8/mcp`
