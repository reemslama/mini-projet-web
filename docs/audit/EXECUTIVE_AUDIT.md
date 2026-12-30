---
title: Arène — Executive Audit
date: 2026-12-30
tags:
  - arene
  - audit
  - executive
  - conformance
status: final
audit_result: FAIL — critical requirements gaps
---

# Executive Audit — Platform Requirements Conformance

> [!failure] Overall verdict
> **The platform does not yet fulfill its intended purpose.** Arène is intended to be a competitive engineering marketplace where a company publishes a verified challenge, developers submit a frozen repository, an automated sandbox produces a deterministic verdict, a jury scores passing work, winners are declared, and reputation is derived from those outcomes. The current implementation has a substantial React frontend and several working CRUD/API slices, but the **core end-to-end value chain is broken or absent**, the **authorization model is not enforced platform-wide**, and the **business rules around evaluation, challenge lifecycle and events are inconsistent**.
>
> The latest recorded E2E gate is **not a product pass** (17 failed / 34 tests). Frontend typecheck, unit tests and build pass, but those cover only a small HTTP/identity slice (31 tests in 2 files).

## 1. Requirements-compliance assessment (summary)

- Requirements traced: **65** across functional, business-rule, UI, non-functional, integration and acceptance categories.
- Status in current working tree: **5 Implemented · 41 Partial · 15 Missing · 4 Unclear**.
- Only a small set of requirements is fully evidenced: no service-side password storage, same-origin Gateway proxy, destructive-action confirmations, observability/Swagger baseline, and code-level MS4→MS1/MS3 Feign sync.
- **No core end-to-end workflow** (W3 publish → W4 register → W5 submit → W6 verify → W7 score → W8 winners → W9 reputation) completes cleanly through the intended users and product UI.

> [!danger] Scope note — dirty working tree
> The current working tree contains **uncommitted deletions that remove nearly all of MS5 verification** (verification launch/query/logs, sandbox, verdict publisher, worker, outbox, AI summary, tests) and edits `contracts/ms5-verification.openapi.yaml` from 6 endpoints to 2 similarity endpoints. HEAD (`36f81c1`) still contains the earlier implementation. This audit evaluates the working tree as it exists now; if the deletions are accidental/uncommitted work-in-progress, restore them and re-audit, because current state **cannot satisfy FR-06, INT-03, NFR-14** or the platform’s core promise.

## 2. Major missing capabilities

1. **MS5 verification, verdict, logs, sandbox and AI summary are missing in the current tree** (FR-06, INT-03, NFR-14). Only similarity analysis remains, and its Docker default (`MS5_EMBEDDER=google`, empty `GEMINI_API_KEY`) fails at runtime. No verdict ever reaches MS3; the developer submission page waits forever for “verification result”.
2. **MS7 Enterprise & Moderation does not exist** (FR-13, FR-14, AC-01..03, INT-08). No service, 7 endpoints, enterprise profile, suspension, disputes, outbox events, gateway route, compose service or admin UI. Companies type an arbitrary “Company workspace ID” UUID into the challenge editor. *Baseline conflict:* Document-technique/MS7-spec require it; later product context declares it unavailable by design — this must be formally resolved.
3. **Platform-wide authorization is not implemented** (FR-12, NFR-01). Gateway has no JWT validation; MS1, MS2 and MS6 have no security at all. Anonymous callers can create challenges, list all user PII, accept/reject/delete applications, edit/delete users, and write reputation events. MS8 security is explicitly disabled in the Docker stack.
4. **Event choreography between services is largely missing** (INT-02/03/05/06/07/08, NFR-05). No `challenge.published`, `application.registered`, `verification.completed` or `similarity.flagged` producers; `winners.declared` is published to an unconsumed queue; MS4 listens for an event key MS3 never sends; MS3 drops events on broker failure with no outbox/retry/DLQ.
5. **Jury and rubric management are incomplete** (FR-08, G-13). No jury API/UI; no company/admin rubric creation UI; security prevents COMPANY from creating rubrics; jury membership is not checked during evaluation.
6. **Graceful degradation/manual verification path is missing** (NFR-04). No admin manual-verdict workflow/runbook in product, contrary to the documented degradation requirement.
7. **Data durability is not delivered** (NFR-08): MS1 and MS6 run in-memory H2 (data lost on restart; two MS1 instances would have independent datasets), K8s uses ephemeral storage; this undermines the “frozen commit/verifiable proof” value proposition.
8. **Team creation/invitations are missing** (FR-03) while team registration is still offered in the UI and fails (`equipeId` missing) — a baseline conflict with later “unavailable by design” note.

## 3. Critical workflow gaps

