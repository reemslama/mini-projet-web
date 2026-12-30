---
title: Arène — Audit Coverage
date: 2026-12-30
tags:
  - arene
  - audit
  - coverage
  - traceability
status: final
---

# Audit Coverage

> [!info] Audit identity
> - **Date:** 2026-12-30
> - **Repository:** `/home/ameen/mini-projet-web`
> - **Commit:** `36f81c1` (`MCP server actions/manifest and config updates (#46)`) on branch `main`
> - **Working tree:** dirty with uncommitted changes — most importantly removal of MS5 verification/outbox/sandbox code and contract reduction; MS2 DataInitializer additions; compose/K8s/script updates; new seeders in MS1/MS3/MS6; new MS5 similarity adapters.
> - **Audit type:** requirements and product-completeness conformance (not code-quality review).
> - **Constraint compliance:** no implementation files were modified; only this `docs/audit/` documentation was created.

## 1. Modules inspected

| Area | Files/sources inspected | Depth |
|---|---|---|
| Requirements baseline | `README.md`, `TASK.md`, `design.md`, `design-plan.md`, `HANDOFF.md`, `handoff.md`, `.flawless-ui-ux/product.md`, `docs/Document-technique.md`, `docs/MS7-spec.md`, `docs/ms5-plan.md`, `docs/verdict-e2e.md`, `docs/dossier/*`, `docs/ui-ux-audit.md`, `docs/api-gateway.md`, `docs/atelier-3-openfeign-eureka.md`, `docs/openfeign-communication.md`, `docs/e2e/E2E_TEST_PLAN.md`, `docs/e2e/COVERAGE_AND_GAPS.md`, `docs/e2e/BUGS_AND_FIXES.md`, `contracts/README.md`, `contracts/*.openapi.yaml`, `docs/contracts/*.openapi.yaml`, `Frontend/docs/design-spec/CONTRACT.md`, `Frontend/HANDOFF.md` | Full read |
| API Gateway / Eureka | `Backend/api-gateway` sources/properties/pom; `Backend/eureka-server`; `docker-compose.yml`; `scripts/start-all.sh`, `scripts/stop-all.sh`; `k8s` README and manifests listing | Source/config inspection |
| MS1 Challenges | Controller, service, entity, DTOs, seeders, properties, pom, tests list | Source inspection |
| MS2 Participants | Controllers (`Auth`, `Candidature`, `Utilisateur`, `Instance`), services (`Candidature`, `Utilisateur`, `KeycloakAdmin`, `ChallengeEnrichment`), entities, DTOs, seeders, exception handler, properties, pom | Source inspection |
| MS3 Soumissions (`Backend/soumission`) | Controller, services/validator, entities, DTOs, messaging producer/consumer, config/security, properties, poms, seeders, tests list | Source inspection |
| MS4 Évaluation | Controllers (`Evaluation`, `Expert`, `Leaderboard`), services (`Evaluation`, `Rubric`, `Leaderboard`, `Expert`), entities (`Expert`, `Jury`, `Rubric`, `RubricCriterion`, `Evaluation`, `Winner`), messaging/Rabbit config, security/Feign security, seeders, properties | Source inspection |
| MS5 Vérification/Similarité | Current working tree full remaining sources (similarity use case, adapters, store, controller, security, listener, config, migrations, pom, Dockerfile); `git diff`/HEAD comparison for deleted verification code; contracts diff | Source + git diff inspection |
| MS6 Réputation | Controller, service, entities, badge rules, seeders, properties, pom | Source inspection |
| MS7 | Verified absent across `Backend/`, compose, Gateway routes; reviewed `docs/MS7-spec.md` | Negative confirmation |
| MS8 MCP Server | Controller, action controller, tool service, plugin manifest, clients, security, config/properties, compose env | Source inspection |
| Frontend shared | `package.json`, `tsconfig.json`, `src/index.ts`, `src/frontend.tsx`, `src/core/{api,auth,config,models}/*`, `src/app/{App,layouts,ui,view-state}.tsx/ts`, `src/styles/arena.css` (sampled for theme/focus/responsive), `Frontend/Dockerfile`, `Frontend/README.md`, `Frontend/AGENTS.md` | Source inspection + typecheck/test/build execution |
| Frontend features | All 22 feature files: public (`Landing`, `Auth`, `Challenges`, `ChallengeDetail`, `Leaderboard`, `McpDocs`), developer (`Dashboard`, `Registrations`, `Teams`, `SubmissionNew`, `SubmissionDetail`), company (`Dashboard`, `ChallengeEditor`, `Monitoring`), expert (`Queue`, `Review`, `Leaderboard`), admin (`Admin`), shared (`Profile`, `Reputation`, `ErrorPages`) | Full read |
| Frontend API clients | `src/api-clients/ms1..ms6/index.ts`; sampled/checked generated `api.types.ts` especially MS5 stale contract | Source inspection |
| Verification/evidence artifacts | `docs/e2e/COVERAGE_AND_GAPS.md`, `e2e/test-results/.last-run.json`, `docs/e2e/BUGS_AND_FIXES.md`, `docs/evidence/*` (listing/content samples), `docs/screenshots` existence; unit tests `http.test.ts`, `identity.test.ts`; executed `bun check`, `bun test`, `bun run build` | Read + fresh gate execution |

