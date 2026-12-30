---
title: Arène — Module Audit (Expected vs Actual)
date: 2026-12-30
tags:
  - arene
  - audit
  - modules
  - requirements
status: final
---

# Module Audit — Expected vs Actual

> [!info] Scope
> Every application module, shared platform component and frontend workspace was inspected against the requirements baseline in [[Document-technique]], [[MS7-spec]], `contracts/`, [[TASK]], `design.md`, `.flawless-ui-ux/product.md`, `docs/ms5-plan.md`, and the E2E plan. This is a requirements/product audit; code style and refactoring are out of scope. No implementation files were modified. The working tree includes uncommitted MS5 removals documented below.

## 1. Platform infrastructure — API Gateway, Eureka, Docker, K8s

**Intended actors:** all actors and operators.
**Documented expectation:** single entry point `/msN/api/**`; Eureka replicated pair; JWT validated at Gateway and revalidated per service; 2 instances with load balancing; Docker Compose full stack; unified Swagger; documented runtime topology.

| Expected | Actual evidence | Assessment |
|---|---|---|
| Gateway validates JWT before routing | `Backend/api-gateway/pom.xml` has no security dependency; `application.properties` routes `/ms1/**`…`/ms6/**` and `/ms8/**` with no auth filter | Missing requirement (FR-12/NFR-01) |
| Each service revalidates JWT | Only MS3, MS4, MS5, MS8 have resource-server security. MS1, MS2, MS6 have no Spring Security dependency; MS5 security disabled by default locally, enabled in prod profile; MS8 compose sets `MS8_SECURITY_ENABLED=false` | Partial/mismatch |
| CORS / same-origin proxy | Gateway CORS allows localhost:4200/3000/14200; frontend Bun server proxies `/ms1`–`/ms6`, `/ms8`, `/api` to Gateway | Implemented (INT-01) |
| Gateway routes all documented services | `/ms7/**` route absent; `/ms8/**` present. MS7 service absent | Missing (MS7) |
| Eureka pair and load balancing | `Backend/eureka-server`, two peers in compose; MS1 header hash (optional `X-Route-Key`), MS2 random, MS3–MS6 round robin, MS6 circuit breaker fallback; Swagger portal configured | Partial — config present; compose only runs single MS1/MS2/MS6 unless `lb` profile; stateful in-memory instances would diverge if scaled |
| Single entry point / proxy | Frontend only calls same-origin `/ms*`; proxy target `api-gateway:8080` in production and `localhost:18080` in dev | Implemented (INT-01) |
| Docker Compose full stack | Compose has keycloak, rabbitmq, DBs, eureka1/2, MS3/MS4/MS5 ×2, MS1/MS2/MS6 ×1(+lb), MS8, gateway, frontend. No MS7. MS5 container now only similarity but retains V1/V3 verification tables and `MS5_EMBEDDER=google` with empty `GEMINI_API_KEY` default | Partial — MS7 missing; default MS5 embedder misconfigured |
| K8s deployment | `k8s/base` + overlays exist; keycloak realm import not wired in-cluster; README says DB replicas are demo-level, ephemeral no PVC; MS5 prod security etc. | Partial — not part of primary requirements, operational risk (NFR-07/08) |
| Observability | Actuator health/info/metrics on services; Gateway `health,info,metrics,circuitbreakers`; MS2 exposes `env,beans,mappings` with detailed health; Swagger unified | Implemented with security caveat (NFR-01/NFR-10) |
| Documentation of topology | README still describes Angular frontend and older resource numbers; Document-technique says Angular 21 and 46 endpoints | Mismatch (NFR-11) |

> [!warning] Critical infrastructure finding
> The Gateway is a routing layer only, not an authorization boundary. MS1, MS2 and MS6 expose all endpoints anonymously. This contradicts FR-12 and the Document-technique §7.2 role matrix and makes the frontend role guards cosmetic.

## 2. MS1 · Challenges

