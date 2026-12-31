# Arène — E2E Test Plan (complete)

Status: **analysis complete / implementation pending at time of writing this plan**. This document is the required pre-implementation plan.

> [!note] Note de mise à jour (2026-12-30)
> Le contrat MS5 courant est limité aux endpoints de similarité ; les cas L1/L2/L3/L6/AI historiques ne s'appliquent plus tels quels. Les tests E2E ont été réalignés (voir `e2e/tests/api-ms5-ms6.spec.ts`) et les règles PASS/évaluation, JWT, clôture de défi et events ont été renforcées.

## 1. Scope and test approach

- **System under test (SUT):** Arène full stack running via `docker-compose.yml` (frontend React+Bun, API gateway, Eureka, Keycloak, MS1 Challenges, MS2 Participants, MS3 Soumissions, MS4 Evaluation, MS5 Verification, MS6 Reputation, RabbitMQ, MySQL/Postgres DBs).
- **E2E definition used:** tests exercise real user flows through the browser (Playwright) against the running frontend + real gateway + real microservices + real Keycloak + real DBs. API-level E2E checks (HTTP through gateway/services) are used only where no UI exists or to verify backend contracts/state transitions that UI cannot reach. No internal service/component mocks.
- **External integrations:** GitHub repo URL validation is exercised as input/contract validation; actual GitHub cloning/sandbox execution by MS5 is treated as external/runtime-dependent (documented). AI summarize endpoint is external-model-dependent (availability/error path tested).
- **Environments:** local docker compose stack already defined in repo. Tests run against `http://localhost:14200` (frontend) and `http://localhost:18080` (gateway) with Keycloak at `http://localhost:8180`.
- **Test data:** deterministic seeded/created via API/UI during tests with unique suffixes; cleanup where possible (delete created challenges/applications/submissions/evaluations/profiles/badges/events). Read-only assertions prefer existing seeded test user.
- **Roles/accounts:** Keycloak test user `test/test` (roles DEVELOPER, ADMIN, EXPERT, COMPANY) for role-capable flows; anonymous session for public/auth guard flows; dynamically registered users for registration flow. TESTER role exists in code (grants all) — covered as security/role-mapping case.

## 2. Feature/use-case inventory (complete)

### A. Shell, navigation & access control
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| A1 | Landing page loads | anon | Marketing landing renders, CTA to challenges/login visible |
| A2 | Auth page loads | anon | Sign-in/sign-up tabs, email/password, social-not-configured notes, role picker on signup |
| A3 | Protected route redirects to login | anon -> /challenges,/dev,/company,/expert,/admin,/profile,/reputation/:id | Redirect to `/login?returnUrl=...` |
| A4 | ReturnUrl honored after login | anon + returnUrl | After sign-in, user lands on returnUrl (safe relative only) |
| A5 | Role guard blocks wrong role | authenticated but missing role | Redirect to `/forbidden?returnUrl=...` and forbidden page shown |
| A6 | Admin-only page access | ADMIN | `/admin` loads; non-admin blocked |
| A7 | Sidebar/nav shows role-appropriate groups | each role | Nav items match role (Public/Developer/Company/Expert/Admin/Account) |
| A8 | Workspace home resolution | role sets | ADMIN->/admin, COMPANY->/company, EXPERT->/expert, DEVELOPER->/dev, none->/profile |
| A9 | 404 page | any | Unknown route shows not-found page |
| A10 | 500 page route | any | `/500` renders server error page |
| A11 | Forbidden page route | any | `/forbidden` renders access denied |
| A12 | Logout | authenticated | Session cleared, protected routes require login again |
| A13 | Search box in topbar navigates | authenticated | Submits to `/challenges?search=...` (or /challenges when empty) |
| A14 | MCP docs page loads in shell | any | `/docs/mcp` renders |