## 2. Requirements identified

**65 requirements** were traced in [[REQUIREMENTS_TRACEABILITY]]:

| Category | Count | Source |
|---|---:|---|
| Functional requirements (FR-01..FR-14) | 14 | [[Document-technique]] §2.2; [[MS7-spec]] FR-13/14 |
| Business rules (BR-01..BR-06) | 6 | [[Document-technique]] §5.1–§5.6 |
| UI / product requirements (UI-01..UI-13) | 13 | [[TASK]], `design.md`, `.flawless-ui-ux/product.md`, `Frontend/docs/design-spec/CONTRACT.md`, `docs/ui-ux-audit.md`, `design-plan.md` |
| Non-functional requirements (NFR-01..NFR-15) | 15 | [[Document-technique]] §7, §9, §10; ADR-001..006; `docs/ms5-plan.md`; audit prompt §5 |
| Integration requirements (INT-01..INT-11) | 11 | [[Document-technique]] §6; [[MS7-spec]] §5; `docs/ms5-plan.md` §10; README MCP docs |
| Acceptance criteria (AC-01..AC-06) | 6 | [[MS7-spec]] §10; `TASK.md` Phase 5; `design-plan.md` §10; E2E plan §6 |

### Status distribution (current working tree)

| Status | Count | Share |
|---|---:|---:|
| Implemented | 5 | 7.7% |
| Partial | 41 | 63.1% |
| Missing | 15 | 23.1% |
| Unclear | 4 | 6.2% |
| **Total** | **65** | **100%** |

> [!note] Interpretation
> Only 5 requirements are fully evidenced as satisfied: no service-side password storage (NFR-02), same-origin Gateway proxy (INT-01), destructive-action confirmations (UI-08), observability/Swagger baseline (NFR-10, with caveats), and MS4 sync Feign code (INT-04, code-level only). The remaining 60 are partial, missing, or unclear. Several “Partial” results still hide critical gaps (security, evaluation rules, workflow closure).

## 3. Requirements validated

### 3.1 Validated with direct evidence (source/config and/or fresh command)

- Frontend code compiles and bundles: `cd Frontend && bun check` → **0 errors in 51 files**; `bun test` → **31 pass / 0 fail / 51 assertions across 2 files**; `bun run build` → success (dist bundle ~481 KB JS / 40.7 KB CSS).
- API/controller paths and payloads inspected for MS1–MS6, MS8; frontend client URLs aligned for MS1–MS4/MS6; MS5 client drifts from current contract.
- Backend security configuration presence/absence verified per service pom and SecurityConfig files; MS1/MS2/MS6 have no Spring Security dependency; Gateway has no security dependency.
- Keycloak realm roles/clients/users/identity providers inspected directly from `keycloak/arene-realm.json`.
- Docker Compose service inventory, ports, profiles, environment, and missing MS7 verified directly.
- MS4 business rule checks (weights sum 100, no PASS check, status gate for leaderboard/winners) verified directly in Java source.
- MS5 removed verification endpoints/classes verified by current filesystem plus `git diff`/`git show HEAD`.
- E2E latest status verified from `docs/e2e/COVERAGE_AND_GAPS.md` and `e2e/test-results/.last-run.json` (status failed, 17 failed test IDs listed; doc reports 17 pass/17 fail of 34).
- No cross-service foreign keys found in inspected entities; UUID references used.

### 3.2 Requirements validated only by code inspection (not live runtime)

