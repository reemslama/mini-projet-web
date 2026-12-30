---
title: Arène — End-to-End Workflow Audit
date: 2026-12-30
tags:
  - arene
  - audit
  - workflows
  - user-journeys
status: final
---

# Workflow Audit — End-to-End User Journeys

> [!abstract] Method
> Each journey was reconstructed from the requirements baseline ([[Document-technique]] §2, §6.3; [[MS7-spec]]; [[TASK]]; E2E plan §2) and traced through the frontend, Gateway and services in the current working tree. A workflow is only marked compliant when every transition works through the intended user role and persists server-side. Isolated API endpoints do not count as completed workflows.

## Journey overview

| Journey | Intended actors | Documented outcome | Overall assessment |
|---|---|---|---|
| W1 Discover platform and browse challenges | Visitor, Developer | Public discovery → challenge detail → sign in/register | Partial — discovery routes require auth; landing fabricates fallback challenge; public claims exceed capabilities |
| W2 Create account, sign in, act in role | All roles | Keycloak signup/signin, correct role workspace, role-guarded actions | Partial — happy path sign-in works; duplicate signup resets password; ADMIN inheritance missing; social/reset broken; backend not authoritative |
| W3 Company creates and publishes challenge | Company, Admin | Enterprise profile → 5-step brief → criteria/prizes → publish → visible to developers | Partial — no enterprise profile; manual UUID; no ownership; publish works but lifecycle stops there |
| W4 Developer registers for challenge | Developer / team | Solo or team application validated, status tracked, withdrawable | Partial — solo works; team broken; local-only applied state; withdraw deletes; no real deadlines enforcement issues? challenge open check works via Feign |
| W5 Developer submits repository | Developer / team | Draft → freeze commit before deadline → verification triggered | Partial — draft/submit works but deadline/ownership/application checks bypassable; teams cannot submit; MS5 does not verify |
| W6 Automated verification and similarity | System, Developer, Expert | Sandbox tests at frozen commit → verdict/logs → similarity report/flag | Broken — verification removed in working tree; similarity only; default embedder unconfigured; verdict never produced |
| W7 Expert reviews and scores | Expert, Admin | PASS-only queue → evidence → rubric score → weighted preview → evaluation stored | Broken/partial — queue includes all; no jury; PASS rule not enforced; seeded rubric conflicts with weight rule; review page fails for IN_PROGRESS |
| W8 Leaderboard and winners | Expert / System | Ranked evaluations → close challenge → top 3 winners → notify MS1/MS6 | Broken — no UI close; winners require CLOSED; leaderboard scope inconsistent; events unconsumed; prizeAmount absent |
| W9 Reputation and badges | Developer, public, System | Outcomes → events → profile/badges/ranking → visible to developer/public | Partial — manual event only; no automatic updates; identity mismatch; rankings truncated to 20; profile page auth-only |
| W10 Company monitoring and jury setup | Company | Monitor applications/submissions; assign jury; manage rubric | Partial — read-only monitoring + accept/reject; no rubric/jury management; cross-links blocked by role guards |
| W11 Admin oversight and moderation | Admin | Manage users/enterprises, resolve disputes, monitor system health | Broken — read-only tables; MS7 absent; no moderation/health/metrics |
| W12 Developer/agent uses MCP | Developer, AI agent | Authenticated MCP tools over Gateway; docs match | Partial — read tools partly work; verification tools broken; security disabled in compose; docs wrong |
| W13 Profile and identity maintenance | Authenticated user | Edit profile, link identity, view reputation | Partial — profile edit/create works; identity by fuzzy match; reputation orphaned for demo/new users |

---

## W1 — Discover and browse challenges

**Actors:** Visitor, Developer. **Requirement source:** `.flawless-ui-ux/product.md` Audience; `Frontend/docs/design-spec/CONTRACT.md` §2; [[TASK]] Phase 4 public; E2E plan A1–A14, C1–C13.

**Expected transitions**
1. Visitor lands on `/` and sees real featured challenge/real counts, no fake data.
2. Visitor clicks Marketplace/Classement → browses `/challenges` and `/leaderboard` without account.
3. Visitor opens `/challenges/:id`, reads brief/criteria/prizes.
4. Visitor clicks Register → `/login?returnUrl=…`, signs in, returns to challenge.