**Actors:** Company, Admin, Developer (read), Expert (context), MS2/MS4/MS5 (read).
**Expected:** publish/edit/close challenge; criteria with test commands; prizes top 3; lifecycle; enterprise validation; events.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Challenge CRUD + publish | Draft create, DRAFT-only update, publish, delete, status transitions | Controller/service implement list/get/create/update/delete/publish/PATCH status; `update` DRAFT-only; title ≤140; required fields via Bean Validation | Partial — no status transition validation; PATCH allows any status; no ownership/auth; no UI for delete/close/status; enterpriseId immutable on update |
| Criteria | Criteria description/weight/test command; weight 0..1; used by MS5 | GET/PUT endpoints, weight 0..1 enforced; seeded criteria fractions; editor allows >1 and describes weights misleadingly; no MS5 consumer | Partial / mismatch |
| Prizes | Top 3 ranks 1..3, amount/currency | GET/PUT endpoints enforce rank 1..3; seeded prizes; editor validates amount >0/currency | Implemented API/UI, but no payout (Won't) and no `prizeAmount` population in winners |
| Lifecycle | DRAFT→PUBLISHED→IN_PROGRESS→JUDGING→CLOSED/CANCELLED; close triggers submissions/reputation | Enum and PATCH exist; no automatic transitions; no `challenge.published` event (only comment); no close from UI; MS4 requires CLOSED for winners | Partial / mismatch |
| Enterprise linkage | enterpriseId references MS7 enterprise, validated; company sees only own challenges | Free-text UUID in editor; no MS7 validation; list has no enterprise filter; company pages show all challenges | Missing dependency (FR-13) + mismatch |
| Events | Publish `challenge.published` | Not implemented; pom lacks AMQP | Missing (INT-06) |
| Security | Company/Admin write; authenticated read | No SecurityConfig/dependency; E2E confirms anonymous create returns 201 | Missing (NFR-01) |
| Persistence/replicas | Shared durable data if multiple instances | H2 in-memory per instance; two optional instances have independent seeded data | Mismatch (NFR-08) |

## 3. MS2 · Participants

**Actors:** Developer, Company, Admin.
**Expected:** developer profile keyed by Keycloak, teams and members/invitations, applications with business rules and statuses, self-service registration, PII protection.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Developer profile | Idempotent profile on `keycloakId`; skills/name/links | `Utilisateur` CRUD, unique email/pseudo only; no keycloakId; profile UI creates/updates; identity matched by email/pseudo/name from full public user list | Partial / mismatch |
| Teams | Create team, manage members/invitations, view teams | Entities + `GET /api/users/{id}/teams`; no team create/update/invite endpoints/UI; TeamsPage explicitly says creation unavailable | Missing (FR-03), baseline conflict |
| Applications | Apply solo/team, duplicate and membership validation, open challenge/deadline via MS1 Feign | `CandidatureService` checks challenge open/deadline via Feign, duplicate, team membership, no future date; `PUT` allows arbitrary status; `DELETE` hard-deletes | Partial — UI team apply omits `equipeId` causing 400; withdraw deletes instead of `ANNULEE`/WITHDRAWN; no auth/ownership; any user can change any application status |
| Self-service registration | Create Keycloak user + profile once; duplicate rejected; role assigned | `AuthController` + `KeycloakAdminService` create user, reset password, assign realm role, upsert MS2 row by email; duplicate email accepted (201) and resets existing Keycloak password | Mismatch / critical defect (BR-02, INT-11) |
| Keycloak linkage | keycloakId stored/replicated | No keycloakId column; matching by email/pseudo/name; editing email can break link | Missing (FR-03/UI-05) |
| Seed/demo identity | Demo user maps to seeded participant/reputation | `DataInitializer` generates random UUIDs for fixed-name users; MS6 seeds fixed UUIDs (e.g. `2222…`), so demo/reputation profiles do not match | Mismatch (FR-11) |
| Security/privacy | Auth for profiles/applications; PII minimized | No security dependency; `GET /api/users` anonymously returns email, phone, country, city, status to any client; admin/teams UI renders emails | Missing / privacy risk (NFR-01, NFR-03) |
| Events | `application.registered` emitted | No RabbitMQ dependency/producer | Missing (INT-07) |

## 4. MS3 · Soumissions

**Actors:** Developer/team, MS5 internal, MS4 read, Admin.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Create submission | Validate challenge open/deadline via MS1 and candidate via MS2; DRAFT | Create endpoint; `RemoteSubmissionValidator` exists but `ms3.validation.remote.enabled=false` in default properties, `true` in compose (checks challenge open + participant exists only); no accepted-application/ownership/team check | Partial / mismatch |
| Submit & freeze commit | Frozen immutable commit; challenge deadline enforced from MS1; 409 if late | `Submission.submit(commitSha, deadline)` freezes commit, rejects non-DRAFT; deadline is optional query param supplied by client; UI can omit it or pass future date; no MS1 deadline lookup at submit | Partial / mismatch (BR-03) |
| Status lifecycle | DRAFT→SUBMITTED→VERIFYING→PASSED/REJECTED/WITHDRAWN; withdraw operation | Entity supports transitions; `withdraw` service method exists but no REST endpoint; `withdrawDraftsByChallenge` via AMQP close command; verdict sets PASSED/REJECTED | Partial |
| Verdict storage | MS5 internal PUT verdict; `passed+failed=total`; conflict rules; logs URL; test results | PUT/GET verdict implemented with sum invariant, idempotent-ish check, status update; `testResults` always null from API; `PUT` allowed to EXPERT/ADMIN as well as service role; no producer currently writes verdicts | Partial — depends on removed MS5 |
| Sync features | Feign eligibility, applicant profile, enriched context | Implemented endpoints and Feign clients with error mapping (`404/409/502/503`) | Partial — remote disabled by default; security config requires JWT; compose enables validation |
| Async features | Created event, submitted event, close command; JWT propagation | Fire-and-forget RabbitTemplate to direct queues; created/submitted/close queues; JWT header attached; broker failure logged and event dropped (no retry/outbox) | Partial (NFR-05) |
| Security/ownership | DEVELOPER creates/submits own application; COMPANY cannot submit | `SecurityConfig` requires JWT, allows DEVELOPER/ADMIN to POST submissions and GET submissions; no check that JWT subject owns `applicantId`; COMPANY cannot submit (good); no service-account mapping for MS5 now that MS5 verdict publisher removed | Partial |
| Base docs/contracts | 6 frozen endpoints; additional sync/async workshop endpoints | Current controller has contract endpoints + eligibility/profile/context/close; contract still only 6 paths; client aligned | Implemented for paths (workshop extras outside contract) |

## 5. MS4 · Évaluation

**Actors:** Company/Admin (jury/rubric), Expert (scoring), System (leaderboard/winners), MS4→MS1/MS3 sync, MS4→MS6/MS1 events.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Experts | CRUD experts; expert linked to Keycloak identity | `/experts/add|getAll|{id}|update|delete` implemented; `Expert` has `keycloakId` string; seed uses non-Keycloak IDs (`expert-rim`); no UI to create/manage experts; only ADMIN can write via security | Partial |
| Jury | Constitute jury per challenge, add members, membership/quorum checks | `Jury` entity/repo exists and seeded; no controller/service/API/UI; not used in evaluation authorization | Missing (FR-08) |
| Rubric | One rubric per challenge, criteria weights sum 100, labels/maxScore; company/admin creates | `RubricService.addRubric` validates challenge DRAFT/PUBLISHED, one rubric/challenge, criteria non-empty, weights 0–100 sum 100; seeded rubrics use weights 0.35+0.30+... = 1.0, inconsistent; security only EXPERT/ADMIN (not COMPANY); no UI to create rubric | Partial / mismatch (BR-04) |
| Evaluation | Only PASS submissions; expert/rubric/submission consistency; duplicate prevention; weighted score; comment; immutable scores | `EvaluationService` checks submission exists via MS3, expert/rubric exist, rubric.challengeId matches, duplicate expert+submission, future date, criteria count/labels/duplicates/bounds, **requires weights sum 100**, computes weighted score. No PASS/verdict check. No jury membership check. Update only changes comment/date; delete allowed. UI allows scoring non-PASS and shows “scores cannot be edited”. Seeded rubric incompatibility makes scoring seeded challenges return 409. | Partial / critical mismatch |
| Weighted preview | Preview matches backend weighted calculation | UI computes `Σ(score/maxScore × weight)` and labels `/100` assuming weights sum 100; backend uses same formula but requires sum 100; seeded scores assume 0–1×20; inconsistent | Mismatch (FR-09) |
| Leaderboard | Ordered average scores for challenge; available during judging | `generateLeaderboard` only allows challenge status PUBLISHED or CLOSED, averages evaluations, sorts/ranks; Review page calls leaderboard unguarded → whole page errors for IN_PROGRESS/JUDGING challenges; docs expect JUDGING | Partial / mismatch |
| Winners | Top 3 unique applicants, challenge CLOSED, all submissions evaluated, once only, prize amounts, event | Implements CLOSED check, duplicate check 409, all-evaluated check, empty submissions conflict, dedupe applicants, top 3 persistence; no `prizeAmount` set; no MS1 close UI/transition so unreachable in normal UI; emits `winner.declared` to queue with no consumer; test admin got 403 in E2E | Partial / critical workflow gap |
| Events | Consume `verification.completed`/`similarity.flagged`, publish evaluation/winners; documented names | Consumer listens `evaluation.submission.queue` for `submission.eligible` (MS3 never produces this key); producer publishes `evaluation.completed` and `winner.declared` on `forge.exchange`; no MS6/MS1 consumers; event names differ from docs; DB task created only if event received | Partial / missing integration |
| Security | Role matrix: Company/Admin rubric/jury, Expert scoring, Admin experts | `SecurityConfig`: experts GET EXPERT/ADMIN, experts write ADMIN; evaluations/rubrics EXPERT/ADMIN; leaderboard/winners GET EXPERT/ADMIN/DEVELOPER/ENTERPRISE/COMPANY. Missing COMPANY rubric creation (FR-08), missing Object-level ownership/jury checks, uses `ENTERPRISE` role not present in realm (realm has COMPANY) | Partial / mismatch |

## 6. MS5 · Vérification / Similarité

**Actors:** System (verification), Developer (view own), Expert/Jury (evidence), Admin.

> [!danger] Current working tree has been reduced to similarity-only
> Uncommitted deletions remove `VerificationRestController` verifications/logs/AI endpoints, `VerificationWorker`, `LaunchVerification`, `QueryVerification`, `SummarizeWithAI`, `Outbox*`, `RestClientVerdictPublisher`, `Verification*` persistence, sandbox adapters, tests, and the V3 outbox migration. `contracts/ms5-verification.openapi.yaml` and `docs/contracts/ms5-verification.openapi.yaml` were also changed from 6 paths to 2 similarity paths. HEAD still contains the earlier 6-endpoint implementation. All prior evidence (`docs/verdict-e2e.md`, `docs/evidence/e2e-soumission-verification.txt`, `docs/dossier/partie3`) describes the earlier state and is no longer true of the working tree.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Verification launch/query/logs | 6 contract endpoints; sandbox at frozen commit; verdict determinism; logs redacted; async worker/outbox | Current code exposes only `/api/similarity/analyze` and `/api/similarity/{submissionId}`; no verification entity/endpoints; `SubmissionSubmittedListener` only analyzes similarity; V1 schema still creates unused verifications/test_results/ai tables; V3 inserts demo verification rows into unused tables | Missing (FR-06, INT-03, NFR-14) |
| Similarity | Clone repo@commit, chunk, embeddings, pgvector top-K, exact hash boost, threshold flag, report | `AnalyzeSimilarity` + `GitRepoSourceAdapter` + `SimilarityStoreImpl` + embedders. Default local `local-hash`; compose default `google` with empty `GEMINI_API_KEY` → `IllegalStateException` not handled by `GlobalExceptionHandler` (500) | Partial (FR-07/BR-05) |
| Automatic trigger | `submission.submitted` queue triggers analysis | Listener conditional on `ms5.messaging.enabled` (default false, prod true) invokes similarity only; no verification; no retry/DLQ; failure only logged | Partial/mismatch |
| AI summary | Optional `POST /api/ai/summarize` returning summary or 503 | Endpoint and `AiPort` deleted; UI has `summarize` client method for removed endpoint | Missing (Could requirement; part of contract) |
| Security | Prod JWT issuer/JWK, role matrix, service token propagation, log redaction | `SecurityConfig` supports open local and secured prod for similarity endpoints; `FeignSecurityConfig`/`KeycloakTokenProvider` exist; `SubmissionSubmittedListener` does not restore JWT (unlike HEAD version) and no service token used for similarity? Feign client uses KeycloakTokenProvider likely; check `FeignSecurityConfig` maybe propagates token; current listener has no SecurityContext so service account path exists | Partial |
| Outbox/idempotence | Transactional outbox, processed_messages, retry | Files deleted; `processed_messages` table unused; no idempotence beyond delete/insert embeddings | Missing (NFR-05) |
| Frontend alignment | Client matches contract; verdict/logs/AI states honest | `Frontend/src/api-clients/ms5-verification/index.ts` and `api.types.ts` still generated from old 6-endpoint contract; main UI only calls `getSimilarity`; `SubmissionDetailPage` expects verdict/logs that can never arrive | Mismatch (UI-03) |

## 7. MS6 · Réputation

**Actors:** System (event ingestion), Developer (own profile), public/authenticated readers, Admin.

| Requirement | Expected | Actual | Status |
|---|---|---|---|
| Profiles | Developer profile keyed by MS2/Keycloak-linked ID, displayName/skills/score/counters | Profile CRUD + `GET /developers/{uuid}/reputation`, `badges`; profile ID numeric Long separate from UUID; seed UUIDs mismatch MS2 generated IDs; no MS2 name replication except seed | Partial / mismatch |
| Event ingestion | Consume `winners.declared` and `verification.completed` idempotently; aggregate score/badges | Manual `POST /api/reputation/events`; unique constraint `(type, developerId, challengeId)`; `BadgeRules` awards FIRST_PASS/FIRST_WIN/RISING_STAR/LEGEND; no RabbitMQ dependency/consumer; no service security (events can be posted anonymously) | Partial (FR-11/INT-05) |
| Rankings | Skill filter, pagination, consistent ranks | Controller returns `List<RankingEntry>` with page/size; ranks offset-based; frontend requests without page/size and paginates first 20 client-side; no total count returned | Partial / mismatch |
| Badges | Awarded from outcomes; profile badges list; award/revoke endpoints | Implemented API and UI list; automated badges only on event ingestion; manual badge endpoints exist but no admin UI | Partial |
| Persistence/scaling | Durable data across restart / replicas | H2 in-memory `create-drop`; single instance in compose; all data lost on restart | Missing (NFR-08) |
| Security | Authenticated reads, internal event writes/admin management | No SecurityConfig/dependency; all endpoints open | Missing (NFR-01) |

## 8. MS7 · Espace Entreprise & Modération

**Actors:** Company/Enterprise, Admin, all roles for disputes.
**Expected:** enterprise account profile (FR-13 Must), suspension, disputes (FR-14 Should), 7 endpoints, outbox events, JWT/role enforcement, Compose service/healthcheck, admin UI.

| Expected | Actual | Assessment |
|---|---|---|
| `Backend/ms7-comptes-moderation` service | No directory/module; `Backend/` has gateway, eureka, ms1, ms2, ms4, ms5, ms6, ms8, soumission | Missing |
| 7 endpoints under `/ms7/api` | No controller, DTO, entity, migration, contract file, gateway route | Missing |
| Enterprise identity linked to challenges | `ChallengeEditorPage` free-text workspace UUID; no enterprise lookup/profile | Missing |
| Dispute lifecycle/moderation UI | Admin page read-only banner “unavailable”; no create/list/resolve | Missing |
| Events/outbox | None | Missing |
| Compose/healthcheck/Eureka | None | Missing |
| Acceptance criteria [[MS7-spec]] §10 | All unchecked/unverifiable | Missing |

> [!note] Conflicting baseline
> `.flawless-ui-ux/product.md` and `design.md` explicitly state MS7 enterprises/disputes are “unavailable by design” and instruct an honest unavailable state. That contradicts [[Document-technique]] (FR-13 **Must**, 46 endpoints, ADR-010) and [[MS7-spec]]. The UI does show an honest warning, which satisfies the later product-context instruction, but the platform does **not** satisfy the formal Document-technique/MS7 baseline. This must be resolved as a requirements decision, not silently treated as compliance. See [[REQUIREMENTS_GAPS]].

## 9. MS8 · MCP Server

**Actors:** Developers, AI agents, admins/operators.
**Expected (per README/landing/docs/mcp):** MCP JSON-RPC/SSE server over Gateway `/ms8/mcp`, Keycloak auth, read tools and gated mutating tool, plugin manifest/actions, accurate docs.

| Expected | Actual | Status |
|---|---|---|
| MCP protocol | `McpController` supports initialize/ping/tools/list/tools/call, SSE skeleton; `PluginManifestController`; `/actions` facade; Gateway `/ms8/**`; Compose service | Partial — skeleton works but SSE heartbeat TODO; no resources/prompts |
| Tools | `list_challenges`, `get_submission_context`, `get_verification`, `get_reputation`; gated `launch_verification` | `get_verification` and `launch_verification` call MS5 `/api/verifications/...` endpoints removed in current working tree → broken; `launch` disabled by default in compose; tool schemas use UUID strings |
| Security | JWT validation in prod; user JWT propagated downstream | `SecurityConfig` implemented; compose sets `SPRING_PROFILES_ACTIVE=prod` but overrides `MS8_SECURITY_ENABLED=false`, so MCP/actions are anonymous in the docker stack; README/landing claim “sécurisé par conception / droits par rôle” | Partial / mismatch |
| Docs | `/docs/mcp` accurate tools/config/examples | `McpDocsPage` is a scaffold with indicative/wrong tool names (`get_challenge`, `get_submission`, `trigger_verification`); paragraph claims Keycloak auth/role rights; no real config examples | Mismatch (UI-13) |
| Downstream Feign | MS1/MS3/MS5/MS6 clients | Present; user-token propagation via `FeignSecurityConfig`; depends on MS1/MS3/MS5/MS6 availability and JWT; verification client broken due MS5 removal | Partial |

## 10. Frontend — shared shell, data layer, auth, design system

**Actors:** all roles.

| Expected | Actual | Status |
|---|---|---|
| One data layer with honest loading/empty/error/retry | `core/api/http.ts` normalizes errors, bearer token, single 401 refresh retry, AbortSignal, 403 hook; `view-state.ts` `useAsyncData`/`useAction`; `StateView` widely used | Implemented/Partial — see UI-02 exceptions (Landing fake fallback, Review Promise.all) |
| Auth per Keycloak + roles | Password-grant login, `check-sso` init with anonymous fallback, signup via MS2, logout, guards with returnUrl; ADMIN inheritance not implemented; social buttons call IdPs with invalid secrets; password reset link direct to Keycloak action | Partial (UI-04) |
| Identity mapping | `resolveBackendUser` calls public `participantsApi.listUsers()` and matches email/pseudo/name on client; `backendUserId` stored in memory only; no keycloakId; potential mislink/duplicate | Partial/mismatch (FR-03/UI-05) |
| Role-aware navigation | Sidebar groups by role; search box; primary action; public nav; mobile behavior CSS-driven | Partial — `RequireAuth` blocks `/challenges` and `/leaderboard`; no theme toggle; ADMIN-only user no dev/company/expert nav (consistent with missing inheritance) |
| Design system requirements | `design.md`/product record require Astryx Neutral + Neo Violet + light/dark/system, semantic tokens, no inline styles/hex; current `Frontend/docs/design-spec/CONTRACT.md` says Canva CSS hand-rolled; code uses `arena.css`, inline styles on landing/auth/MCP, hex SVG fills, no dark mode | Mismatch / baseline contradiction (UI-09/UI-10/NFR-11) |
| Responsive/a11y | Design requires 390/768/1440 checks, focus rings, reduced motion, no text <12px; CSS includes media rules/prefers-reduced-motion; no automated/manual evidence; live E2E UI failures | Unvalidated/Partial (UI-10/UI-11/NFR-12) |
| Tests/build | `bun check` 0 errors in 51 files; `bun test` 31 pass in 2 files (http/identity); `bun run build` success | Implemented for these gates; coverage narrow; design-plan claimed 31 tests across more files but actual suite is 2 files |
| Contracts | Generated OpenAPI types for MS1–MS6; MS5 types stale vs reduced contract; no generated clients for MS7 | Partial (UI-03) |

## 11. Frontend screens by workspace

### 11.1 Public screens

| Screen | Expected | Actual | Status |
|---|---|---|---|
| `/` Landing | Explain value, real featured challenge/stats, CTAs to browse/create, no fabricated data, accurate MCP section | Marketing hero/featured ticket, how-it-works, audiences, verification, MCP section, band; hero ticket falls back to fabricated title/description/deadline when no challenge/error; no real stats; CTAs all `/login`; MCP says integration in progress; ticker static skills | Partial/mismatch (UI-01/UI-06) |
| `/login` AuthPage | Sign-in/sign-up tabs, validation, honest social “not configured”, password reset, role picker, no account hijack | Tabs, validation, role picker DEVELOPER/COMPANY (sent to register, stored in sessionStorage), password grant sign-in, signup calls `/ms2/api/auth/register` then password grant; GitHub/Google buttons attempt IdP login (placeholder secret) with no not-configured note; forgot-password link raw Keycloak reset endpoint; no terms links; `idpNote` dead state | Partial/mismatch |
| `/challenges` | Public browse/filter/paginate real challenges; clear search semantics | Requires auth; server filters status/tag/minPrize, page params; search explicitly “Filter this page” with chips/clear; table layout; English copy; create button only COMPANY | Partial (UI-06) |
| `/challenges/:id` | Public detail, brief/criteria/prizes, register action with validation and state from API | Requires auth; loads challenge+criteria+prizes in parallel; tabs URL-synced; register panel checks challenge open, login, linked profile; type selector SOLO/EQUIPE but EQUIPE sends no equipeId; `hasApplied` local only; no role restriction for register button (COMPANY/EXPERT can see/submit, backend may reject/accept); English copy | Partial / mismatch |
| `/leaderboard` | Public skill-filtered rankings with real pagination | Requires auth; fetches first 20 rankings only, client pagination; podium only if ranks 1–3 present in first page; no total count; English copy | Partial (UI-06/FR-11) |
| `/docs/mcp` | Accurate MCP docs | Scaffold banner, indicative tools not matching MS8, config points to gateway `/ms8/mcp`; no actual auth setup | Partial (UI-13) |

### 11.2 Developer workspace

| Screen | Expected | Actual | Status |
|---|---|---|---|
| `/dev` Dashboard | Attention queue, active challenges, recent submissions/metrics from real APIs; honest unlinked state | Loads applications, challenges, reputation, submissions for one accepted/first challenge; metrics cards; warnings for partial failures; no attention queue per se; "Submissions shown" count only one challenge; English copy; depends on backendUserId | Partial |
| `/dev/registrations` | List own applications, withdraw with confirm, server state update | Filters by `deposantId`, challenge titles joined from first 100 challenges, withdraw calls DELETE with confirm then reload; canWithdraw statuses exclude GAGNANTE/REJETEE; delete removes row instead of withdrawn status; challenge title falls back to UUID | Partial/BR-02 |
| `/dev/teams` | List/create teams, members, invitations accept/decline | Lists teams from `GET /users/{id}/teams` with members table; info banner says team creation/invitations unavailable; no actions | Partial/missing (FR-03) |
| `/dev/submissions/new` | Select validated challenge, repo/branch/SHA validation, create draft, confirm freeze, navigate only after success | Loads eligible apps with VALIDEE/VERIFIEE/GAGNANTE; GitHub URL regex, branch validation, optional SHA/deadline validation; create draft then confirm submit; server errors shown; no team target; deadline optional and client-supplied; no check repo exists; English copy | Partial (FR-05) |
| `/dev/submissions/:id` | Frozen commit, verdict, verification metrics/logs, similarity, refresh | Loads submission, verdict, similarity, logs if verdict.logsUrl matches MS5 path; copy SHA; manual refresh; with current MS5 no verdict/logs ever; similarity may 404 shown as unavailable; English copy | Partial — core verification missing |

### 11.3 Company workspace

| Screen | Expected | Actual | Status |
|---|---|---|---|
| `/company` Dashboard | Own challenges, applications to decide, metrics from real data | Loads first 50 challenges (all), all applications filtered to those challenge IDs, all evaluations; counts; accept/reject pending with confirm; no ownership or enterprise scoping; English copy | Partial (FR-01/UI-07) |
| `/company/challenges/new` & `/:id/edit` | 5-step editor: basics/criteria/prizes/review/publish; draft save; criteria weights; enterprise from company account | 5 steps, validation, draft save, publish confirm; derives `enterpriseId` from manual text field; criteria weight UI allows >1 and mislabels; no delete/close; no rubric/jury; edit only loadable for any challenge; English copy | Partial (FR-01/02/13) |
| `/company/monitoring` | Challenge selector, applications/submissions/jury tabs URL-synced, accept/reject | Selector from first 50 challenges; tabs URL-synced, status filters; accept/reject with confirm; submissions view links to `/dev/submissions/:id` and `/expert/review/:id` for company role (route guards block access); jury tab read-only rubrics/experts/evaluations; no rubric/jury assignment; no challenge ownership | Partial (FR-08/UI-07) |

### 11.4 Expert workspace

| Screen | Expected | Actual | Status |
|---|---|---|---|
| `/expert` Queue | Queue of PASS submissions with similarity flags; filters all/flagged/mine/needs review | Loads all submissions for challenges PUBLISHED/IN_PROGRESS/JUDGING (no PASS/verdict filter), N+1 calls verdict+similarity per submission; fetches all evals/experts; filters client-side; flags based on similarity; “my review” based on Keycloak sub/expert match; no jury restriction | Partial/mismatch (FR-09) |
| `/expert/review/:id` | Verification evidence, rubric weights, weighted preview matching backend, score submit, declare winners | Loads submission+verdict+similarity+challenge+rubrics+all evals+experts+leaderboard+winners in one `Promise.all`; leaderboard 409 for IN_PROGRESS makes whole page fail; rubric uses first; expert lookup by keycloakId; score form validates bounds, preview formula inconsistent with seeded scores; no PASS verdict gate; no jury gate; “scores cannot be edited”; declare winners button shown to any expert, requires CLOSED (unreachable via UI); no AI summary; logs link only | Partial — broken for common states |
| `/expert/leaderboard` | Evaluator table, challenge scores/winners, reputation rankings | Tabs Evaluators/Scores/Winners with challenge selector from first 50; calls leaderboard+experts+winners; reputation skill filter; English copy; no create expert/rubric | Partial |

### 11.5 Account, admin, system

| Screen | Expected | Actual | Status |
|---|---|---|---|
| `/profile` | Editable profile/badges/metrics from MS2+MS6, unlinked create state | Account info from token; if `backendUserId` exists edit MS2 profile; if not, create MS2 profile form (no Keycloak link field); no MS6 badges/metrics shown; after create reloads page; mixed FR/EN copy; no avatar/badges | Partial (UI-05) |
| `/reputation/:id` | Profile, badges, skills, rank, history, own via `/reputation/me` | UUID route param; loads profile+badges+all rankings; skill filter re-fetches rankings; shows score/rank/challenges won/passed/badges/rankings; no `/reputation/me` route (nav uses backendUserId if present, hides Reputation if unlinked); no history; 404 shows empty state | Partial (FR-11/UI-05) |
| `/admin` | Disputes, users, system health/metrics from MS7/MS6/Gateway; honest MS7 scope notice | Warning banner “Enterprise and dispute management unavailable”; reads first 50 challenges, all users, all applications, all rankings; read-only tables and counts; no system health/actuator, no moderation actions, no enterprise management | Partial/missing (FR-14/UI-07) |
| `/forbidden`, `/500`, `*` | Working recovery pages, consistent titles | Error pages with recovery links; `/500` exists; route titles via breadcrumb; document title fixed `Arène`? `index.html` title likely static, not explicit per-page | Implemented for recovery UX |

## 12. Cross-module requirement observations

1. **The platform’s value proposition is the verification → expert → reputation chain, and that chain is not integrated end-to-end.** Challenge/application/submission CRUD work in isolation; MS5 verification is removed in the working tree; events that should drive MS4/MS6/MS1 are absent; winners cannot be declared through the UI because challenge closure is missing and MS4 rejects non-CLOSED challenges.
2. **Authorization is uneven and inconsistent across services.** Only four of eight runtime services enforce JWT; the Gateway does not; the role matrix cannot be enforced.
3. **Multiple “frozen” artifacts have drifted.** Contracts, docs, generated clients, seed data, and runtime behavior disagree on endpoints, weights, statuses, IDs, and event names.
4. **Demo/seed data does not form a coherent cross-service dataset.** MS2 generates random UUIDs; MS6 uses fixed UUIDs; MS4 rubrics use fractional weights while the service requires sum 100; MS1 seeded criteria use fractional weights. Demo flows therefore hit 404/409/empty-state paths even when services are running.

Related: [[EXECUTIVE_AUDIT]] · [[REQUIREMENTS_TRACEABILITY]] · [[WORKFLOW_AUDIT]] · [[REQUIREMENTS_GAPS]] · [[AUDIT_COVERAGE]]
