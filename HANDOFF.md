---
title: Arène — Frontend API Integration Handoff
date: 2026-12-21
tags:
  - arene
  - handoff
  - frontend
  - api-integration
  - angular
  - microservices
status: active
branch: feat/frontend-api-integration
base: origin/main @ e86c9b7 (Polish UI #30)
---

# Arène — Frontend API Integration Handoff

> [!abstract] Mission for the next session
> The Angular 21 frontend is visually complete and covered by unit tests, but every screen currently reads from static fixtures in `src/app/core/data/arena-fixtures.ts`. Nothing calls the backend: no feature injects `HttpClient`. The goal in this worktree is to replace the fixtures with real API calls through the API Gateway, add honest loading/empty/error states, and make auth/roles work against Keycloak — after reconciling the contract-vs-implementation drift described below.

> [!warning] Read this before coding
> The generated TypeScript clients and `contracts/*.openapi.yaml` do **not** fully match the running Spring controllers (especially MS2 and MS4). Several endpoints the frontend needs do not exist yet (MS2 developers/teams, MS4 jury/rubrics under contract paths, all of MS7). Check the “Contract vs implementation reality” table before wiring requests.

## 1. Worktree and git state

- Worktree: `/home/ameen/mini-projet-web-apis`
- Branch: `feat/frontend-api-integration` (branched from `origin/main` at `e86c9b7 Polish UI (#30)`)
- Main repo: `/home/ameen/mini-projet-web`
- `Frontend/arene/node_modules` is not installed in this fresh worktree. Run `npm ci` (or `npm install`) first.
- This file is the only new untracked file at creation time.

## 2. Repository layout

```text
mini-projet-web-apis/
├── README.md                     project overview (partly stale, see docs below)
├── TASK.md                       redesign task checklist from the completed polish branch
├── Backend/
│   ├── api-gateway/              Spring Cloud Gateway (WebFlux), port 8080
│   ├── eureka-server/            two-peer Eureka (8761 / 8762)
│   ├── ms1-challenges/           challenges, criteria, prizes, publish
│   ├── ms2-participants/         users, teams (partial), applications
│   ├── ms3-soumissions/          submissions, commit freeze, verdict storage
│   ├── ms4-evaluation/           experts, evaluations, rubrics, leaderboard, winners
│   ├── ms5-verification/         sandbox verification, similarity, AI summary
│   └── ms6-reputation/           reputation profiles, badges, rankings, events
├── contracts/                    frozen OpenAPI 3.0.3 specs (MS1–MS6, 39 endpoints)
├── docs/
│   ├── Document-technique.md     full architecture reference (French)
│   ├── MS7-spec.md               future enterprise/moderation service (7 endpoints, not coded)
│   ├── api-gateway.md            gateway routing, LB, Swagger, circuit breaker
│   ├── Diagrams/                 PlantUML/SVG models
│   └── evidence/, screenshots/
├── Frontend/
│   ├── arene/                    Angular 21 application
│   ├── docs/Design/              approved Neo Violet design source + implementation notes
│   └── README.md
├── postman/                      collections for MS1–MS6 and API Gateway
└── scripts/                      start-all / stop-all scripts
```

`.gitignore` ignores `node_modules/`, `dist/`, `.angular/`, `target/`, `logs/`, `/scripts/logs/`, `/scripts/run/`, `/run/`, `.env`.

## 3. Frontend application context

### 3.1 Stack and commands

- **Angular 21** standalone components, signals, `OnPush`, `provideAppInitializer`, lazy `loadComponent` routes.
- **Tailwind CSS v4** via `@tailwindcss/postcss`; global tokens/styles in `src/styles.css`.
- **Keycloak JS** (`keycloak-js` v26) with PKCE.
- **@ng-icons/lucide** for icons; `@angular/cdk`, `class-variance-authority`, `clsx`, `tailwind-merge`; `ngx-sonner` available.
- **Tests**: Angular unit-test builder (`@angular/build:unit-test`) with Vitest + jsdom. No Playwright/Chromium browser installed.
- Strict TypeScript (`strict`, `strictTemplates`, `noPropertyAccessFromIndexSignature`, path alias `@/* -> src/app/*`).

```bash
cd Frontend/arene
npm ci
npm start                 # http://localhost:4200 (dev server needs ~25–30s warm-up)
npm run build
npx ng test --watch=false   # 5 files, 43 tests passing before API work
```

### 3.2 Runtime configuration and auth

`src/app/core/config/environment.ts` reads optional `window.__ARENE_CONFIG__` overrides, with development defaults:

| Setting | Default | Notes |
|---|---|---|
| `apiBaseUrl` | `http://localhost:8080` | API Gateway base URL |
| `keycloak.url` | `http://localhost:8080/auth` | **Suspicious**: same port as the Gateway; likely needs a real Keycloak URL/port or path |
| `keycloak.realm` | `arene` | Assumed, must be confirmed |
| `keycloak.clientId` | `arene-frontend` | Assumed, must be confirmed |
| `roleClaimPath` | `realm_access.roles` | Read from JWT; `AuthService` also scans `resource_access` client roles |
| `keycloak.silentCheckSsoRedirectUri` | unset | Optional |

Role mapping in `AuthService` (`src/app/core/auth/auth.service.ts`):

- Maps claim values `COMPANY`, `DEVELOPER`, `EXPERT`, `ADMIN` to `AppRole`.
- `ADMIN` inherits every role check (`hasRole`).
- `user()` signal exposes `{ keycloakId, displayName, email?, roles }`.
- `init()` is non-blocking: if Keycloak is unreachable, the app stays anonymous and public routes render.
- `login()` uses `keycloak.login({ redirectUri: window.location.href })`; `logout()` clears local state and calls Keycloak logout.
- `refresh()` calls `updateToken(30)`.

> [!warning] Role naming conflict
> MS7 spec uses Keycloak role `ENTERPRISE`, while the frontend currently maps `COMPANY`. Decide the canonical realm role before wiring company endpoints.

Guards and interceptors:

- `authGuard` (`core/auth/auth.guard.ts`): redirects anonymous users to `/` with `?returnUrl=...`.
- `roleGuard([...])` (`core/auth/role.guard.ts`): anonymous → `/` with `returnUrl`; wrong role → `/forbidden` with `returnUrl`; admins pass.
- `apiErrorInterceptor` is the **only registered HTTP interceptor** (`app.config.ts`, `provideHttpClient(withInterceptors([apiErrorInterceptor]))`):
  - attaches `Authorization: Bearer <token>` when `AuthService` has a token;
  - on 401, calls `AuthService.refresh()` once (guarded by `X-Auth-Retry` header and a module-level `refreshInProgress` flag), then retries with the new token;
  - on 403, navigates to `/forbidden`;
  - normalizes `ErrorResponse` bodies into `{ status, message, error?, path?, timestamp? }`.
- `auth.interceptor.ts` exists but is **intentionally not registered** (the error interceptor sets the header) — avoid double headers.
- `AUTH_REFRESH` token / `auth-refresh.ts` is an optional extension point.

### 3.3 Routing and shells

`src/app/app.routes.ts` defines two shells, preserving all paths from the redesign:

- **Public shell** (`PublicShellComponent`): topbar only, no workspace sidebar.
  - `/` Landing
  - `/challenges` Challenge list
  - `/challenges/:id` Challenge detail
  - `/leaderboard` Public leaderboard
- **Authenticated shell** (`AppShellComponent`, `canActivate: [authGuard]`): topbar + role sidebar + horizontal mobile nav under 1000px.
  - `/profile` Profile (any authenticated role)
  - `/dev` (guard `roleGuard(['DEVELOPER'])`): dashboard; `/dev/registrations`; `/dev/teams`; `/dev/submissions/new`; `/dev/submissions/:id`
  - `/company` (guard `COMPANY`): dashboard; `/company/challenges/new`; `/company/challenges/:id/edit`; `/company/monitoring`
  - `/expert` (guard `EXPERT`): queue; `/expert/review/:id`; `/expert/leaderboard`
  - `/reputation/:id` (authenticated, no role guard)
  - `/admin` (guard `ADMIN`): overview
- **System routes** (no shell): `/forbidden` (403), `/500`, `**` (404); explicit titles `403 · Access denied | ARÈNE`, `500 · Server error | ARÈNE`, `404 · Page not found | ARÈNE`.

Role-aware sidebar counts (`shared/ui/kit/navigation.ts`): developer 7 items, company 4, expert 2, admin 3. Some labels reuse routes with query params instead of dedicated routes: company “My challenges” → `/company?view=challenges`, admin “Users”/“Disputes” → `/admin?section=users|disputes`.

### 3.4 Screens (19) and current data truth

All product screens are implemented in `src/app/features/` and read canonical fixture data (`core/data/arena-fixtures.ts`). Interactions are local signal mutations only; refreshing resets state. No feature imports `HttpClient` or any `api-clients` service (only shared presentational widgets import API **types**).

| Group | Screens | Current local behaviour |
|---|---|---|
| Public | Landing, Challenge list, Challenge detail, Public leaderboard | Hero deadline board, filters/search/pagination, tabs synced to `?tab=`, register confirm dialog flips local registered state, skill filters |
| Developer | Dashboard, Registrations, Teams, Submission form, Submission detail | Attention queue, status table + withdraw confirm, create-team local form/invitations accept-decline, reactive repo-URL validation + SHA acknowledgement gate, frozen commit/metrics/log/timeline |
| Company | Dashboard, Monitoring, Challenge editor (new/edit) | Accept/reject application confirmations, monitoring tabs synced to URL, 5-step editor stepper, draft save, publish confirm dialog |
| Expert | Queue, Review, Leaderboard | Queue filters, weighted criteria preview `8×0.4 + 9×0.3 + 8×0.3 = 8.3/10` computed from weights, submit + declare-winners confirmations |
| Account | Profile, Reputation | Local account form, badges, skills progress, ranking/history |
| Admin | Overview | Disputes/health lists, section switch from query param |
| System | 403, 404, 500 | Recovery links + reload retry |

Design source of truth: `Frontend/docs/Design/DESIGN.md` and `screens.html`; implementation notes/deviations in `Frontend/docs/Design/implementation-notes.md`; primitive docs in `Frontend/docs/Design/ui-primitives.md`. Light Neo Violet theme only (no `.dark` palette/theme toggle); Figtree + JetBrains Mono; focus ring `#a78bfa`; reduced motion supported; no text below 12px.

### 3.5 Shared UI kit

`src/app/shared/ui/kit/` contains 21 `Ui*` primitives (documented in `ui-primitives.md`):

`UiButton`, `UiBadge`, `UiCard`, `UiInput`, `UiCheckbox`, `UiMetric`, `UiMetricRail`, `UiTable`, `UiTabs`, `UiProgress`, `UiTimeline`, `UiNotice`, `UiAvatar`, `UiSidebar`, `UiMobileNav`, `UiTopbar`, `UiDialog`, `UiEmptyState`, `UiLoadingState`, `UiErrorState`, plus `navigation.ts`.

- `UiLoadingStateComponent` and `UiEmptyStateComponent` (`kit/loading-state.ts`, `kit/state.ts`) and `UiErrorStateComponent` (`kit/error-state.ts`, plus a legacy wrapper `shared/ui/error-state/error-state.ts`) are the intended surfaces for real loading/empty/error states. **Rule:** render one state per surface; never layer empty/error/loading over populated content, and never show fake “pending API” copy.
- `shared/ui/` also has older presentational wrappers (`challenge-card`, `leaderboard-table`, `similarity-alert`, `verification-panel`, `log-viewer`, `repo-link`, `status-badge`, `confirm-dialog`, `deadline-countdown`, `page-header`, `stat-card`, `empty-state`, `error-state`). `shared/components/` holds retained Zard UI internals used by legacy shared widgets — do not extend them with new API logic.
- Canonical fixture data: `core/data/arena-fixtures.ts` (570 lines) exports `CHALLENGES`, `PAGE_SIZE`, `findChallenge`, `LEADERBOARD_BUILDERS`, `EVALUATORS`, `CHALLENGE_WINNERS`, `REGISTRATIONS`, `TEAMS`, `INVITATIONS`, `DEV_ATTENTION`, `DEV_ACTIVE_CHALLENGES`, `RECENT_SUBMISSIONS`, `SUBMISSION_DETAIL`, `COMPANY_APPLICATIONS`, `COMPANY_CHALLENGES`, `MONITORING_*`, `EXPERT_QUEUE`, `REVIEW_CRITERIA`, `EXPERT_VERIFICATION`, `ADMIN_DISPUTES`, `ADMIN_METRICS`, `SYSTEM_HEALTH`, `PROFILE`, `CHALLENGE_EDITOR_TAGS`. Keep fixtures only as test data or fallback-free seed where explicitly appropriate — do not leave them powering production screens.

### 3.6 Existing API client layer (present but unused)

`Frontend/arene/src/app/api-clients/` contains generated OpenAPI types (`api.types.ts` per service, generated by `openapi-typescript` from `contracts/*.openapi.yaml` — **do not hand-edit**) and thin `@Injectable` service classes in `index.ts` files. They all build URLs from `${API_BASE_URL}/msN/...` and use `HttpClient` + `toHttpParams`.

| Client class | File | Gateway base | Methods |
|---|---|---|---|
| `ChallengesApi` | `ms1-challenges/index.ts` | `/ms1/api/challenges` | `list(params)` (returns normalized `Page<Challenge>`), `get`, `create`, `update`, `publish`, `criteria`, `setCriteria`, `prizes`, `setPrizes` |
| `ParticipantsApi` | `ms2-participants/index.ts` | `/ms2/api` | `createDeveloper`, `getDeveloper`, `createTeam`, `getTeam`, `listApplications`, `apply` |
| `SubmissionsApi` | `ms3-submissions/index.ts` | `/ms3/api/submissions` | `create`, `list(challengeId, status?)`, `get`, `submit`, `getVerdict`, `saveVerdict` |
| `EvaluationApi` | `ms4-evaluation/index.ts` | `/ms4/api` | `createExpert`, `assignJury`, `getJury`, `createRubric`, `listRubrics`, `createEvaluation`, `leaderboard`, `declareWinners` |
| `VerificationApi` | `ms5-verification/index.ts` | `/ms5/api` | `start`, `get`, `logs` (text), `analyzeSimilarity`, `getSimilarity`, `summarize` |
| `ReputationApi` | `ms6-reputation/index.ts` | `/ms6/api` | `profile`, `badges`, `rankings(params)`, `recordEvent` |

Shared core helpers: `core/api/query.ts` (`toHttpParams`), `core/api/api.models.ts` (`ApiError`, `Page`), `core/models/arena.models.ts` (`AppRole`, `AuthUser`, `ViewState`, `Page<T>`, `ApiError`, `emptyPage`).

## 4. Platform description

### 4.1 Domain and actors

**Arène** (module *Applications Web Distribuées · MT-41*) is a hackathon and bounty platform:

1. A **company** publishes a challenge: brief/requirements, acceptance test spec, prize podium (top 3), deadline.
2. **Developers** register/applications (individually or as a team) to a challenge.
3. Developers submit a public GitHub repository (branch + commit SHA); the submission freezes the commit and is checked against the deadline.
4. A **verification engine (MS5)** runs tests in a sandbox, produces a deterministic verdict, analyzes code similarity (anti-plagiarism via embeddings/pgvector), and offers optional AI summaries for the jury.
5. **Experts (jury)** score submissions against weighted rubrics; MS4 computes weighted averages and a per-challenge leaderboard, then declares the top-3 winners.
6. **MS6 Reputation** turns outcomes into profiles, badges, skill rankings and a global leaderboard.
7. **Admin** handles moderation/disputes and system oversight (MS7 enterprise profile + litigation is specified but not implemented yet).

Actors/roles: `COMPANY` (enterprise sponsor), `DEVELOPER`, `EXPERT`, `ADMIN`. Keycloak is the identity source (OIDC/JWT, roles); no service stores passwords.

Core end-to-end flow:

```text
Company -> Gateway -> MS1: create challenge (DRAFT) -> publish
MS1 -- challenge.published --> MS2 / MS5 / MS7 (logical event catalogue)
Developer -> MS2: register/apply
Developer -> MS3: create submission -> submit (freeze commit, deadline check)
MS3 -- submission.submitted --> MS5: sandbox tests + similarity
MS5 -> MS3: PUT verdict; MS5 -> MS4: eligibility/similarity flag
Expert -> MS4: submit evaluation(s)
MS4: weighted leaderboard -> declare winners
MS4 -- winners.declared --> MS6: badges/ranking; MS1: close challenge
```

### 4.2 Infrastructure and runtime topology

| Component | Port(s) | Eureka name | Notes |
|---|---|---|---|
| Eureka peer 1 / peer 2 | 8761 / 8762 | `EUREKA-SERVER` | replicated pair; dashboards at both |
| API Gateway | 8080 (`GATEWAY_PORT` override; fallback tried by script: 8088/8888/18080) | `API-GATEWAY` | single entry point, Swagger portal |
| MS1 Challenges | 8081, replica 8091 | `MS1-CHALLENGES` | H2 in-memory `challengesdb`, seeded by `ChallengeDataInitializer` |
| MS2 Participants | 8082, replica 8092 | `PARTICIPANTS` | **MySQL** `participantsdb` (root/empty password); seeded by `DataInitializer` |
| MS3 Soumissions | 8083, replica 8093 | `MS3-SOUMISSIONS` | H2 via dependency, no explicit datasource props (in-memory default) |
| MS4 Evaluation | 8084, replica 8087 | `MS4-EVALUATION` | **MySQL** `forge_evaluation`; RabbitMQ `localhost:5672` guest/guest |
| MS5 Verification | 8085, replica 8095 | `MS5-VERIFICATION` | H2 in-memory local (PostgreSQL + pgvector is the target architecture); fixture sandbox + local hash embeddings locally |
| MS6 Reputation | 8086, replica 8096 | `MS6-REPUTATION` | H2 in-memory `create-drop`, seeded by `DataInitializer` |
| MS7 Enterprise/Moderation | 8088 (planned) | — | **Spec only** (`docs/MS7-spec.md`), no `Backend/ms7` module and not routed by Gateway yet |

Gateway routing (`Backend/api-gateway/src/main/resources/application.properties`):

- `/ms1/**` → `lb://ms1-challenges` with `StripPrefix=1`, load balancer **Header Hash** on `X-Route-Key`.
- `/ms2/**` → `lb://participants`, `StripPrefix=1`, load balancer **Random**.
- `/ms3/**` → `lb://ms3-soumissions`, `StripPrefix=1`, Round Robin (default).
- `/ms4/**` → `lb://ms4-evaluation`, `StripPrefix=1`, Round Robin.
- `/ms5/**` → `lb://ms5-verification`, `StripPrefix=1`, Round Robin.
- `/ms6/**` → `lb://ms6-reputation`, `StripPrefix=1`, Round Robin + Resilience4j **CircuitBreaker** `ms6CircuitBreaker` → fallback `forward:/fallback/ms` (JSON `SERVICE_UNAVAILABLE`, route/fallbackUri).
- Static profile `application-static.properties` disables Eureka and points directly at `http://localhost:8081..8086`.
- Swagger portal: `http://localhost:8080/swagger-ui.html`, aggregating `/ms1/v3/api-docs` … `/ms6/v3/api-docs`. Actuator: `/actuator/health`, `/info`, `/metrics`, `/actuator/circuitbreakers`.
- Routing audit filter logs route/service/algorithm/upstream at DEBUG.
- **No CORS configuration exists** in Gateway (or backend). Browser calls from `http://localhost:4200` to `http://localhost:8080` will fail unless Gateway adds `globalcors` for the dev origin or Angular uses a dev proxy.

Backend launch (from repo root):

```bash
scripts/start-all.sh                                   # full stack with replicas (Maven)
scripts/start-all.sh --demo                            # low-RAM: one instance each, uses jars
scripts/start-all.sh --demo --services eureka,gateway,ms1,ms3,ms5,ms6   # skip MySQL-dependent MS2/MS4
scripts/stop-all.sh
```

`--skip-db` exists; MS2/MS4 require local MySQL (script starts Docker MySQL if missing and DB is selected). All services expose Actuator `health/info/metrics`. Eureka instances can show `DOWN` for the first ~30s while registering.

### 4.3 Contracts and conventions

`contracts/*.openapi.yaml` are OpenAPI 3.0.3, 39 endpoints frozen in S4. `docs/Document-technique.md` adds MS7's 7 endpoints (total 46).

Transverse conventions:

- Base path `/api` behind each Gateway service prefix (`/ms1/api/...`, etc.).
- JSON (`application/json`), auth `Authorization: Bearer <JWT>`.
- Error envelope `ErrorResponse`: `{ timestamp, status, error, message, path }`.
- Pagination `Page<T>`: `{ content, totalElements, totalPages, number, size }`.
- Domain events via RabbitMQ/Spring Cloud Stream: `challenge.published`, `application.registered`, `enterprise.registered`, `account.status-changed`, `litige.resolved`, `submission.submitted`, `verification.completed`, `similarity.flagged`, `judging.completed`, `winners.declared`. (Actual coded MS4 Rabbit names differ — see below.)

### 4.4 Contract vs implementation reality (critical for API integration)

> [!danger] Do not assume generated clients hit real endpoints
> `api-clients/*/index.ts` was generated from the contracts, not from the implemented controllers. At minimum MS2 and MS4 will 404 with the current client URLs.

| Service | Contract / generated client expects | What the backend currently implements | Mismatch / notes |
|---|---|---|---|
| **MS1 Challenges** | `POST/GET /api/challenges`; `GET/PUT/DELETE? /api/challenges/{id}`; `POST /{id}/publish`; `GET/PUT /{id}/acceptance-criteria`; `GET/PUT /{id}/prizes` | `@RequestMapping("/api/challenges")`: same list/create/get/put/delete, `POST /{id}/publish`, `PATCH /{id}/status?status=`, criteria and prizes GET/PUT; extras: `GET /api/challenges/instance`, actuator simulation `POST /api/challenges/actuator/simulate-down|simulate-up`, `GET .../status` | Mostly aligned. Generated client lacks `delete` and `PATCH status`. List filters `tag`, `status`, `minPrize`, `page`, `size` match. |
| **MS2 Participants** | `POST /api/developers`; `GET /api/developers/{id}`; `POST /api/teams`; `GET /api/teams/{id}`; `POST/GET /api/challenges/{challengeId}/applications` | `CandidatureController`: `GET /api/applications/challenges/{challengeId}`; `GET /api/applications?challengeId&deposantId&equipeId`; `GET/PUT/DELETE /api/applications/{id}`; `POST /api/applications`; `GET/POST /api/challenges/{challengeId}/applications`. `UtilisateurController`: CRUD `/api/users`, `GET /api/users/{id}/teams`. `InstanceController`: `GET /api/participants/hello` | **Missing `/api/developers` and `/api/teams` endpoints**; users are `/api/users`. Application workflow uses `/api/applications` plus challenge-scoped POST/GET. Has OpenFeign client `ChallengeClient` (`@FeignClient(name="ms1-challenges")`) with Resilience4j circuit breaker `ms1ChallengesCb` and enriched application response. |
| **MS3 Soumissions** | `POST/GET /api/submissions`; `GET /api/submissions/{id}`; `POST /{id}/submit`; `GET/PUT /{id}/verdict` | Same base `/api/submissions`: create, list (`challengeId` required + optional `status`), get, `POST /{id}/submit?commitSha=&deadline=`, `GET/PUT /{id}/verdict` | Aligned. `list` requires `challengeId`. Remote validation Feign calls to MS1/MS2 are disabled locally (`ms3.validation.remote.enabled=false`, empty URLs). |
| **MS4 Evaluation** | `POST /api/experts`; `POST/GET /api/challenges/{challengeId}/jury`; `POST/GET /api/rubrics`; `POST /api/evaluations`; `GET /api/challenges/{challengeId}/leaderboard`; `POST /api/challenges/{challengeId}/declare-winners` | `ExpertRestController` `@RequestMapping("/experts")`: `POST /add`, `GET /getAll`, `GET /{id}`, `PUT /update/{id}`, `DELETE /delete/{id}`. `EvaluationRestController` `@RequestMapping("/evaluations")`: `GET /submission/{id}` (Feign MS3 proxy), `GET /challenge/{id}` (Feign MS1 proxy), `POST /evaluations`, `POST /evaluations/rubrics`, `GET /evaluations`, `GET /{id}`, `GET /{id}/details`, `PUT /{id}`, `DELETE /{id}`. `LeaderboardRestController` `/evaluations`: `GET /leaderboard/{challengeId}`, `POST /winners/{challengeId}` (201), `GET /winners/{challengeId}` | **Paths completely diverge**: no `/api` prefix and no jury endpoints; expert CRUD/rubrics/leaderboard/winners live under different paths. Because Gateway strips `/ms4`, `/ms4/experts/getAll` maps to `/experts/getAll` (works), while `/ms4/api/experts` → `/api/experts` (404). Also coded Rabbit event names are `submission.eligible`, `evaluation.completed`, `winner.declared` on exchange `forge.exchange` (document uses different logical names). |
| **MS5 Verification** | `POST/GET /api/verifications`; `GET /{id}/logs` (text); `POST /api/similarity/analyze`; `GET /api/similarity/{submissionId}`; `POST /api/ai/summarize/{submissionId}` | Matches those paths (`VerificationRestController`). Local config: `ms5.security.enabled=false`, sandbox mode `fixture`, enrichment mode `stub`, embedder `local-hash`, `ms5.ai.enabled=false`, `ms5.verdict.publish.enabled=false`; prod profile enables OAuth2 resource-server JWT and separate Keycloak JWK URI. | Aligned paths. Local mode returns fixture sandbox results and disabled AI may surface `AiUnavailableException`/503-style error; treat as real state. H2 local, pgvector target. |
| **MS6 Reputation** | `GET /api/developers/{id}/reputation`; `GET /api/developers/{id}/badges`; `GET /api/rankings?skill=&page=&size=`; `POST /api/reputation/events` | Matches those plus extras: `GET/POST/PUT/DELETE /api/reputation/profiles[/{id}]`, `POST /api/developers/{id}/badges`, `DELETE /api/reputation/badges/{badgeId}`, `GET /api/developers/{id}/events`, `DELETE /api/reputation/events/{eventId}`, `GET /api/reputation/instance` | Paths aligned; actual `rankings` returns `List<RankingEntry>`, not `Page<T>` while client types may expect otherwise — verify response shape. `GET /api/reputation/profiles/{id}` takes a numeric `Long` profile id, while developer routes use UUID. |
| **MS7 Enterprise/Moderation** | Spec only: 7 endpoints under `/api/enterprises`, `/api/enterprises/{id}/suspend`, `/api/litiges`, `/api/litiges/{id}/resolve` on port 8088 | **Not implemented**, no Gateway route | Needed for company profile/admin disputes. Frontend currently mocks these locally. |

Other backend security reality check:

- Only MS5 has a `SecurityConfig` (disabled locally, JWT resource-server in `prod` profile). Gateway has no Spring Security/JWT validation dependency; other services have no security config in code.
- Therefore `Authorization` headers will be sent by the frontend, but role enforcement described in `docs/Document-technique.md` is **not implemented end-to-end yet**. Do not rely on 401/403 for protection until backend security is added; UI guards only hide routes.

### 4.5 Screen → backend data mapping (starting point)

| Frontend screen | Needed data / actions | Backend source(s) | Gaps to resolve |
|---|---|---|---|
| `/` Landing | Open challenges, deadlines, teams/application counts | MS1 `GET /ms1/api/challenges`; MS2 count applications per challenge | Landing currently uses fixture counts; aggregate per-challenge counts via list calls or add backend summary |
| `/challenges` | Paged/search/filter challenge cards | MS1 `list({tag,status,minPrize,page,size})` | Backend `Page` response shape matches client normalization; verify `tag` semantics |
| `/challenges/:id` | Challenge detail, tabs, criteria, prizes, register | MS1 `get`, `criteria`, `prizes`; MS2 `POST /ms2/api/challenges/{id}/applications` | `ChallengeCreate` requires `enterpriseId`; no enterprise profile service yet. Registration body should use actual `CandidatureCreateRequest` vs contract `ApplicationCreate` |
| `/leaderboard` | Global skill-filtered ranking | MS6 `GET /ms6/api/rankings?skill=&page=&size=` | Confirm response shape (`List` vs `Page`); public access vs auth |
| `/dev` | Attention queue, active challenges, recent submissions, metrics | MS2 applications (`GET /ms2/api/applications?deposantId=`), MS3 `GET /ms3/api/submissions?challengeId=`, MS1 challenge details, MS6 reputation | No dashboard endpoint; compose client-side. Need current developer profile id mapping (`keycloakId` → developer/user id) |
| `/dev/registrations` | List registrations, withdraw | MS2 `GET /ms2/api/applications?deposantId=`; `DELETE /ms2/api/applications/{id}` (or PUT status) | Contracts lack list-my-applications and withdraw; align API |
| `/dev/teams` | Team cards, members, invitations accept/decline | MS2 `/api/teams` contract endpoints; actual only `GET /api/users/{id}/teams` | Implement MS2 team endpoints (or update contract + backend) |
| `/dev/submissions/new` | Create draft + submit repo/branch/SHA | MS3 `POST /ms3/api/submissions`; `POST /{id}/submit?commitSha=&deadline=` | Check required fields in `SubmissionCreate`; verify repo URL reachability / deadline semantics backend-side |
| `/dev/submissions/:id` | Submission detail, frozen commit, verdict, verification metrics/log/similarity | MS3 `get`, `getVerdict`; MS5 `get`, `logs`, `getSimilarity` | Queue/polling or SSE not implemented; use explicit refresh/manual reload, no fake polling claims |
| `/profile` | Editable profile, badges, metrics | MS2 user/developer endpoint; MS6 `profile(id)`, `badges(id)` | `/api/developers` missing in MS2; current-user id from `sub`; Keycloak profile edits separate |
| `/reputation/:id` | Reputation profile, badges, skills, global rank, history | MS6 `profile`, `badges`, `rankings`; MS3/MS4 history | Define id type (UUID vs numeric profile id); route `/reputation/me` currently used in nav must resolve current user |
| `/company` | Company dashboard, application queue accept/reject, my challenges | MS2 applications for owned challenges; MS1 challenges; `PUT /ms2/api/applications/{id}` status | Company identity/enterprise profile missing (MS7); no “challenges by company” filter documented — verify MS1 query support or add |
| `/company/challenges/new`, `/:id/edit` | 5-step editor: create/update draft, criteria, prizes, publish | MS1 `create`, `update`, `setCriteria`, `setPrizes`, `publish` | `enterpriseId` required; MS7 enterprise registration not implemented; tag list is fixture constant |
| `/company/monitoring` | Challenge selector, tabs for applications/submissions/jury, accept/reject | MS1 challenges; MS2 applications; MS3 submissions; MS4 jury | MS4 jury contract endpoints not implemented; need mapping to actual MS4 endpoints or backend fix |
| `/expert` | Queue of passing-verdict submissions with similarity flag | MS3 submissions/verdicts; MS5 similarity; MS4 evaluations | No queue endpoint; derive from MS3/verdict; needs expert assignment mapping |
| `/expert/review/:id` | Verification report, criteria/rubric, weighted preview, submit score, declare winners | MS3 submission/verdict; MS5 verification/similarity/summarize; MS4 rubric/evaluation/leaderboard/winners | MS4 jury/rubric contract paths missing; weighted preview local must mirror backend weights computation |
| `/expert/leaderboard` | Evaluator table + challenge winners | MS4 `GET /experts/getAll` (actual) / `getWinners`; MS6 rankings | Contract lacks GET experts; align and wire |
| `/admin` | Disputes queue, metrics, system health | MS7 litiges/enterprises (not built); MS6 profiles/events; Gateway/Actuator health | MS7 entirely missing; decide whether to implement backend or keep admin read-only against existing services |
| `/forbidden`, `/404`, `/500` | Static recovery pages | none | Already done |

## 5. Integration gotchas and risks

1. **CORS**: add Gateway `globalcors` for `http://localhost:4200` (allow common headers incl. `Authorization`, methods GET/POST/PUT/PATCH/DELETE) or add Angular `proxy.conf.json`. The Gateway currently has no CORS config.
2. **Port 8080 collision for Keycloak default**: `KEYCLOAK_CONFIG.url` defaults to `http://localhost:8080/auth` while Gateway defaults to `http://localhost:8080`. Confirm real Keycloak base URL and update defaults/runtime config.
3. **Contract drift**: decide whether to fix backend controllers to match `contracts/` (and regenerate types) or update contracts + generated clients to actual implementations. Do this first for MS2 and MS4; otherwise the frontend cannot integrate cleanly. `api.types.ts` must be regenerated, never hand-edited.
4. **MS7 missing**: company profile / `enterpriseId` and admin disputes depend on MS7 (`docs/MS7-spec.md`, port 8088). Either implement MS7 or define a minimal fallback (e.g., company-owned challenges via JWT claims) before wiring those screens.
5. **Missing team/developer endpoints in MS2**: `/api/developers` and `/api/teams` from the contract are absent; actual controllers use `/api/users` and `/api/applications`. Plan migration carefully (existing `Utilisateur`/`Equipe` entities exist).
6. **Auth enforcement incomplete**: only MS5 has optional JWT security (prod profile); Gateway and other services do not validate JWT in code. Frontend guards remain UX only until backend security is wired.
7. **Role naming**: frontend role `COMPANY` vs MS7/Keycloak `ENTERPRISE`; confirm realm roles and `roleClaimPath`.
8. **State management**: no state library; signals + services are enough. Prefer feature services or extending `api-clients` services, with `UiLoadingState`, `UiEmptyState`, `UiErrorState` per surface and cancellation/race handling. Keep destructive actions behind existing `UiDialog` confirmation pattern; never fake success on API failure.
9. **No fake state rule**: `TASK.md`/implementation notes require one state per surface and no “pending API”, “sample data”, or placeholder copy. Replace fixture data with real loading/empty/error handling rather than silently keeping fixtures on failure.
10. **Tests**: existing tests rely on fixture/render assumptions; after wiring APIs, update specs with `provideHttpClientTesting`/mocks and keep build + tests green. No browser E2E exists yet; guarded routes need Keycloak role claims or test-only auth mocking.
11. **MS4 Rabbit event/name divergence** and local stub modes (MS5 fixture sandbox/AI disabled/verdict publish disabled) mean end-to-end verification may require enabling/implementing real messaging or using backend tests/Postman. Docs and code disagree in places; trust the code for current behavior and contracts/docs for intended state.
12. **Generated client return-type assumptions**: e.g., MS6 `rankings` actual controller returns `List<RankingEntry>` though client/contract may assume a paginated shape; `ChallengePage` in `ChallengesApi.list` normalizes `content/totalElements/...` so check actual JSON. Verify each endpoint with `curl`/Postman against the running Gateway before coding UI.

## 6. Suggested order for the next session

1. Confirm scope and source of truth: decide whether this branch fixes backend endpoints to match contracts or adapts contracts/clients to backend. Note findings for MS2, MS4, MS7 in a short ADR/note.
2. Bring up a minimal backend (`scripts/start-all.sh --demo --services eureka,gateway,ms1,ms3,ms5,ms6`), fix/verify CORS, and smoke-test each Gateway endpoint with `curl` / Postman collections. Add MySQL/MS2/MS4 when needed.
3. Confirm Keycloak connection/config (`apiBaseUrl`, `keycloak.url/realm/clientId/roleClaimPath`), role naming (`COMPANY` vs `ENTERPRISE`) and how `AuthService.user().keycloakId` maps to MS2 developer/user ids.
4. Wire services screen-by-screen starting with public read-only screens (MS1 challenges → list/detail/landing, MS6 rankings → leaderboard), then guarded developer submission flow, then company/expert, then reputation/admin. Remove fixture imports from each screen as it is wired.
5. Add honest loading/empty/error states using existing `UiLoadingState`, `UiEmptyState`, `UiErrorState` and notices; keep dialogs/confirm flows; keep URL-synced tabs; respect accessibility rules.
6. Update/extend unit tests (HTTP mocks, error paths, guards) and run `npm run build` + `npx ng test --watch=false`. Optionally install Playwright Chromium for visual checks at 390/768/1440 and guarded-route E2E.

## 7. Key references

- `TASK.md` — complete redesign checklist (all phases) and UX constraints.
- `Frontend/docs/Design/implementation-notes.md` — what changed in the UI polish, fixture deviations, interaction truth table, verification record.
- `Frontend/docs/Design/DESIGN.md`, `screens.html`, `ui-primitives.md` — design source of truth.
- `docs/Document-technique.md` — platform architecture, domain models, interactions, security matrix, API catalog, data strategy.
- `docs/MS7-spec.md` — future MS7 enterprise/moderation spec.
- `docs/api-gateway.md` — Gateway routes, load balancing algorithms, circuit breaker, Swagger, Postman usage.
- `Backend/README.md` — Actuator/Swagger URLs and ports.
- `contracts/*.openapi.yaml` — frozen S4 contracts.
- `postman/collections/` — ready-made requests for Gateway and each service.
- `Frontend/arene/src/app/api-clients/` — generated API types + unused typed service clients.
- `Frontend/arene/src/app/core/` — auth, guards, interceptors, config, models, fixtures.