**Actual transitions (evidence)**
1. `/` renders marketing landing with real API fetch for featured challenge, **but** `LandingPage.tsx` `HeroTicket` substitutes fabricated title “API de facturation multi-devises”, fabricated description and “Clôture dans 9 jours” when API returns no challenge or fails. Stats/counts are absent. CTAs route only to `/login`.
2. `App.tsx` wraps `/challenges`, `/challenges/:id`, `/leaderboard` in `<RequireAuth>`. Anonymous visitors are redirected to `/login`; public browsing is impossible.
3. Challenge list has server filters (status/tag/minPrize), page-only title filter with honest label and chips, pagination; page copy is English while landing/auth are French.
4. Detail page exists with tabs (overview/criteria/prizes) synced to `?tab=` and register panel; EQUIPE option sends no `equipeId` and fails backend validation; no server read of existing application, so `hasApplied` resets on reload; registration panel is shown to non-DEVELOPER roles too.
5. Public leaderboard only fetches first 20 rankings and paginates client-side; `/leaderboard` requires auth.
6. `/docs/mcp` is a scaffold listing tool names that do not match `McpToolService`.

**Missing/broken steps:** public access to marketplace/leaderboard; honest landing error/empty state; real proof stats; accurate MCP docs; team registration payload; persisted registration state; role-appropriate register CTA; public top-nav/auth entry is `/login` only.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## W2 — Account creation, sign-in, role workspace

**Actors:** All roles. **Sources:** [[Document-technique]] §7; `design-plan.md` §8; [[TASK]] Phase 2; E2E plan A2–A12, B1–B10; `docs/e2e/BUGS_AND_FIXES.md`.

**Expected transitions**
1. Email/password signup selects DEVELOPER or COMPANY; duplicate email/login rejected; Keycloak user + linked participant profile created; role assigned by backend.
2. Sign-in via Keycloak; user lands on workspace matching highest role; `returnUrl` honored safely.
3. Sidebar/navigation shows role-appropriate groups; ADMIN can access all role workspaces/actions; wrong role gets `/forbidden`.
4. Social login buttons either work or state “not configured” honestly; password reset works.
5. All API calls carry JWT; backend returns 401/403 per role matrix.
6. Logout clears session; protected routes require login again.

**Actual transitions (evidence)**
1. `AuthPage.tsx` collects role, calls `participantsApi.register` → MS2 `POST /api/auth/register` → `KeycloakAdminService.createUser`. It finds a Keycloak user by email **or creates one**, then always resets the password and assigns the role. `AuthController` upserts MS2 row by email. A duplicate email therefore returns 201 and **changes the existing Keycloak user's password**. MS2 has no `keycloakId`; no duplicate 409.
2. Sign-in uses Keycloak password grant (`directAccessGrantsEnabled: true`, public client) and `kc.init({token, refreshToken, idToken})`; `AuthPage` honors safe relative `returnUrl` and `workspaceHome(roles)` order ADMIN→COMPANY→EXPERT→DEVELOPER→/profile.
3. `hasRole` is `wanted.some(r => roles.includes(r))`; there is no ADMIN inheritance despite `handoff.md`/`design-plan.md` claiming ADMIN inherits all roles. Realm user `admin` has only ADMIN, so `/dev`, `/company`, `/expert` are forbidden and only `/admin` + `/profile` are reachable; `admin` has no admin management actions. Sidebar groups match only exact roles.
4. GitHub/Google buttons call `loginWithProvider` (`kc.login({idpHint})`); realm has both IdPs enabled with `clientSecret: "CHANGE_ME"`, so the flow errors instead of showing the advertised honest “not configured” note (`idpNote` state is never set). “Mot de passe oublié ?” links directly to `/realms/arene/login-actions/reset-credentials?client_id=...` without Keycloak flow invocation; no SMTP configured in realm.
5. Frontend attaches bearer when token exists; HTTP layer retries 401 once and calls forbidden hook on 403, but `onForbidden` callback in `auth.tsx` is empty (“Navigation handled at route level”) so pages do not redirect to `/forbidden` on API 403; only route guards redirect. Backend authorization only on MS3/MS4/MS5/MS8; Gateway/MS1/MS2/MS6 open.
6. Logout works via `kc.logout`. Last E2E run: 17 failed/34, including login/guard/UI auth tests due Keycloak JS init not becoming ready in Playwright; several auth defects remain in `docs/e2e/BUGS_AND_FIXES.md`.