| Workflow | What is broken | Requirements affected |
|---|---|---|
| Public discovery → challenge detail → register | Marketplace, challenge detail and leaderboard require login; landing has fabricated fallback challenge/deadline; team registration sends no `equipeId` and returns 400; registration state is local-only | UI-06, FR-04, UI-01 |
| Signup/signin → role workspace | Duplicate email signup resets an existing Keycloak user's password; ADMIN inheritance is not implemented in `hasRole`; social login buttons hit IdPs with `CHANGE_ME` secrets; forgot-password link is not a working flow | FR-12, BR-02, INT-11, UI-04 |
| Company publishes challenge | No enterprise account/ownership; manual UUID; no delete/close/status UI; no rubric/jury setup; publish emits no event | FR-01, FR-02, FR-08, FR-13, INT-06 |
| Developer submits repository | Deadline is optional client-supplied query param; no accepted-application/ownership/team check; SHA optional in UI but required by backend; teams cannot submit | FR-05, BR-03 |
| Verification & similarity | MS5 verifications/verdict/logs removed; listener runs similarity only; default Docker embedder unconfigured; no flagged event to jury | FR-06, FR-07, BR-05, INT-02/03 |
| Expert queue/review/scoring | Queue includes non-PASS/unverified submissions; no PASS check in backend; seeded rubric weights (sum 1) conflict with service rule (sum 100); seeded evaluation score scale contradicts backend; Review page crashes into error for IN_PROGRESS because leaderboard returns 409 in `Promise.all`; seeded expert IDs don’t match Keycloak subjects | FR-08, FR-09, BR-04 |
| Leaderboard → winners → reputation | Challenge has no UI close/status transition; winners require CLOSED and so cannot be declared through UI; `prizeAmount` never set; winner event not consumed by MS1/MS6; reputation requires manual API events and seed UUIDs don’t match MS2 users; demo user reputation 404 | FR-10, FR-11, BR-06, INT-05 |
| Admin moderation | Admin page is read-only tables; MS7 absent; no disputes/enterprise/user moderation/health metrics | FR-13, FR-14, UI-07 |
| Agent/MCP integration | `get_verification`/`launch_verification` call removed MS5 endpoints; MCP security disabled in compose; docs page lists non-existent tools and claims auth/roles not true in Docker | INT-10, UI-13 |

## 4. Most important risks

1. **Security & privacy (Critical):** unauthenticated write/read access to MS1/MS2/MS6 and no Gateway auth. Public `/ms2/api/users` leaks email, phone, country, city, status. Signup password-reset hijack makes account takeover trivial. Default `admin/admin`, committed client secret `arene-service-secret`, and placeholder GitHub/Google client secrets compound operational risk.
2. **Data integrity & business-rule violations (Critical):** bypassable submission deadlines/ownership, evaluation on non-PASS submissions, inconsistent weight/score scales, hard-delete withdraw, winner prize null, challenge state machine unenforced. Results are not trustworthy as a “verified” competition.
3. **Product credibility (High):** landing fabricated fallback challenge/deadline and MCP/verification claims promise capabilities that are missing or broken; “honest unavailable” banners coexist with fake/placeholder content. Public routes blocked behind login contradict primary audience needs.
4. **Integration & deliverability risk (High):** docs/contracts/seed data drift across Angular/Astryx/Canva, 46 endpoints vs current 2-endpoint MS5 contract, deleted MS5 tests/evidence yet docs claim 44 tests passing, E2E failing 17/34 and tests stale. A new team member or evaluator cannot tell which system is authoritative.
5. **Demo failure risk (High):** even with all services running, seeded data crosses incompatible IDs/scales (MS2 random UUIDs vs MS6 fixed UUIDs; MS4 seeded rubrics invalid under MS4 rule; Seeded experts unmatched) causing 404/409 states in normal demo flows.
6. **Non-functional gaps (Medium–High):** no documented performance/availability/privacy/accessibility/durability targets or evidence; in-memory persistence loss; no theme mode despite product record; responsive/a11y unvalidated.

## 5. Overall product completeness assessment

**Not complete / not release-ready against the documented baseline.** The product has a usable visual shell, a real typed API integration layer, several working CRUD endpoints, a Keycloak realm, a Gateway/Eureka topology, and a frontend that builds and passes its small unit suite. However:

- **Core user promise:** fails — submissions are not verified, verdicts are not produced, scoring rules are contradictory, winners can’t be reached through the UI, reputation is not derived from outcomes.
- **Actor coverage:** Developers have partial flows (profile, solo apply, draft/submit, read similar); Companies have challenge drafting and application decisions but no enterprise profile/rubric/jury/closure; Experts have a queue/review shell blocked by data/rules; Admins have read-only views and no moderation.
- **Trust & safety:** fails — authorization missing across major services, PII exposed, account hijack via duplicate signup, default secrets.
- **Integrity of requirements artifacts:** fails — baseline documentation, contracts, generated clients, seed data and E2E expectations contradict each other and the code.

> [!warning] Necessary next step (not remediation yet)
> Before any implementation, resolve the requirements ambiguities in [[REQUIREMENTS_GAPS]] (MS5 scope, MS7 scope, frontend/design baseline, teams, rubric scale/state machine, authorization model, durability/NFRs). Then treat the Critical gaps G-01..G-07 and the assessment gates as blocking. This audit deliberately proposes no code fixes.

## 6. Deliverable index

- [[EXECUTIVE_AUDIT]] — this document.
- [[REQUIREMENTS_TRACEABILITY]] — full 65-row matrix with sources, evidence, status, gaps and priorities.
- [[MODULE_AUDIT]] — expected vs actual for every service, infrastructure, shared frontend layer and screen.
- [[WORKFLOW_AUDIT]] — 13 end-to-end journeys with missing transitions.
- [[REQUIREMENTS_GAPS]] — prioritized classified findings + ambiguities + satisfied items.
- [[AUDIT_COVERAGE]] — modules inspected, counts, validated/unvalidated requirements, documentation gaps, clarifications needed.

> [!note] Audit integrity
> No code, config, contract or seed file was modified. Only these six audit documents were created under `docs/audit/`. Findings are evidence-driven from source/config/docs and the frontend typecheck/test/build executed during the audit; no live Docker/browser run was claimed.
