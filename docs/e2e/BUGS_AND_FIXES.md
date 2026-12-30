# E2E Findings — Bugs / Fixes

## Defects fixed during E2E work
1. **MS2 registration broken in docker (real defect, fixed).** `arene-ms2-participants-1` was running without `KEYCLOAK_ADMIN_SERVER_URL`; it defaulted to `http://localhost:8180` inside the container, so `/api/auth/register` returned 502 (`Connection refused` to Keycloak master token endpoint). Fix: recreated container with compose env (`docker compose up -d ms2-participants-1`), which sets `KEYCLOAK_ADMIN_SERVER_URL=http://keycloak:8080`. Registration now returns 201.

## Defects discovered (not code-fixed)
1. **MS1 create challenge allows anonymous access (security/contract defect).** `POST /ms1/api/challenges` returns 201 without Bearer token; OpenAPI contract declares `bearerAuth`. MS1 has no `SecurityConfig`. (Also review other MS1 mutating endpoints.)
2. **MS2 register accepts duplicate email (data-integrity defect).** Re-registering same email returns 201 instead of 400/409. No uniqueness enforcement observed.
3. **MS4 winners designation returns 403 for test admin token in evaluated flow (authz/role rule).** `POST /ms4/evaluations/winners/{challengeId}` returned 403; needs role/ownership clarification.
4. **Frontend localhost/IPv6 fragility (config defect).** Frontend defaults Keycloak URL to `http://localhost:8180`; on systems where localhost resolves to ::1 but services bind 127.0.0.1 only, browser login fails with "Keycloak est injoignable". E2E injects runtime config as workaround.

## Test-suite fixes (not product defects)
- E2E used `127.0.0.1` instead of `localhost` for base/gateway/keycloak to avoid IPv6 loopback mismatch.
- Added Playwright init script to inject `window.__ARENE_CONFIG__` keycloak URL.
- Added missing auth headers to protected GETs.
- MS6 reputation profile test uses UUID developerId (API requires UUID).