**Missing/broken steps:** duplicate-email safety (critical), persistent keycloakId mapping, ADMIN inheritance, honest social IdP handling, working password reset, backend role enforcement, 403 navigation, live auth acceptance.

**Classification:** REQUIREMENT_MISMATCH (security) / REQUIREMENT_PARTIAL.

---

## W3 — Company publishes a challenge

**Actors:** Company, Admin. **Sources:** FR-01, FR-02, FR-08, FR-13; [[MS7-spec]]; E2E plan E1–E12.

**Expected transitions**
1. Company signs in with COMPANY role → has enterprise profile (MS7) created/managed.
2. Company opens `/company/challenges/new`, fills 5-step editor: basics → criteria → prizes → review → publish/save draft.
3. Enterprise ID is derived from authenticated enterprise profile; company sees only its own challenges.
4. Rubric/jury can be configured for the challenge (FR-08) and monitoring shows applications/submissions/jury.
5. Publish transitions DRAFT→PUBLISHED and emits `challenge.published`.

**Actual transitions (evidence)**
1. No MS7 service; `/company/challenges/new` asks user to type a free-form “Company workspace ID” (UUID) with only non-empty validation. No enterprise profile, no verification that ID exists or belongs to the user.
2. Editor implements 5 steps, validation, Save draft and Publish with confirmation; calls MS1 create/update, setCriteria, setPrizes, publish. Criteria weight input allows >0 (backend limits 0..1); UI text says higher weights count more; default new criterion weight `1` is accepted only at boundary but step increments 1. Draft save validates all steps, including empty enterpriseId.
3. Company dashboard/monitoring calls `challengesApi.list({size:50})` with no company filter; shows all challenges and all applications/evaluations for those challenges, not just the company's.
4. No UI for rubric creation or jury assignment; `MonitoringPage` jury tab only displays rubrics/experts/evaluations. MS4 security forbids COMPANY rubric creation, and no jury API exists. Admin expert creation also has no UI.
5. MS1 publish works and sets `publishedAt`, but no `challenge.published` event is emitted (only a code comment); MS2/MS5/MS7 receive nothing. After publish, UI navigates to `/challenges/:id`, where edit forms cannot update because MS1 rejects non-DRAFT. No close/cancel/delete/status UI.

**Missing/broken steps:** enterprise identity, ownership scoping, real criteria weight semantics, rubric/jury setup, publish event propagation, challenge lifecycle after publish, delete/close.

**Classification:** REQUIREMENT_MISSING / REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## W4 — Developer registers for a challenge

**Actors:** Developer, team, Company (decides). **Sources:** FR-04; §5.2; E2E plan C6–C11, D4–D6, E9.

**Expected transitions**
1. Developer opens open challenge, selects SOLO or EQUIPE; team application selects/qualifies a team.
2. Backend verifies challenge open/deadline (MS1), applicant and team membership, duplicate prevention; creates application with status `EN_ATTENTE`.
3. Company accepts/rejects application; developer sees status in registrations/dashboard.
4. Developer can withdraw while not final; application status becomes cancelled/withdrawn and record retained/auditable.