### B. Authentication & identity
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| B1 | Sign in with valid password | existing Keycloak user | Authenticated, redirected to workspace home/returnUrl |
| B2 | Sign in with invalid password | any | Error banner "Connexion impossible" / invalid credentials message |
| B3 | Sign in with unreachable/ bad auth (error handling) | simulated | User-friendly error shown, no crash |
| B4 | Sign up form validation | anon | Missing fields / short password blocked with inline error |
| B5 | Sign up creates account and auto-signs in | anon | POST /api/auth/register succeeds, then password grant signs in, redirected |
| B6 | Sign up duplicate email/pseudo | existing user | API error surfaced in UI |
| B7 | Role picker on signup (DEVELOPER/COMPANY) | anon | Intended role stored/sent; registration payload includes role |
| B8 | GitHub/Google social buttons | anon | Shows "not configured" note (no broken redirect) |
| B9 | Authenticated user visiting /login | authenticated | Redirected away to workspace/returnUrl |
| A/B | Keycloak token attached to API calls | authenticated | Protected API calls succeed (401 without token) |
| B10 | Backend profile link resolution | authenticated | `backendUserId` resolved; features requiring linked profile show warning when absent |

### C. Public/marketplace (authenticated per route config)
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| C1 | List challenges | authenticated | Challenges table loads from MS1; empty state handled |
| C2 | Filter by status/tag/minPrize | authenticated | Server-side filters applied; URL params updated; clear filters works |
| C3 | Filter current page by title search | authenticated | Client-side title/description/tag filter narrows current page |
| C4 | Challenge detail loads | authenticated | Overview/criteria/prizes tabs render; not-found handled |
| C5 | Challenge detail criteria/prizes empty states | authenticated | Empty states shown when none |
| C6 | Registration CTA visibility by challenge status | authenticated | Open only for PUBLISHED/IN_PROGRESS; closed states show info banner |
| C7 | Register for challenge (SOLO) | authenticated DEVELOPER with linked profile | POST application, success banner/toast, dashboard link |
| C8 | Register for challenge (EQUIPE) | authenticated with linked profile | Application type EQUIPE accepted by API (UI supports selection) |
| C9 | Registration blocked when not linked | authenticated no backendUserId | Warning + link to profile |
| C10 | Registration blocked when not authenticated | anon | "Sign in to register" CTA |
| C11 | Duplicate/conflict registration | already applied/closed | API 409/error surfaced |
| C12 | Leaderboard page loads | authenticated | Rankings render from MS6; empty/error states |
| C13 | Reputation page loads | authenticated | Developer reputation profile/badges render; missing profile handled |

### D. Developer space
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| D1 | Dev dashboard loads | DEVELOPER | Stats, recent applications, submissions, reputation/profile sections render |
| D2 | Dashboard handles missing linked profile | DEVELOPER no backendUserId | Warning banner |
| D3 | Dashboard handles partial backend failures | DEVELOPER | Challenges/profile/submissions errors shown as warnings/banners, rest renders |
| D4 | Registrations page lists applications | DEVELOPER | Applications table with status/type/date/actions |
| D5 | Withdraw application | DEVELOPER, withdrawable status | Confirm, DELETE application, toast, list refresh |
| D6 | Withdraw blocked for non-withdrawable status | DEVELOPER | Action disabled/guarded |
| D7 | Teams page lists teams | DEVELOPER | Teams and members render; empty state |
| D8 | Teams page create not available note | DEVELOPER | Info banner shown |
| D9 | New submission - eligible challenges only | DEVELOPER | Only VALIDEE/VERIFIEE/GAGNANTE applications selectable |
| D10 | New submission validation | DEVELOPER | Missing/invalid repo URL, branch, commit SHA, deadline errors |
| D11 | Create submission draft | DEVELOPER | POST /api/submissions creates DRAFT |
| D12 | Submit submission freezes commit | DEVELOPER | POST /api/submissions/{id}/submit; confirm dialog; navigates to detail |
| D13 | Submission after deadline / invalid transition | DEVELOPER | 409/error surfaced |
| D14 | Submission detail loads | DEVELOPER | Status, verdict, similarity, logs sections render |
| D15 | Submission detail not found | DEVELOPER | Empty/not-found state |
| D16 | Copy commit SHA | DEVELOPER | Clipboard action/toast |
| D17 | Refresh submission status | DEVELOPER | Reloads data |
| D18 | Profile page view/update | authenticated | Profile loaded; update via PUT /api/users/{id}; validation/errors |
| D19 | Profile page unlinked state | authenticated no backendUserId | Honest unlinked/create/setup state |

