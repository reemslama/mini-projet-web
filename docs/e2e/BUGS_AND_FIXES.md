# E2E Findings — Bugs / Fixes

## Defects fixed during E2E work
1. **MS2 registration broken in docker (real defect, fixed).** `arene-ms2-participants-1` was running without `KEYCLOAK_ADMIN_SERVER_URL`; it defaulted to `http://localhost:8180` inside the container, so `/api/auth/register` returned 502 (`Connection refused` to Keycloak master token endpoint). Fix: recreated container with compose env (`docker compose up -d ms2-participants-1`), which sets `KEYCLOAK_ADMIN_SERVER_URL=http://keycloak:8080`. Registration now returns 201.

## Defects discovered (not code-fixed)
1. **MS1 create challenge allows anonymous access (security/contract defect).** `POST /ms1/api/challenges` returns 201 without Bearer token; OpenAPI contract declares `bearerAuth`. MS1 has no `SecurityConfig`. (Also review other MS1 mutating endpoints.)
2. **MS2 register accepts duplicate email (data-integrity defect).** Re-registering same email returns 201 instead of 400/409. No uniqueness enforcement observed.
3. **MS4 winners designation returns 403 for test admin token in evaluated flow (authz/role rule).** `POST /ms4/evaluations/winners/{challengeId}` returned 403; needs role/ownership clarification.
4. **Frontend localhost/IPv6 fragility (config defect).** Frontend defaults Keycloak URL to `http://localhost:8180`; on systems where localhost resolves to ::1 but services bind 127.0.0.1 only, browser login fails with "Keycloak est injoignable". E2E injects runtime config as workaround.

## Fixes applied during requirements-audit remediation (2026-12-30)
1. **Anonymous MS1/MS2/MS6 access fixed.** Gateway validates Keycloak JWT; MS1, MS2 and MS6 have JWT resource-server security and role rules. Public catalogue/leaderboard/registration routes remain public as intended.
2. **Duplicate registration hijack fixed.** MS2 rejects duplicate email/pseudo (409) before touching Keycloak; Keycloak admin no longer reuses/resets an existing user.
3. **Evaluation business rules fixed.** Evaluation requires PASSED submission status; seeded rubric weights sum to 100 and seeded weighted scores use 0–100; leaderboard works for IN_PROGRESS/JUDGING; COMPANY can create rubrics.
4. **Judged-challenge workflow fixed.** Company UI can move challenges to judging / close them; closing also triggers MS3 close-submissions; winners.declared is consumed by MS1 (close) and MS6 (CHALLENGE_WON reputation); MS4/MS6 use consistent expert identity matching.
5. **Event choreography improved.** MS1 publishes challenge.published; MS2 publishes application.registered; MS5 publishes similarity.flagged; MS4 winners.declared consumed by MS1 and MS6 queues.
6. **Contracts/seeds/docs synchronized.** contracts/ and docs/contracts/ are identical; MS5 frontend client matches current similarity-only contract; docs description updated; MS2 fixed UUIDs align with MS3/MS4/MS6; MS1/MS6 seed order fixed; MS4 rubric/expert seeds aligned.
7. **E2E tests updated** for the current MS5 contract, PASS-before-evaluation rule, and honest social-login note; frontend Keycloak init has a timeout so check-sso cannot hang the UI.

## Test-suite fixes (not product defects)
- E2E used `127.0.0.1` instead of `localhost` for base/gateway/keycloak to avoid IPv6 loopback mismatch.
- Added Playwright init script to inject `window.__ARENE_CONFIG__` keycloak URL.
- Added missing auth headers to protected GETs.
- MS6 reputation profile test uses UUID developerId (API requires UUID).