**Actual transitions (evidence)**
1. `ChallengeDetailPage` registration panel offers SOLO/EQUIPE and motivation; for EQUIPE it sends `{type:"EQUIPE", deposantId, motivation}` with **no `equipeId`**. `CandidatureService.resolveAndValidateEquipe` throws 400 `equipeId est obligatoire`. Team registration is impossible from UI.
2. Backend checks challenge open/deadline via `ChallengeClient` (Feign to MS1), deposant exists, duplicate application, motivation; works when MS1 is reachable. Backend is unauthenticated; any caller can supply any `deposantId`.
3. Company accept/reject via `PUT /ms2/api/applications/{id}` `{statut:"VALIDEE"|"REJETEE"}`; UI confirm + reload. Works; no auth/ownership: any client can change any application.
4. Withdraw UI calls `DELETE /ms2/api/applications/{id}` — hard deletes application. No `ANNULEE/WITHDRAWN` transition or history; `StatutCandidature` has no ANNULEE value although UI label map includes it.
5. `hasApplied` is component state only; after reload, developer can still register again (server returns 409 duplicate, shown as error). No API read of existing application on detail page.
6. Application registration does not emit `application.registered`; MS6/MS1 are not notified.

**Missing/broken steps:** team selection/equipeId, auth/ownership, persisted apply state, proper withdraw state, event emission, truthful CTA for non-DEVELOPER.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## W5 — Developer submits a repository

**Actors:** Developer / team. **Sources:** FR-05; §5.3; ADR-005; E2E plan D9–D17.

**Expected transitions**
1. Developer sees only challenges where their application is validated/accepted.
2. Developer enters public GitHub repo URL, branch, optional/pinned commit SHA and submits before challenge deadline.
3. Backend verifies challenge deadline/status from MS1, accepted application/applicant ownership, repo URL; creates DRAFT.
4. Developer submits draft; backend freezes commit SHA and timestamp; rejects late/invalid transitions with 409; emits `submission.submitted`.
5. Detail page shows frozen commit, verdict/verification progress, logs, similarity.

**Actual transitions (evidence)**
1. `SubmissionNewPage.loadEligibleChallenges` filters MS2 applications for status VALIDEE/VERIFIEE/GAGNANTE. Good on the client. No server-side check enforces accepted application on MS3 create.
2. Form validates GitHub URL regex, branch whitespace, commit SHA optional 7–40 hex, deadline optional ISO. It creates draft via `POST /ms3/api/submissions` with `applicantId = backendUserId`. It cannot select a team; team applications are not submittable as a team.
3. MS3 `SubmissionServiceImpl.create` calls `RemoteSubmissionValidator.validate`: disabled by default in `application.properties`; compose sets `MS3_VALIDATION_REMOTE_ENABLED=true` which checks challenge open/deadline and participant exists only — not accepted application, ownership, or team membership. `applicantId` is trusted from body; JWT subject is not checked.
4. Submit uses `POST /ms3/api/submissions/{id}/submit?commitSha=...&deadline=...`; deadline is supplied by client (optional). If omitted, `isLate(null)` is false; if future, accepted. Challenge deadline is never fetched at submit. `Submission.freezeCommit` requires non-blank SHA (so UI optional SHA description is misleading: submit with empty SHA fails server-side with IllegalArgumentException -> likely 400). Commit immutability/DRAFT-only enforced. Event goes to RabbitMQ direct queue; broker failure drops it (fire-and-forget).
5. Detail page `SubmissionDetailPage` loads MS3 submission, MS3 verdict, MS5 similarity, and logs only if `verdict.logsUrl` matches `/verifications/{id}/logs`. With current MS5, no verdict exists and nothing will produce one; user sees permanent “No verification result yet”. Manual refresh only.

**Missing/broken steps:** server-side eligibility/ownership/deadline enforcement, required commit SHA UX alignment, team submission, guaranteed event delivery, actual verification producer, logs/verdict states.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH / TECHNICAL_BLOCKER (verification absent).

---

## W6 — Automated verification and similarity

**Actors:** System, Developer (observe), Expert/Jury (consume evidence). **Sources:** FR-06, FR-07; BR-05; Document-technique §5.5; ms5-plan G-01–G-06.

**Expected transitions**
1. `submission.submitted` event consumed idempotently by MS5.
2. MS5 enriches from MS3 (repo/commit) and MS1 (criteria/test commands), queues verification, runs tests in isolated sandbox at frozen commit, produces deterministic verdict (`PASS`/`FAIL`, counts, coverage, logs), persists tenant docs.
3. MS5 PUTs verdict to MS3 and emits `verification.completed`.
4. Similarity pipeline clones repo@commit, chunks/embeds, compares within challenge via pgvector, stores report with `flagged` against threshold, emits `similarity.flagged` to MS4; never auto-rejects.
5. Developer sees verdict/logs/similarity on submission detail; expert sees evidence and flag in review; MS4/MS6 react to events.

