---
title: Arène — Frontend API Integration Task
date: 2026-12-21
tags:
  - arene
  - task
  - frontend
  - api-integration
  - angular
status: todo
branch: feat/frontend-api-integration
sources:
  - handoff.md
  - Frontend/docs/Design/implementation-notes.md
  - docs/Document-technique.md
  - docs/MS7-spec.md
  - contracts/
---

# Arène — Frontend API Integration Task

> [!abstract] Goal
> Replace the static fixture data powering all Arène Angular screens with real calls to the backend through the API Gateway, add honest loading/empty/error states, and make Keycloak authentication and role-based access work end-to-end. Keep the approved Neo Violet UI, route structure, guards, role-aware navigation and accessibility behavior intact.

> [!warning] Start by reading [[handoff]] and checking the contract drift
> Generated clients/types in `Frontend/arene/src/app/api-clients/` mirror `contracts/*.openapi.yaml`, but MS2 and MS4 controllers use different paths than the contracts. MS7 exists only as a spec. Fix or align the contract/implementation first; do not build screens against endpoints that return 404.

## Phase 0 — Baseline, branch and backend setup

- [ ] Run `git pull --ff-only origin main`; confirm the branch is on latest `main`.
- [ ] Install frontend dependencies: `cd Frontend/arene && npm ci`.
- [ ] Confirm baseline is green before changes: `npm run build` and `npx ng test --watch=false` (5 files, 43 tests).
- [ ] Start a minimal backend: `scripts/start-all.sh --demo --services eureka,gateway,ms1,ms3,ms5,ms6`; start MySQL/MS2/MS4 only when needed.
- [ ] Smoke-test Gateway routes with `curl` or the collections in `postman/collections/` (MS1–MS6 via `http://localhost:8080/msN/...`).
- [ ] Add **CORS** support for the Angular dev origin (`http://localhost:4200`, methods GET/POST/PUT/PATCH/DELETE, `Authorization`/`Content-Type` headers) in the Gateway `globalcors` config, or add an Angular dev proxy — choose one and document it.
- [ ] Confirm Keycloak setup: base URL, realm, client ID, PKCE redirect/silent SSO. The current default `keycloak.url=http://localhost:8080/auth` collides with the Gateway port.
- [ ] Confirm the canonical role names: frontend uses `COMPANY`, while MS7 spec uses `ENTERPRISE`; agree on Keycloak realm roles and `roleClaimPath` (`realm_access.roles` default).

## Phase 1 — Reconcile contracts, generated clients and backend controllers

> [!important] Decide one source of truth
> Record the decision for the MS2/MS4/MS7 divergences (backend conforms to `contracts/`, or contracts + generated clients are updated to match backend). Do not silently leave client URLs that return 404.