### E. Company space
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| E1 | Company dashboard loads | COMPANY | Stats, challenges, recent applications, evaluations sections |
| E2 | Create challenge (draft) | COMPANY | Basics form validation; POST /api/challenges; saved |
| E3 | Edit challenge | COMPANY owner | GET+PUT /api/challenges/{id} |
| E4 | Delete challenge | COMPANY owner | DELETE /api/challenges/{id} |
| E5 | Set acceptance criteria | COMPANY | PUT /api/challenges/{id}/acceptance-criteria; validation (weight/required) |
| E6 | Set prizes | COMPANY | PUT /api/challenges/{id}/prizes; validation |
| E7 | Publish challenge | COMPANY | POST /api/challenges/{id}/publish; status becomes PUBLISHED; conflict if incomplete/already published |
| E8 | Change challenge status | COMPANY | PATCH /api/challenges/{id}/status transitions |
| E9 | Review applications for company challenge | COMPANY | List applications; accept/reject updates status (PUT /api/applications/{id}) |
| E10 | Company monitoring page | COMPANY | Monitoring loads challenges/applications/submissions context |
| E11 | Non-owner/forbidden company actions | wrong user/role | 403/forbidden handled |
| E12 | Invalid challenge form (missing title/desc/deadline/enterpriseId) | COMPANY | Step validation blocks progression/save |

### F. Expert/jury space
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| F1 | Expert queue loads | EXPERT | Reviewable challenges/submissions listed; filters work |
| F2 | Queue filters (needs review/flagged/mine/status) | EXPERT | Rows filtered correctly; empty states |
| F3 | Review page loads context | EXPERT | Submission, challenge, verdict, similarity, rubric, leaderboard, winners loaded |
| F4 | Review page handles missing challenge/verdict/similarity | EXPERT | Warning/empty fallback, rest renders |
| F5 | Submit evaluation scores | EXPERT with expert profile/rubric | POST /evaluations; validation on scores bounds; success toast/reload |
| F6 | Prevent duplicate/invalid evaluation | EXPERT | 409/validation error surfaced |
| F7 | Expert leaderboard/winners view | EXPERT | GET leaderboard and winners by challenge |
| F8 | Designate winners (authorized) | EXPERT/authorized | POST /evaluations/winners/{challengeId}; conflict when incomplete/already closed |
| F9 | Rubric creation (API/authorized flow) | authorized | POST /evaluations/rubrics; weight sum/business rules enforced |
| F10 | Expert profile CRUD (API) | ADMIN/authorized | /experts/add,getAll,{id},update,delete |

### G. Admin space
| ID | Use case | Roles/State | Expected |
|---|---|---|---|
| G1 | Admin page loads live records | ADMIN | Challenges/users/applications/rankings tables render |
| G2 | Admin page partial failure handling | ADMIN | Section-level error states; rest still renders |
| G3 | Admin sees enterprise/dispute unavailable banner | ADMIN | Warning banner shown |
| G4 | Non-admin blocked from /admin | DEVELOPER/COMPANY/EXPERT/anon | Redirect/forbidden |

### H. MS1 Challenges API (gateway/direct contract)
| ID | Use case | Expected |
|---|---|---|
| H1 | Create challenge | 201, DRAFT created |
| H2 | List challenges with filters/pagination | 200 page structure |
| H3 | Get challenge by id | 200 / 404 |
| H4 | Update challenge | 200 / validation / ownership rules |
| H5 | Delete challenge | 204 |
| H6 | Publish challenge | 200 / 409 |
| H7 | Patch status | 200 |
| H8 | Put/get acceptance criteria | 200 array |
| H9 | Put/get prizes | 200 array |
| H10 | Actuator simulation/status endpoints | state toggles (admin/dev only as configured) |

### I. MS2 Participants API
| ID | Use case | Expected |
|---|---|---|
| I1 | Register user | 201/200; validation; duplicate 4xx |
| I2 | CRUD users | list/get/update/delete |
| I3 | Get user teams | 200 array (empty ok) |
| I4 | Create/list/get/update/delete applications | correct status codes |
| I5 | List applications by challenge (flat + nested) | both routes work |
| I6 | Invalid application payload | 400 with error payload |
| I7 | Conflict application (duplicate/closed challenge) | 409 |