**Actual transitions (evidence)**
1. MS3 publishes `SUBMISSION_SUBMITTED:<id>|...` directly to `submission.submitted.queue` after submit. MS5 `SubmissionSubmittedListener` is active only when `ms5.messaging.enabled=true` (prod profile true; local default false). It does not restore JWT/security context.
2. Current MS5 has no verification use case, no sandbox, no verdict persistence, no logs, no AI; `VerificationRestController` only has `/api/similarity/analyze` and `/api/similarity/{submissionId}`. The listener calls `analyzeSimilarity.analyze(...)` only. Contract was edited to 2 similarity endpoints. (HEAD previously had 6 endpoints, worker, outbox, verdict publisher, local fixture sandbox; uncommitted deletions removed them.)
3. No verdict is ever written to MS3; `Submission` stays SUBMITTED (or manually set via PUT verdict by an EXPERT/ADMIN). No `verification.completed`.
4. Similarity works in code: `AnalyzeSimilarity` fetches snapshot from MS3 (feign mode in prod; stub in local dev always returns fixed fake repo for any UUID!), clones repo, chunks, embeds, stores vectors/report. In Docker prod, `MS5_EMBEDDER=google` and `GEMINI_API_KEY` defaults to empty → `GoogleEmbeddingAdapter.embed` throws `IllegalStateException`, not handled by `GlobalExceptionHandler` (returns 500). Defaults are therefore not functional. No `similarity.flagged` event; no MS4 storage; jury UI fetches MS5 directly if available.
5. Developer detail shows no verdict/logs; similarity section may show report or “unavailable”. Expert review shows similarity if report exists. No AI summary endpoint/UI.

**Missing/broken steps:** entire verification/verdict/logs pipeline; isolated sandbox; automatic functional similarity config; flagged event to jury; graceful degradation/manual verification.

**Classification:** REQUIREMENT_MISSING (FR-06/INT-03) / REQUIREMENT_PARTIAL (FR-07) / TECHNICAL_BLOCKER.

---

## W7 — Expert reviews and scores a submission

**Actors:** Expert, Admin. **Sources:** FR-08, FR-09; §5.4; E2E plan F1–F10.

**Expected transitions**
1. Jury is constituted per challenge (FR-08); expert sees only queue for assigned/eligible challenges.
2. Queue shows PASS submissions with similarity flags; filters (needs review/flagged/mine/status).
3. Expert opens review, sees submission context, verification verdict/logs, similarity, rubric weights, weighted preview matching backend.
4. Expert scores every criterion in bounds, submits once; backend validates PASS status, rubric/challenge match, weights, bounds, duplicates, computes weighted score; scores immutable after submission.
5. Expert can view leaderboard and declare winners under business rules (closed challenge, all evaluated).