- [ ] **MS1 Challenges**: verify `/ms1/api/challenges` list (`tag`, `status`, `minPrize`, `page`, `size`), get, create, update, delete, `PATCH /{id}/status`, `POST /{id}/publish`, `GET/PUT /{id}/acceptance-criteria`, `GET/PUT /{id}/prizes`. Update `ChallengesApi` for delete/status if needed.
- [ ] **MS2 Participants**: reconcile contract `/api/developers`, `/api/teams`, `/api/challenges/{challengeId}/applications` with actual `/api/users`, `/api/applications` and `GET /api/users/{id}/teams`. Implement missing developer/team endpoints or update the contract + `ParticipantsApi`.
- [ ] **MS3 Soumissions**: verify create, list (`challengeId` required, optional `status`), get, `POST /{id}/submit` (`commitSha`, `deadline` query params), `GET/PUT /{id}/verdict`; align `SubmissionsApi`.
- [ ] **MS4 Evaluation**: implement contract paths (`/api/experts`, `/api/challenges/{id}/jury`, `/api/rubrics`, `/api/evaluations`, `/api/challenges/{id}/leaderboard`, `/api/challenges/{id}/declare-winners`) **or** update contracts/clients to the actual `/experts/...` and `/evaluations/...` routes. Align RabbitMQ event names if relevant.
- [ ] **MS5 Verification**: verify `/api/verifications` create/get, `/logs`, `/api/similarity/analyze`, `/api/similarity/{submissionId}`, `/api/ai/summarize/{submissionId}`. Map disabled AI/verdict-publish/stub fixture modes to real error or pending states in UI.
- [ ] **MS6 Reputation**: verify profile/badges/rankings/events; confirm whether `GET /api/rankings` returns a `List` or `Page<T>` and whether reputation profile ids are numeric (`Long`) or UUIDs. Update `ReputationApi` accordingly.
- [ ] **MS7 Enterprise/Moderation**: decide whether to implement the 7 specified endpoints on port 8088 + Gateway route `/ms7/**`, or explicitly defer MS7-dependent company/admin capabilities. Do not leave fake company/admin persistence in place.
- [ ] Regenerate each `api.types.ts` from the updated `contracts/*.openapi.yaml` using `openapi-typescript` (never hand-edit generated types). Update the thin service clients in `api-clients/*/index.ts`.
- [ ] Verify JWT enforcement plan: only MS5 has an optional security config; Gateway/MS1–MS4/MS6 do not validate JWTs in code yet. Add backend JWT validation/role checks where required, or record the limitation.

## Phase 2 — Auth and session integration

- [ ] Fix `KEYCLOAK_CONFIG` defaults and runtime `window.__ARENE_CONFIG__` overrides; document the local config values.
- [ ] Verify `login()`, `logout()`, `refresh()`, `authGuard`, `roleGuard` and `returnUrl` redirects against a real Keycloak realm.
- [ ] Map Keycloak `sub` / `keycloakId` to backend identities (MS2 user/developer id, MS6 profile id, MS7 enterprise id).
- [ ] Fix role mapping (`COMPANY` vs `ENTERPRISE`) and confirm `ADMIN` inheritance works for navigation and guards.
- [ ] Confirm `apiErrorInterceptor` behavior: bearer header only on API requests, 401 refresh retry once, 403 → `/forbidden`, normalized `ApiError` shape shown to users. Do not register `auth.interceptor` as well.

## Phase 3 — Shared data layer and UI state rules

- [ ] Add feature-level data services (signals/RxJS) built on the typed API clients; avoid duplicating request/error logic in components.
- [ ] Replace fixture imports in every feature screen with API-backed state. Keep fixtures only for tests or clearly marked fallback-free seed data.
- [ ] Implement real states using the existing kit: `UiLoadingState`, `UiEmptyState`, `UiErrorState` (`shared/ui/kit/`). Show **one state per surface**; never overlay empty/error/loading on populated content.
- [ ] Map `ApiError` to inline form errors/notices/dialogs; never fake success or leave “pending API”/“sample data” copy.
- [ ] Keep destructive actions (publish, withdraw, accept/reject, declare winners, submit) behind `UiDialog` confirmations and disable actions while requests are in flight.
- [ ] Preserve filters, tabs (`?tab=`), pagination, search and section query params using real server data where supported.
- [ ] Ensure request failures preserve the user’s input and allow retry/reload.

## Phase 4 — Wire the screens

### Public shell

- [ ] `/` Landing: deadline board and open challenges from MS1 (`/ms1/api/challenges`); real application/team counts from MS2 where available; no fixture counts.
- [ ] `/challenges`: server-backed search/tag/status/min-prize filters, pagination and result counts from MS1; handle empty and error states.
- [ ] `/challenges/:id`: challenge detail, acceptance criteria, prizes via MS1; register action via MS2 application endpoint with confirmation; persist/display real registration state from API.
- [ ] `/leaderboard`: skill-filtered rankings from MS6 (confirm response shape), with loading/empty/error states.

### Developer area (`/dev`, `authGuard` + `roleGuard(['DEVELOPER'])`)