- End-to-end HTTP behavior of MS3↔MS4 sync Feign calls, JWT propagation via Feign/Rabbit, Gateway routing/load balancing, circuit breaker fallback, similarity analysis against a real GitHub repo/pgvector.
- Frontend rendering against live stack/Keycloak (no Docker stack or browser run was started during this audit).
- Responsive behavior, accessibility behavior, dark/light contrast, performance/load characteristics.
- Actual E2E/Postman results were taken from repository documentation, not re-executed; they are treated as historical evidence and cross-checked against current code where possible.

## 4. Requirements that could not be validated

| Requirement / area | Why not validated | Current evidence status |
|---|---|---|
| Live browser auth/role journeys (UI-04, AC-05) | No live stack run this audit; recorded E2E UI login/guard tests failed due Keycloak JS init hang; backend auth is incomplete anyway | Unverified/failing per docs |
| MS5 similarity runtime (FR-07) | Requires running PostgreSQL/pgvector, MS3, MS6, network clone, and embedding API key; compose defaults to google embedder with empty key; no live run | Code present, default config fails |
| MS3↔MS4 sync calls and JWT propagation (INT-04) | Needs multi-service runtime with Keycloak tokens/Eureka | Code-level only |
| RabbitMQ end-to-end event flow (INT-02/05/06/07/08) | Needs broker + multiple consumers; most producers/consumers absent in code anyway | Mostly missing; code inspection sufficient to fail those |
| Responsive viewports 390/768/1440 (UI-11, NFR-12) | No visual/interactive browser testing or artifacts; E2E UI failed | Unclear/unvalidated |
| Accessibility WCAG AA (UI-10) | No axe/manual keyboard/screen-reader evidence; no measurable targets documented | Partial/unvalidated |
| Performance/scalability targets (NFR-09, NFR-07 capacity) | No documented numeric targets; no load tests in repo | Unspecified |
| Manual verification degradation path (NFR-04) | No runbook implementation/admin UI; verification code removed | Missing |
| Real payout/notifications/audit (Could/Won't scope) | Out of current scope per MoSCoW; no implementation | Not implemented; scope decision |
| K8s deployment behavior | Manifests exist but not applied/tested; README notes limitations | Unvalidated |

## 5. Documentation gaps

1. **Stack and design system drift:** README/Document-technique/design.md product record describe Angular 21/Astryx+Neo Violet/theme toggle; actual code is React 19 + Bun + hand-rolled Canva CSS; `Frontend/docs/design-spec/CONTRACT.md` and `Frontend/HANDOFF.md` describe the Canva state. README links `docs/Design/*` and `Frontend/arene/` that do not exist.
2. **Endpoint inventory drift:** Document-technique and contracts README assert 39 frozen S4 endpoints + 7 MS7 = 46. Current `contracts/` files show fewer/different endpoints (MS5 only 2 similarity paths; MS2 8 paths using `/users` and `/applications`; MS1 has delete/status in `contracts/` but not in `docs/contracts/`). `docs/contracts/` and `contracts/` are not identical.
3. **MS5 scope reversal:** `docs/ms5-plan.md`, `docs/verdict-e2e.md`, `docs/dossier/partie3`, `docs/evidence/e2e-soumission-verification.txt`, and `docs/dossier-livrables.md` describe a 6-endpoint verification service with outbox/worker/verdict/sandbox/logs/AI and 44 passing tests; current working tree deletes that implementation and has 0 remaining MS5 tests in `src/test`. No ADR documents the reduction.
4. **MS7 scope conflict:** [[Document-technique]]/[[MS7-spec]] mandate FR-13/FR-14 and 7 endpoints; product record/design notes declare MS7 unavailable by design. No formal descope/ADR found in the files reviewed.
5. **E2E docs vs current code:** E2E plan/tests still include MS5 verification endpoint checks (`POST /api/verifications`, logs, AI) that no longer exist; `docs/e2e/COVERAGE_AND_GAPS.md` reports 17 pass/17 fail and says not a product pass; `docs/e2e/BUGS_AND_FIXES.md` lists unfixed defects.
6. **NFR specification missing:** no documented numerical targets for performance, throughput, availability, RPO/RTO, accessibility conformance details, privacy/retention; only design checklists and isolated ms5-plan hints (100k vectors, 50 concurrent). No explicit acceptance thresholds.
7. **Contracts/decisions missing:** no ADR for MS5 reduction, MS2 contract reshaping, MS1 delete/status addition, frontend replacement of Angular/Astryx, or MS7 descope; contract change-control rule (“frozen”) is not followed by repo state.
8. **Evidence staleness:** screenshots/evidence tests reflect earlier code; no fresh evidence for redesigned frontend + current MS5. `docs/ui-ux-audit.md` notes landing crash/theme issues from an earlier Astryx version; `design-plan.md` acceptance checklist claims code wired and live smoke pending.
9. **Auth/security operational docs:** README says Keycloak test user `test/test` with all four roles and demo `demo/demo1234`; E2E says test/test; realm confirms both. No documented role-matrix test evidence for MS1/MS2/MS6; Graph/GitHub/Google IdP secrets are placeholders (`CHANGE_ME`) despite UI buttons.

## 6. Areas requiring clarification (product owner / requirements owner)

1. **Is MS7 in scope or formally descoped?** If descoped, FR-13/FR-14, the MS7 spec, 46-endpoint claim, ADR-010, and any enterprise-dependent company capability must be re-baselined. If in scope, G-07 is a critical missing module.
2. **Is MS5 verification/sandbox/verdict/AI in scope?** Current working tree removed it and shrank the contract; this directly breaks the platform promise “real code verified”. Confirm whether this is an intentional temporary branch state to be reverted, or a scope change (which would invalidate FR-06/FR-09/FR-11/NFR-14 and evidence docs).
3. **Authoritative frontend/design baseline:** Angular+Astryx+Neo Violet+theme toggle vs React+Canva no-theme? Which documents are superseded? The product record still requires light/dark/system toggle and Astryx semantic tokens, but current app has neither. Confirm acceptance criteria and localization language.
4. **Team scope:** Is team creation/invitation/team submission required (FR-03 Must) or descoped? UI still offers EQUIPE registration; backend requires `equipeId`. Resolve user-facing behavior.
5. **Rubric/scoring semantics:** Define authoritative weight scale (0..1 vs 0..100), score scale, weighted formula, rounding, PASS-only gate, challenge statuses allowed for leaderboard/winners, and who may create rubrics/juries (Company vs Admin).
6. **Authorization model:** Confirm that Gateway + each service must enforce the Document-technique §7.2 matrix. Decide role inheritance (ADMIN inherits all?) and service-account roles (`SERVICE_MS3`/`SERVICE_MS5` naming inconsistency in MS3 SecurityConfig). Clarify whether MS1/MS2/MS6 are intentionally open for demo (dangerous for any non-local deployment).
7. **Data durability/persistence expectations:** Confirm which in-memory H2 services are demo-only vs production-required; define persistence/RPO/RTO for MS1/MS6/MS5 dev/prod and replica consistency.
8. **Secrets and external integrations:** Decide expected behavior for GitHub/Google OAuth buttons (remove vs configure), password reset (implement vs remove link), MS5 embedding provider default/key provisioning, MCP security in Docker stack, and default admin credentials.
9. **Non-functional acceptance:** Define measurable performance/availability/a11y/responsive targets and needed evidence; decide whether “Could” items (email notifications, export, detailed audit, AI summary) or “Won’t” items (payment) are still out of scope.
10. **Demo/seed data contract:** Confirm canonical demo user UUIDs across MS2/MS3/MS4/MS6 so seeded flows (Amira, experts, rubrics, winners, reputation) actually link.

## 7. Coverage limitations and method notes

- This audit did not execute the Docker stack, Keycloak browser flows, RabbitMQ flows, or `mvn test` for backend modules; it did execute the frontend typecheck, unit tests, and production build. Backend behavior claims derive from source/config inspection plus repository E2E/evidence documents.
- The working tree is dirty; findings reflect the files currently on disk. Where git HEAD differs materially (MS5 verification removal, contracts), this is called out explicitly. A future audit should pin a commit/PR after changes are finalized.
- Requirements were not invented: where a behavior is important but undocumented (privacy, performance targets, durability), it is marked `Unclear`/`REQUIREMENT_UNSPECIFIED` rather than failed against an imagined numeric target.
- “Implemented” status for code-level requirements (e.g., INT-04 Feign) does not guarantee runtime integration; runtime verification remains a gap in this audit.

Related: [[EXECUTIVE_AUDIT]] · [[REQUIREMENTS_TRACEABILITY]] · [[MODULE_AUDIT]] · [[WORKFLOW_AUDIT]] · [[REQUIREMENTS_GAPS]]