**Actual transitions (evidence)**
1. No jury endpoints/UI; `Jury` seeded only. `SecurityConfig` protects MS4 with JWT, roles EXPERT/ADMIN for evaluations/rubrics, but does not check jury membership. Any EXPERT can score any submission.
2. `ExpertQueuePage` loads all challenges PUBLISHED/IN_PROGRESS/JUDGING, all submissions for each, all evaluations/experts, and per submission fetches verdict+similarity. No PASS/verdict filter; queue includes drafts/submitted/VERIFYING/REJECTED. Filters work client-side.
3. `ReviewPage` load uses one `Promise.all` including `evaluationApi.leaderboard(challengeId)` which returns 409 unless challenge status PUBLISHED/CLOSED; for IN_PROGRESS (`Challenge 2` seeded) or JUDGING the entire review page enters error state. For PUBLISHED challenge, loads data. Verdict is null (no MS5 verdict). Rubric uses `rubrics[0]`; expert is matched by `keycloakId === user.id`; seeded experts use `expert-rim` etc., so seeded expert profile does not match a real Keycloak user (`expert` user sub is UUID) → “Expert profile required” and scoring impossible unless expert profile manually created with matching keycloakId (no UI/API accessible to non-admin via security; admin can POST /experts/add).
4. Weighted preview computes `Σ(score/maxScore × weight)` assuming weights are percentage points (sum 100) and shows `/100`. Backend requires weights sum exactly 100 and rounds to 2 decimals. Seeded rubrics sum 1.0; backend rejects them as invalid (`sum must equal 100`), and seeded evaluations were computed on a different scale (`17.4/100` from 20-scale criteria). Even with a valid 100-sum rubric, preview matches backend formula; but UI labels "Weight: X% of final score" while backend allows weights up to 100 and requires sum 100. No PASS check in backend; UI allows scoring FAIL/no-verdict submissions. Submission form validates scores locally then calls `POST /evaluations`; duplicate blocked 409; update only comment/date (scores immutable), delete available via API.
5. Review rail shows leaderboard/winners (subject to status bug), declares winners via button for any EXPERT; backend requires challenge CLOSED and all submissions evaluated, so in normal flow it always returns 409 because no UI closes challenge. Winners already seeded for challenge 1/2.

**Missing/broken steps:** jury management/enforcement, PASS-only queue/scoring, consistent rubric weights + seeded data, valid expert identity mapping, leaderboard availability during judging, challenge closure transition, AI summary, prize amounts.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH / REQUIREMENT_MISSING (FR-08).

---

## W8 — Leaderboard, winners, challenge closure

**Actors:** Expert, System, Company/Admin, MS6. **Sources:** FR-10; BR-04; §5.4, §6.2–6.3; E2E plan F7–F8, E8.

**Expected transitions**
1. Leaderboard available for challenge in judging/closed state; ranks by average weighted evaluation.
2. Expert/admin declares winners when all submissions evaluated and challenge closed; top 3 unique applicants stored with prizes.
3. `winners.declared` closes challenge in MS1 and awards MS6 badges/points.
4. Reputation/ranking updates automatically; winners visible on public/expert leaderboard.

**Actual transitions (evidence)**
1. `LeaderboardService.generateLeaderboard` requires MS1 challenge status PUBLISHED or CLOSED; rejects IN_PROGRESS/JUDGING. No challenge status transition UI; MS1 `PATCH /status` exists but no frontend call. Company cannot move PUBLISHED→IN_PROGRESS→JUDGING→CLOSED via UI.
2. `declareWinners` requires status CLOSED, all submissions evaluated, no existing winners; selects top 3 unique `applicantId`; stores Winner with `prizeAmount` null. E2E found admin token got 403 on winners (role/ownership ambiguity unresolved).
3. MS4 publishes `winner.declared` to exchange `forge.exchange` routing key `winner.declared` bound to `challenge.winner.queue`; MS1 has no AMQP dependency/consumer, MS6 has no AMQP dependency/consumer. No challenge closure, no reputation update.
4. MS6 only updates via manual `POST /api/reputation/events`; seeded ranks static; public leaderboard `/leaderboard` is auth-only and limited to 20 fetched entries. Expert leaderboard shows seeded winners only.

**Missing/broken steps:** status transitions to IN_PROGRESS/JUDGING/CLOSED, winners reachable via UI, prize amounts, event consumption, reputation update, public leaderboard availability.

**Classification:** REQUIREMENT_MISSING / REQUIREMENT_MISMATCH / REQUIREMENT_PARTIAL.

---

## W9 — Reputation, badges and public ranking

**Actors:** Developer, System, public visitor, Admin. **Sources:** FR-11; BR-06; §5.6; E2E plan C12–C13, D1, M1–M8.

**Expected transitions**
1. Verification/winners events update MS6 profile score/counters/badges idempotently.
2. Developer opens profile/reputation and sees real score, wins, passed submissions, skills, badges, rank, history.
3. Public leaderboard filters by skill and pages through all ranked developers.
4. Admin/ops can inspect profiles/events and revoke/award badges per policy.

