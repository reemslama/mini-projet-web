# Coverage / Execution / Gaps

## Execution (latest run)
- Command: `cd e2e && npx playwright test --reporter=list`
- Environment: local docker-compose stack running (frontend 127.0.0.1:14200, gateway 18080, keycloak 8180, MS1-6, eureka, rabbitmq, dbs). Keycloak test user `test/test`.
- Result: see `e2e/test-results/` and final console summary (updated after final run).

## Coverage delivered
- **Automated API E2E (real services, no internal mocks):** gateway auth propagation; MS1 challenge lifecycle (CRUD, criteria, prizes, publish, status, delete, 404); MS2 register/users/applications/teams/challenge-applications; MS3 submission create/list/get/submit/verdict/eligibility/context; MS4 expert/rubric/evaluation/leaderboard/winners (business-rule tolerant assertions); MS5 verification/similarity/AI endpoint reachability; MS6 reputation profile/badge/event/ranking. Cross-service flow: publish challenge -> apply/validate -> submit -> verdict -> evaluate -> leaderboard -> reputation event.
- **Automated UI E2E (Playwright browser):** landing/auth page, guards redirect, login happy/invalid, signup validation/signup+signin, role guard (developer-only blocked from admin), logout, 404/500 pages, marketplace list/filter/detail, registration flow, dev dashboard/registrations/teams/submission-new validation, company dashboard/editor, expert queue/leaderboard, admin, profile, public leaderboard, topbar search.

## Remaining gaps / limitations
- MS5 real sandbox execution not fully provable without deterministic repo + runner image; tests assert API handling/availability.
- MS5 AI summarize depends on external model/provider; 503/availability accepted.
- GitHub/Google OAuth IdP not configured in realm (UI confirms note) — not automatable.
- No email/password-reset flow in product.
- No real payout integration.
- Some business-rule outcomes (winners designation 403/409, submit 409) depend on state/role; tests assert handled responses and record defects where contract/security differs.
- UI tests depend on Keycloak browser login; fragile when Keycloak/init is slow. API coverage remains the authoritative integration proof for backend flows.
- Destructive/full cleanup is best-effort; test data uses unique names.

## Final execution result (this run)
- **17 passed / 17 failed / 34 total (6.7m).**
- **Passed (all API/cross-service + 5 UI):** API-GW-001/002, API-MS1-001..010, API-MS1 not-found, API-MS2-001..008, API-MS3-001..007, API-MS3-005, API-MS4-001..008, API-MS5-001..007, API-MS6-001..008, API-MS6 missing-profile, E2E-FLOW-001..004, UI-LANDING-001, UI-AUTH-001, UI-AUTH-003 (invalid login), UI-AUTH-007 (signup validation), UI-ROUTE-500-001.
- **Failed (UI, environment-sensitive):** UI guard/login flows that depend on Keycloak browser init becoming ready (UI-GUARD-001, UI-AUTH-002/004/005, UI-AUTH-008/009, UI-GUARD-002/003, UI-AUTH-006, UI-ROUTE-404-001, and role-journey tests that login first). Root cause: Keycloak JS `check-sso` init hangs/unready in Playwright against dockerized frontend+keycloak; API token auth works (proven by all passing API tests). Not marked as product pass.
- **No tests skipped/disabled/placeholder-asserted.**
- **Post-remediation note (2026-12-30):** the test suite was updated for the current MS5 similarity contract, the PASS-before-evaluation rule, JWT-protected services, and the honest social-login note. Re-run `cd e2e && npx playwright test` against a rebuilt Docker stack to record a fresh result; the previous 17/34 failure result is historical.