### J. MS3 Submissions API
| ID | Use case | Expected |
|---|---|---|
| J1 | Create submission draft | 201 DRAFT |
| J2 | List submissions by challenge | 200 array; optional status filter |
| J3 | Get submission | 200/404 |
| J4 | Submit (freeze commit) | 200 SUBMITTED; commit/deadline rules; 409 on invalid |
| J5 | Get verdict (none yet) | 404/empty behavior handled |
| J6 | Put verdict (internal/service role) | 200 verdict stored |
| J7 | Eligibility check | returns eligibility for applicant/challenge |
| J8 | Applicant profile context | returns context |
| J9 | Submission context | returns enriched context |
| J10 | Close submissions for challenge | admin/service action |

### K. MS4 Evaluation API
| ID | Use case | Expected |
|---|---|---|
| K1 | Expert CRUD | create/list/get/update/delete |
| K2 | Create/list rubric | weight sum = 100; get by challengeId |
| K3 | Create evaluation | scores/criteria validated; weighted score computed |
| K4 | List/get/update/delete evaluations | works |
| K5 | Evaluations by submission/challenge | 200 arrays |
| K6 | Evaluation details (OpenFeign enrichment) | returns evaluation+submission+challenge when available |
| K7 | Leaderboard | ordered by weighted score |
| K8 | Winners designate/get | top 3; 409 when incomplete/already closed |

### L. MS5 Verification API
| ID | Use case | Expected |
|---|---|---|
| L1 | Create verification request | 202/200 accepted; async status |
| L2 | Get verification by id | 200/404 |
| L3 | Get logs | text/plain |
| L4 | Similarity analyze | report returned |
| L5 | Similarity get by submission | report or 404/empty |
| L6 | AI summarize | 200 summary or 503 unavailable handled |
| L7 | Invalid verification payload | 400 |

### M. MS6 Reputation API
| ID | Use case | Expected |
|---|---|---|
| M1 | Get developer reputation | 200/404 |
| M2 | Get developer badges | 200 array |
| M3 | Rankings (global/skill filter) | 200 ordered list |
| M4 | Post reputation event | 202 accepted; score/profile updates |
| M5 | Profile CRUD | list/get/create/update/delete |
| M6 | Badge award/delete | 200/204 |
| M7 | Developer events list/delete | 200/204 |
| M8 | Instance endpoint | 200 |

### N. Cross-service / integration / state consistency
| ID | Use case | Expected |
|---|---|---|
| N1 | Frontend -> gateway -> MS routing | /api/ms* calls resolve through frontend proxy/gateway |
| N2 | Auth propagation | JWT accepted by protected endpoints through gateway |
| N3 | Challenge publish visible in marketplace | created+published challenge appears in list/detail |
| N4 | Application affects developer dashboard/registrations | created application visible after reload |
| N5 | Submission creation visible in detail/list flows | created draft/submitted visible |
| N6 | Verdict stored then readable by submission detail | PUT verdict then GET verdict reflects |
| N7 | Reputation event affects profile/ranking | event ingestion reflected in profile/rankings |
| N8 | Error handling / resilience | unavailable downstream returns user-visible error state, not blank crash |
| N9 | Persistence after reload | created records remain after page reload/new request |
| N10 | Role/permission consistency UI vs API | UI hides/blocks and API enforces |

## 3. Traceability matrix (use case -> test)

Legend: `AUTO-UI` = Playwright browser E2E, `AUTO-API` = API E2E through gateway/service, `AUTO-MIXED` = browser + API setup/assertion, `MANUAL/ENV` = cannot be fully automated here.