**Actual transitions (evidence)**
1. No RabbitMQ consumer in MS6; only manual event API. Profile auto-created on first event with name `dev-<uuid8>`; no MS2 name/skill synchronization. Seed profiles use fixed UUIDs `1111…`/`2222…` unrelated to MS2 seeded user UUIDs. Demo login resolves MS2 Amira by email (random UUID) → `GET /ms6/api/developers/{random-uuid}/reputation` returns 404 → Dev dashboard shows “Reputation unavailable”, Reputation page shows “No reputation profile yet”.
2. Reputation page loads profile, badges, all rankings; shows cards/skills/badges/rankings; no event history despite API `GET /developers/{id}/events`; no `/reputation/me` route; nav only shows Reputation if `backendUserId` exists and points to that UUID.
3. Leaderboard fetches rankings without `page`/`size` → first 20 default; client paginates those; rank numbers offset by backend page but only page 0; skill filter works. Requires auth.
4. No admin UI for reputation profiles/badges/events; API endpoints open (no security).

**Missing/broken steps:** automatic event ingestion, cross-service identity alignment, badges for real outcomes, pagination, history, public access, admin management, security.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## W10 — Company monitoring and jury setup

**Actors:** Company. **Sources:** [[TASK]] Phase 4 company; E2E plan E10; FR-08.

**Expected transitions**
1. Company selects own challenge; sees applications with accept/reject; submissions with status; jury/rubrics/evaluations.
2. Company constitutes jury and defines rubric for challenge (FR-08, actor Company/Admin).
3. Accept/reject updates application status; developer sees result.

**Actual transitions (evidence)**
1. `MonitoringPage` loads first 50 challenges (all, not company-scoped), challenge selector in URL, tabs applications/submissions/jury in URL; application status filter and submission status filter. Accept/reject with confirm works.
2. Jury tab displays rubrics (criteria/weights), all experts with evaluation counts, scoped evaluations; no create/edit rubric or assign expert controls. API has rubric create (EXPERT/ADMIN only) and expert CRUD (ADMIN only), no jury API.
3. Submission rows link to `/dev/submissions/:id` and `/expert/review/:id` — Company role guard blocks both routes (`/forbidden`). So company cannot open submission detail from monitoring.
4. Application acceptance is immediate `PUT` with no restriction to pending? Button only shown EN_ATTENTE; API allows any transition. Company can see evaluation data but no company-specific filter.

**Missing/broken steps:** company scoping/ownership, rubric/jury setup, working links to details for company role, auth/ownership on accept/reject.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISSING (FR-08).

---

## W11 — Admin oversight and moderation

**Actors:** Admin. **Sources:** Document-technique actors §2.1, §7.2; FR-13/14; [[MS7-spec]]; E2E plan G1–G4.

**Expected transitions**
1. Admin accesses `/admin`; sees user/account management, enterprises, disputes queue, system health/metrics.
2. Admin suspends/reactivates enterprise accounts; opens/investigates/resolves disputes with decisions; actions audited.
3. Admin can manage experts and platform records as documented.

**Actual transitions (evidence)**
1. `AdminPage` shows warning banner “Enterprise and dispute management unavailable” and four read-only tables: first 50 challenges, all users (name/username/email/level/status/date), all applications, all rankings; plus loaded-record counts and challenge status breakdown. No system health/actuator metrics, no actions.
2. No enterprise account, suspension, dispute, moderation, audit action, user management (MS2 CRUD exists but no UI), expert administration (MS4 API exists but no UI). MS7 entirely absent.
3. Non-admin blocked at route guard; API endpoints open, so anyone could perform user/application changes directly through MS2 (no auth).
4. E2E G1 admin page load passed in earlier API/UI run subset; G2 partial failure tolerant via separate `useAsyncData` per section; G3 banner exists.

**Missing/broken steps:** all moderation/enterprise capabilities; health/metrics view; admin actions; audit; backend auth.

**Classification:** REQUIREMENT_MISSING (FR-13/FR-14) / REQUIREMENT_PARTIAL.

---

## W12 — MCP agent integration