- [ ] `/dev` dashboard: compose attention queue, active challenges, recent submissions and metrics from MS2/MS3/MS1/MS6; no invented counts.
- [ ] `/dev/registrations`: list current developer’s applications, withdraw via real endpoint, confirmation dialog, state update only after server success.
- [ ] `/dev/teams`: list/create teams, members and invitations from MS2; accept/decline invitations through API; handle missing endpoints decision from Phase 1.
- [ ] `/dev/submissions/new`: create draft via MS3, submit repo URL/branch/commit SHA with validation and acknowledgement gate; only navigate/show success after server response.
- [ ] `/dev/submissions/:id`: frozen commit, verdict, verification metrics/logs, similarity report from MS3/MS5; real refresh/reload behavior; no fake polling or live logs.

### Company area (`/company`, `roleGuard(['COMPANY'])`)

- [ ] `/company` dashboard: company challenges and applications-to-decide from MS1/MS2; accept/reject through application API with confirmation and pending state.
- [ ] `/company/monitoring`: my-challenges selector, applications, submissions and jury tabs backed by MS2/MS3/MS4 (URL-synced tabs); real accept/reject actions.
- [ ] `/company/challenges/new` and `/company/challenges/:id/edit`: 5-step editor saves draft, criteria, prizes and publishes through MS1; handle `enterpriseId` requirement (MS7 or agreed fallback); preserve unsaved draft behavior honestly.

### Expert area (`/expert`, `roleGuard(['EXPERT'])`)

- [ ] `/expert` queue: real queue of passing-verdict submissions with similarity flags from MS3/MS5/MS4; no fixture queue.
- [ ] `/expert/review/:id`: verification report, rubric weights, derived weighted score preview, comment + score submission via MS4 evaluation endpoint, declare-winners via confirmation; ensure preview matches backend calculation.
- [ ] `/expert/leaderboard`: evaluator table and challenge winners from MS4/MS6; remove remaining fixture tables.

### Account and admin

- [ ] `/profile`: editable developer/user profile and badges/metrics from MS2 + MS6; save through API with validation/error feedback.
- [ ] `/reputation/:id` and `/reputation/me`: resolve current user id, load reputation profile/badges/skills/ranking/history from MS6 (+ MS3/MS4 as needed).
- [ ] `/admin`: disputes, users, system health and metrics from MS7/MS6/Gateway/Actuator where available; if MS7 is deferred, show an honest scope decision rather than fixture disputes.
- [ ] `/forbidden`, `**`, `/500`: keep working recovery actions and consistent titles; 403 redirect from the HTTP interceptor must still work.

## Phase 5 — Tests and verification

- [ ] Update unit tests for services, interceptors, guards and screens using `provideHttpClientTesting` / HTTP mocks; cover success, empty, error (400/401/403/404/409/500), retry and loading transitions.
- [ ] Update/remove fixture-dependent assertions and keep route/guard/nav-count tests passing.
- [ ] Run `npm run build` and `npx ng test --watch=false`; all tests must pass.
- [ ] Run the app against the real Gateway + Keycloak realm and verify the main flows end-to-end: public browse → login → register → submit → verify → review → declare winners → reputation. Seed/test data as needed.
- [ ] Check responsive behavior at 390 / 768 / 1440 px (optional browser install: `npx playwright install chromium`, or system Chromium) and confirm no visual regressions from Neo Violet.
- [ ] Verify accessibility: keyboard navigation, visible `#a78bfa` focus rings, dialog focus/escape, labels/errors, reduced motion, no text below 12px.
- [ ] Confirm no “pending API”, “sample data”, placeholder or fake success copy remains in product UI, and no hardcoded fixture data remains on live screens.
- [ ] Document environment setup (Gateway/Keycloak URLs, commands, seeded accounts) and deviations in `Frontend/docs/Design/implementation-notes.md` or a short integration note.
