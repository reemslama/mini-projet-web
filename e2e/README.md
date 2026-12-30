# Arène E2E tests

Real end-to-end tests (Playwright + API) against the running Arène stack.

## Prereqs
- Docker stack running (`docker compose up -d`) with frontend on `http://localhost:14200`, gateway on `http://localhost:18080`, Keycloak on `http://localhost:8180`.
- Node/npm installed.
- Playwright Chromium installed: `npx playwright install chromium`.

## Run
```bash
cd e2e
npm install
npx playwright test
```

Env overrides: `E2E_BASE_URL`, `E2E_GATEWAY_URL`, `E2E_KEYCLOAK_URL`.

## Notes
- Uses Keycloak test user `test/test` (roles DEVELOPER, COMPANY, EXPERT, ADMIN) from the imported realm.
- Creates disposable test data with unique names; cleans up where safe.
- Some MS5 sandbox/AI checks are environment-dependent (see `../docs/e2e/E2E_TEST_PLAN.md`).