**Actors:** Developer, AI agent, Admin. **Sources:** README; `docs/mcp/*`; `Frontend/src/features/public/McpDocsPage.tsx`; `Backend/ms8-mcp-server`.

**Expected transitions**
1. Agent connects to `/ms8/mcp` (via Gateway) with Keycloak JWT; MCP initialize/tools/list; calls tools with role rights; downstream JWT propagated.
2. `list_challenges`, `get_submission_context`, `get_verification`, `get_reputation` work; `launch_verification` gated and functional.
3. `/docs/mcp` explains accurate tool names/config/auth.

**Actual transitions (evidence)**
1. MS8 implements JSON-RPC `initialize`, `ping`, `tools/list`, `tools/call`, SSE endpoint; gateway route `/ms8/**`; compose runs MS8 with prod profile but explicitly `MS8_SECURITY_ENABLED=false`, so unauthenticated access in Docker stack contrary to “sécurisé par conception”.
2. `list_challenges` calls MS1; `get_submission_context` MS3; `get_reputation` MS6; `get_verification` calls MS5 `/api/verifications/{id}` which no longer exists; `launch_verification` disabled by default and targets removed `POST /api/verifications`. `ActionController` exposes same broken operations; `PluginManifestController`/manifest advertised.
3. `McpDocsPage` lists unrelated tool names (`get_challenge`, `get_submission`, `trigger_verification`) and calls itself scaffold; landing says MS8 “en cours d’intégration”.

**Missing/broken steps:** working verification tools, secure-by-default compose config, accurate docs, contract/experience acceptance.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## W13 — Profile and identity maintenance

**Actors:** Authenticated user. **Sources:** [[TASK]] Phase 2/4; FR-03; UI-05.

**Expected transitions**
1. User edits name/bio/GitHub/skills/level; save persists via MS2 and feedback shown.
2. Unlinked account has honest “complete profile” flow creating participant profile linked to Keycloak identity.
3. Profile changes propagate to reputation display name/rankings; reputation resolves for current user via `/reputation/me`.

**Actual transitions (evidence)**
1. `ProfilePage` shows identity from Keycloak token; if `backendUserId` present, loads MS2 user and edit form calls `PUT /api/users/{id}` with all fields; email/pseudo uniqueness enforced by MS2. No badge/metrics shown on profile.
2. If no `backendUserId`, `CreateProfileForm` calls `POST /api/users` with email/name; then `setBackendUserId` + full page reload; `AuthProvider` re-resolves by matching email/pseudo/name. No keycloakId stored. If Keycloak email differs from MS2/editing email, matching can fail or mislink another user (especially because user list is public and duplicates possible).
3. No propagation to MS6; reputation 404 until manual event/profile creation. `reputation/me` route absent; nav only shows Reputation when backendUserId exists.

**Missing/broken steps:** durable Keycloak→MS2 identity link, reputation synchronization, `/reputation/me`, badges on profile, duplicate-safe matching.

**Classification:** REQUIREMENT_PARTIAL / REQUIREMENT_MISMATCH.

---

## Cross-workflow blockers

1. **Verification pipeline missing** (current working tree) — blocks W5 completion, W6, W7 evidence, W8 eligibility, W9 automatic reputation.
2. **Challenge lifecycle cannot reach CLOSED via UI** — blocks W8 winners except via direct API PATCH.
3. **Authorization not enforced on Gateway/MS1/MS2/MS6** — invalidates trust in every workflow that claims role-restricted actions.
4. **Event chain largely absent** — challenge.published, verification.completed, similarity.flagged, winners.declared, application.registered not consumed/produced; workflows do not propagate state across services.
5. **Seed/demo inconsistency** — weights, user IDs, reputation profiles, experts cause common demo routes to hit 409/404/empty states even with healthy services.
6. **Presentation vs reality** — landing/MCP copy and “honest unavailable” banners coexist with fabricated fallback data and dead/broken buttons.

Related: [[EXECUTIVE_AUDIT]] · [[REQUIREMENTS_TRACEABILITY]] · [[MODULE_AUDIT]] · [[REQUIREMENTS_GAPS]] · [[AUDIT_COVERAGE]]