| Use case | Test ID(s) | Type | Priority |
|---|---|---|---|
| A1 | UI-LANDING-001 | AUTO-UI | P1 |
| A2 | UI-AUTH-001 | AUTO-UI | P1 |
| A3 | UI-GUARD-001 | AUTO-UI | P1 |
| A4 | UI-AUTH-004 | AUTO-UI | P1 |
| A5 | UI-GUARD-002 | AUTO-UI | P1 |
| A6 | UI-GUARD-003, UI-ADMIN-001 | AUTO-UI | P1 |
| A7 | UI-NAV-001 | AUTO-UI | P2 |
| A8 | UI-AUTH-005 | AUTO-UI | P1 |
| A9 | UI-ROUTE-404-001 | AUTO-UI | P2 |
| A10 | UI-ROUTE-500-001 | AUTO-UI | P3 |
| A11 | UI-ROUTE-403-001 | AUTO-UI | P2 |
| A12 | UI-AUTH-006 | AUTO-UI | P1 |
| A13 | UI-NAV-002 | AUTO-UI | P2 |
| A14 | UI-DOCS-001 | AUTO-UI | P3 |
| B1 | UI-AUTH-002 | AUTO-UI | P0 |
| B2 | UI-AUTH-003 | AUTO-UI | P1 |
| B3 | UI-AUTH-003B | AUTO-UI | P2 |
| B4 | UI-AUTH-007 | AUTO-UI | P1 |
| B5 | UI-AUTH-008, API-MS2-001 | AUTO-MIXED | P0 |
| B6 | UI-AUTH-009, API-MS2-002 | AUTO-MIXED | P1 |
| B7 | UI-AUTH-008 | AUTO-UI | P1 |
| B8 | UI-AUTH-001 | AUTO-UI | P3 |
| B9 | UI-AUTH-010 | AUTO-UI | P2 |
| B10 | UI-PROFILE-001 | AUTO-MIXED | P1 |
| C1 | UI-CHALLENGES-001, API-MS1-002 | AUTO-MIXED | P0 |
| C2 | UI-CHALLENGES-002 | AUTO-UI | P1 |
| C3 | UI-CHALLENGES-003 | AUTO-UI | P2 |
| C4 | UI-CHALLENGES-004, API-MS1-003 | AUTO-MIXED | P0 |
| C5 | UI-CHALLENGES-005 | AUTO-UI | P2 |
| C6 | UI-CHALLENGES-006 | AUTO-UI | P1 |
| C7 | UI-CHALLENGES-007, API-MS2-004 | AUTO-MIXED | P0 |
| C8 | API-MS2-005 | AUTO-API | P1 |
| C9 | UI-CHALLENGES-008 | AUTO-UI | P1 |
| C10 | UI-CHALLENGES-009 | AUTO-UI | P1 |
| C11 | API-MS2-006 | AUTO-API | P1 |
| C12 | UI-LEADERBOARD-001, API-MS6-003 | AUTO-MIXED | P1 |
| C13 | UI-REPUTATION-001, API-MS6-001 | AUTO-MIXED | P1 |
| D1 | UI-DEV-001 | AUTO-MIXED | P1 |
| D2 | UI-DEV-002 | AUTO-UI | P2 |
| D3 | UI-DEV-003 | AUTO-MIXED | P2 |
| D4 | UI-DEV-004 | AUTO-MIXED | P1 |
| D5 | UI-DEV-005, API-MS2-007 | AUTO-MIXED | P1 |
| D6 | UI-DEV-006 | AUTO-UI | P2 |
| D7 | UI-DEV-007 | AUTO-MIXED | P2 |
| D8 | UI-DEV-007 | AUTO-UI | P3 |
| D9 | UI-SUB-001 | AUTO-MIXED | P1 |
| D10 | UI-SUB-002 | AUTO-UI | P1 |
| D11 | UI-SUB-003, API-MS3-001 | AUTO-MIXED | P0 |
| D12 | UI-SUB-004, API-MS3-004 | AUTO-MIXED | P0 |
| D13 | API-MS3-005 | AUTO-API | P1 |
| D14 | UI-SUB-005, API-MS3-006 | AUTO-MIXED | P1 |
| D15 | UI-SUB-006 | AUTO-UI | P2 |
| D16 | UI-SUB-007 | AUTO-UI | P3 |
| D17 | UI-SUB-008 | AUTO-UI | P2 |
| D18 | UI-PROFILE-002, API-MS2-003 | AUTO-MIXED | P1 |
| D19 | UI-PROFILE-001 | AUTO-UI | P2 |
| E1 | UI-COMPANY-001 | AUTO-MIXED | P1 |
| E2 | UI-COMPANY-002, API-MS1-001 | AUTO-MIXED | P0 |
| E3 | UI-COMPANY-003, API-MS1-004 | AUTO-MIXED | P1 |
| E4 | API-MS1-005 | AUTO-API | P1 |
| E5 | UI-COMPANY-004, API-MS1-008 | AUTO-MIXED | P1 |
| E6 | UI-COMPANY-005, API-MS1-009 | AUTO-MIXED | P1 |
| E7 | UI-COMPANY-006, API-MS1-006 | AUTO-MIXED | P0 |
| E8 | API-MS1-007 | AUTO-API | P1 |
| E9 | UI-COMPANY-007, API-MS2-008 | AUTO-MIXED | P1 |
| E10 | UI-COMPANY-008 | AUTO-MIXED | P2 |
| E11 | API-MS1-010, UI-GUARD-002 | AUTO-MIXED | P1 |
| E12 | UI-COMPANY-009 | AUTO-UI | P1 |
| F1 | UI-EXPERT-001 | AUTO-MIXED | P1 |
| F2 | UI-EXPERT-002 | AUTO-UI | P2 |
| F3 | UI-EXPERT-003 | AUTO-MIXED | P1 |
| F4 | UI-EXPERT-004 | AUTO-MIXED | P2 |
| F5 | UI-EXPERT-005, API-MS4-003 | AUTO-MIXED | P0 |
| F6 | API-MS4-004 | AUTO-API | P1 |
| F7 | UI-EXPERT-006, API-MS4-007 | AUTO-MIXED | P1 |
| F8 | API-MS4-008 | AUTO-API | P1 |
| F9 | API-MS4-002 | AUTO-API | P1 |
| F10 | API-MS4-001 | AUTO-API | P2 |
| G1 | UI-ADMIN-001 | AUTO-MIXED | P1 |
| G2 | UI-ADMIN-002 | AUTO-MIXED | P2 |
| G3 | UI-ADMIN-001 | AUTO-UI | P3 |
| G4 | UI-GUARD-003 | AUTO-UI | P1 |
| H1-H10 | API-MS1-001..010 | AUTO-API | P1 |
| I1-I7 | API-MS2-001..008 | AUTO-API | P1 |
| J1-J10 | API-MS3-001..010 | AUTO-API | P1 |
| K1-K8 | API-MS4-001..008 | AUTO-API | P1 |
| L1-L7 | API-MS5-001..007 | AUTO-API/MANUAL-ENV | P1 |
| M1-M8 | API-MS6-001..008 | AUTO-API | P1 |
| N1 | API-GW-001 | AUTO-API | P0 |
| N2 | API-GW-002 | AUTO-API | P0 |
| N3 | E2E-FLOW-001 | AUTO-MIXED | P0 |
| N4 | E2E-FLOW-002 | AUTO-MIXED | P0 |
| N5 | E2E-FLOW-003 | AUTO-MIXED | P0 |
| N6 | E2E-FLOW-003 | AUTO-MIXED | P1 |
| N7 | E2E-FLOW-004 | AUTO-MIXED | P1 |
| N8 | UI-ERR-001, API-ERR-001 | AUTO-MIXED | P1 |
| N9 | E2E-FLOW-001/002/003 | AUTO-MIXED | P1 |
| N10 | UI-GUARD-002/003, API-GW-002 | AUTO-MIXED | P0 |

## 4. Outright untestable / environment-limited cases (must be explicit)

| Case | Why | How handled |
|---|---|---|
| MS5 real sandbox execution against arbitrary GitHub repos | Depends on sandbox runner/image availability, network, and repo contents; may be non-deterministic/heavy | Test API create/get/logs/similarity/AI error paths with controlled inputs; mark full sandbox run as ENV-LIMITED if runner unavailable |
| MS5 AI summarize success with real model | Depends on external AI provider/model config | Test endpoint reachability + 503/valid response handling; record actual outcome |
| GitHub/Google OAuth IdP login | Keycloak realm has no IdP configured (UI states this) | Assert UI shows "not configured" note; do not fake OAuth |
| Email delivery/password reset | No SMTP/reset flow implemented in UI | Confirm no flow exists; mark N/A |
| Real payment/prize payout | No payout integration in codebase | N/A |
| RabbitMQ async side effects end-to-end (every event consumer) | Requires event wiring/consumers beyond visible UI; some flows async | Verify observable state changes where present; otherwise API-level verification and document |

## 5. Execution order

1. Smoke: gateway/keycloak/frontend up.
2. Auth/session guards.
3. API contract/CRUD E2E per service (MS1..MS6) with cleanup.
4. UI role journeys (developer/company/expert/admin).
5. Cross-service business flow: create/publish challenge -> apply -> submit -> verdict -> evaluate -> winner/reputation.
6. Negative/edge cases.
7. Re-run full suite and fix defects.

## 6. Pass/fail criteria

- All AUTO tests pass.
- No critical/high defect left unfixed without explicit documented blocker.
- Every inventory row is mapped to test(s) or an explicit limitation.
- Traceability matrix updated with final status.
