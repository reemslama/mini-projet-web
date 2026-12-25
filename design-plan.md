---
title: Arène — Astryx Neutral React Frontend Design Plan
date: 2026-12-25
tags:
  - arene
  - frontend
  - astryx
  - react
  - design-plan
status: plan
branch: feat/astryx-react-frontend
sources:
  - handoff.md
  - TASK.md
  - Frontend/AGENTS.md
  - Frontend/docs/Design/DESIGN.md
  - docs/Document-technique.md
  - docs/MS7-spec.md
  - contracts/
---

# Arène — Astryx Neutral React Frontend Design Plan

> [!abstract] Goal
> Delete the unusable React UI and rebuild from Astryx templates as one fully working React 19 + **Astryx Neutral** (`@astryxdesign/theme-neutral`) application that compiles cleanly and drives every screen from the real Arène microservices through the API Gateway with honest loading, empty, error, and success states.

> [!danger] Decision: full UI rebuild, not a patch
> The previous React implementation is **discarded**, not kept. Its landing page is a generic stack of three cards that does not read as a landing page, and its shared frame, `Table` usage, and model mappings are broken (208 TypeScript errors). We keep **only the non-UI infrastructure**: Astryx dependencies/theme/CSS layers, `src/api-clients/`, and `src/core/` (HTTP, auth, config, models). Every screen is scaffolded from `bunx astryx template <id>` and rebuilt around real API data.

> [!success] Pulled from `main` first
> `origin/main` (`db57278`, Keycloak soumission #32) is merged into `feat/astryx-react-frontend` via `0a75cf2`. Conflicts were limited to 7 deleted Angular client files and resolved by keeping the React client.

## 1. What the platform is

**Arène** is a hackathon and bounty platform (module *Applications Web Distribuées · MT-41*). A company publishes a challenge with acceptance criteria, deadline, and prize podium; developers register and submit a GitHub repository; an automated verification engine freezes the commit, runs sandbox tests, and checks similarity; an expert jury scores submissions against weighted rubrics and declares winners; reputation and rankings are derived from outcomes.

| Actor | Keycloak role | Main jobs |
| --- | --- | --- |
| Developer | `DEVELOPER` | Browse/register, teams, submit repo, track verification & verdict |
| Company | `COMPANY` | Create/publish challenges, monitor applications/submissions, assign jury |
| Expert | `EXPERT` | Review passing submissions, score rubrics, declare winners |
| Admin | `ADMIN` | Oversight, moderation (MS7 spec only), inherits all role checks |

End-to-end flow:

```text
COMPANY -> MS1 create DRAFT challenge -> publish
DEVELOPER -> MS2 application/register -> MS3 create submission -> submit (freeze commit)
MS3 -> MS5 sandbox verification + similarity -> verdict
EXPERT -> MS4 weighted evaluation -> leaderboard -> declare winners
MS4 -> MS6 badges/reputation/rankings -> MS1 close challenge
```

Backend topology (Gateway `http://localhost:8080`, `/msN/**` → service stripping `/msN`):

| Service | Port(s) | Responsibility | Data |
| --- | --- | --- | --- |
| MS1 Challenges | 8081 / 8091 | Challenges, criteria, prizes, publish, status | H2 seeded |
| MS2 Participants | 8082 / 8092 | Users, teams, applications (`/api/users`, `/api/applications`) | MySQL |
| MS3 Soumissions | 8083 / 8093 | Submissions, commit freeze, verdict | H2 |
| MS4 Évaluation | 8084 / 8087 | Experts, evaluations, rubrics, leaderboard, winners | MySQL + RabbitMQ |
| MS5 Vérification | 8085 / 8095 | Sandbox verdict, logs, similarity, AI summary | H2 (pgvector target) |
| MS6 Réputation | 8086 / 8096 | Profiles, badges, rankings, events | H2 seeded |
| MS7 Enterprises/Moderation | 8088 (spec) | Enterprises & disputes | **Not implemented** |

Keycloak: `http://localhost:8180`, realm `arene`, browser-facing issuer `http://localhost:8180/realms/arene` (see `docker-compose.yml`, `Backend/soumission/src/main/resources/application.properties`). Gateway CORS currently allows `http://localhost:4200` and `http://127.0.0.1:*`.

## 2. Baseline diagnosis — evidence the previous UI must go

`cd Frontend && bun run typecheck` → **208 errors in 9 files**. The problems are structural, not isolated bugs:

| Problem | Evidence | Resolution in rebuild |
| --- | --- | --- |
| Landing page is not a landing page | `Frontend/src/features/public/LandingPage.tsx` = generic 3-card stack, no hero, no visual hierarchy, no CTA path | Scaffold `side-gallery` and build a real marketing landing (see §4) |
| Wrong Astryx `Table` API | `<Table.Header>/<Table.Row>/<Table.Head>/<Table.Cell>` used across 6 pages; Astryx exports `TableHeader`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell` or data-driven `data`/`columns` | New pages use `astryx component Table` / `TablePaginatedTable` / `TableFilterableTable` blocks from day one |
| Wrong domain model fields | `prizeAmount`/`currency` on `Challenge` (actually from `prizes`), `companyId` (actually `enterpriseId`), criterion `title`/`criteria` (actually `description`/`testCommand`), `Prize` has `rank`/`amount` | Derive all types from `src/api-clients/*/api.types.ts`; never hand-invent fields |
| Generic UI frame | `Frontend/src/app/layouts.tsx`, `Frontend/src/app/ui.tsx` built from nested `Stack`/`Button` navigation | Delete; scaffold `AppShell` + `TopNav` + `SideNav` + `MobileNav` per `astryx docs layout` |
| Auth inert by default | `KEYCLOAK_ENABLED = isRecord(runtime["keycloak"])`; default URL `http://localhost:8080/auth` collides with Gateway | Default `http://localhost:8180`, realm `arene`, opt-out enabled, `check-sso` + PKCE with anonymous fallback |
| CORS origin mismatch | Gateway allows `:4200`, Bun dev server serves `:3000` | Add `http://localhost:3000` to Gateway `globalcors` |
| TypeScript 7 breaks Astryx doctor | `astryx doctor`: `core-props` unchecked (TS 7 lacks `createProgram`) | Pin `typescript@6` in `Frontend/package.json` |
| No automated tests | No `*.test.tsx` in `Frontend/src` | Add `bun test` specs for HTTP/auth/view-state |
| Angular leftovers | `Frontend/arene/{Dockerfile,nginx.conf,arene-config.js,.dockerignore}` + `docker-compose.yml` `frontend` image | Remove Angular remnants and repoint compose to Bun React build |
| MS7 scope gap | `docs/MS7-spec.md` spec only | Honest "not available" state for disputes/enterprises; no fake admin data |

Astryx setup itself is healthy: `bunx astryx doctor` passes 24 checks (`@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@astryxdesign/cli` v0.7.35 installed; agent docs in `Frontend/AGENTS.md`, `Frontend/CLAUDE.md`, `Frontend/GEMINI.md`).

### Files deleted in Phase 1 (no patching, no reuse)

```text
Frontend/src/APITester.tsx
Frontend/src/App.tsx
Frontend/src/app/App.tsx
Frontend/src/app/layouts.tsx
Frontend/src/app/ui.tsx
Frontend/src/logo.svg
Frontend/src/react.svg
Frontend/src/features/**            (all 19 screens)
Frontend/arene/*                    (Angular Dockerfile, nginx.conf, arene-config.js, .dockerignore)
```

### Files kept (infrastructure only)

```text
Frontend/src/api-clients/ms{1..6}-*/  (typed clients + generated api.types.ts)
Frontend/src/core/api/{http,errors,query}.ts
Frontend/src/core/auth/{auth,guards}.tsx
Frontend/src/core/config/environment.ts
Frontend/src/core/models/arena.models.ts
Frontend/src/astryx-themes.ts
Frontend/src/index.css / index.html / frontend.tsx / index.ts
Frontend/AGENTS.md / CLAUDE.md / GEMINI.md
```

## 3. Target stack and Astryx conventions

- **Runtime/build:** Bun + `bun --hot src/index.ts` (dev), `bun run build.ts` (static `Frontend/dist`).
- **UI:** React 19, `@astryxdesign/core@0.7.35`, `@stylexjs/stylex@0.19.2`, `@astryxdesign/theme-neutral@0.7.35`, `@astryxdesign/cli@0.7.35`, `react-router-dom@7`, Tailwind v4 token bridge.
- **Theme:** generated `Frontend/src/astryx-themes.ts` imported once; `<Theme theme={themes[defaultThemeSlug]}>` at root (`Frontend/src/frontend.tsx`). Neutral theme is the approved "natural Astryx" look: restrained true-neutral grays, no custom `:root` color overrides, no Neo Violet hex values.
- **CSS layers:** canonical declaration in `Frontend/src/index.html` and consolidated imports in `Frontend/src/index.css`: `@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;` plus `reset.css`, `astryx.css`, `tailwind-theme.css`, and `:where(html:not([data-theme])) { color-scheme: light; }`.
- **Astryx rules (from `Frontend/AGENTS.md`, `astryx docs principles`, `astryx docs layout`):**
  1. Start every page from `bunx astryx build "<idea>"` + `bunx astryx template <id> <path>`; keep template frame, gap, padding.
  2. No raw `<div>`/`<span>`; use `Stack`, `VStack`, `HStack`, `Grid`, `Layout`, `Section`, `Text`, `Heading`.
  3. `AppShell` for authenticated workspace; `TopNav` + `SideNav` + `MobileNav` navigation with `LinkProvider`/`useLinkComponent` for React Router.
  4. Dense data = `Table` (columns) or `List`/`Item` (single line), edge-to-edge with dividers; `Card` only for widgets, galleries, discrete items; `Badge` for counts/enumerated status only.
  5. Semantic tokens or `xstyle` StyleX / token-backed Tailwind; no raw hex/px, no `style={{...}}`, no `@apply`, no imported custom `.css` per page.
  6. Controlled inputs (`value` + `onChange`); booleans `is*`/`has*`; `label` prop for `Button`, `Badge`, `TextInput`, `Tab`.
  7. Run `bunx astryx doctor --built Frontend/dist` before delivery; fail the gate on any error.

## 4. Landing page — what it must actually look like

Scaffold `bunx astryx template side-gallery` for the hero (asymmetric split, not a centered 3-card stack), then add sections in one continuous page rhythm under a public `TopNav` (`shell-top-nav` frame):

```text
AppShell (no sideNav) · TopNav: Arène brand | Challenges · Leaderboard · How it works | Sign in / Open workspace
│
├─ HERO — side-gallery frame
│   Left copy column: eyebrow ("Hackathons & bounties"), headline ("Ship code that wins real prizes"),
│     supporting blurb, paired CTAs (Explore challenges / Create a challenge), divider + 3 StatBlocks
│     (live counts derived from MS1 challenges + MS6 rankings, never hardcoded)
│   Right column: asymmetric clustered image collage (AspectRatio tiles) — 4-view gallery,
│     not a generic stock banner
│
├─ FEATURED CHALLENGES — library / Card Grid frame
│   Section heading + "View all challenges" link, status/tag filter toggles,
│   uniform challenge tiles from MS1 GET /ms1/api/challenges?size=6 (title, tags, deadline, prize from /prizes),
│   each linking to /challenges/:id; one honest EmptyState / Skeleton / Banner per state
│
├─ HOW IT WORKS — 4-step band (Stepper / Grid)
│   Publish a challenge → Register your team → Submit a repo (freeze commit) → Verify & judge
│   Copy describes the real MS1→MS2→MS3→MS5→MS4→MS6 flow, no invented features
│
├─ LEADERBOARD TEASER — table / TablePaginatedTable frame
│   Top 5 from MS6 GET /ms6/api/rankings, link to /leaderboard; no fixture scores
│
└─ FOOTER — minimal platform links + role entry points
```

Hero and text stay in a `Layout` content column capped at 960; challenge cards and leaderboard use full width of their region. No `Card`-wrapped dense lists, no stacked card columns as a substitute for a landing page.

## 5. Shell, layout and visual system

```text
Public shell: AppShell (no sideNav)
  TopNav: Arène brand, Challenges, Leaderboard, Sign in / user menu
  Layout contentWidth 960 for hero and text; grid for challenge cards
  Footer: minimal links

Authenticated shell: AppShell (topNav + sideNav + mobileNav)
  TopNav: brand, primary workspace context, user avatar/menu, logout
  SideNav: role-filtered groups (Developer / Company / Expert / Admin) + Profile + Reputation
  LayoutContent: full-width tables for dense data, capped 640 column for forms, 960 for mixed detail
```

State surfaces (one per region, never stacked):

| State | Astryx component | Rule |
| --- | --- | --- |
| Loading | `Skeleton` (table rows / card skeletons matching final geometry) + `Spinner` only for inline actions | No centered spinner for page loads |
| Empty | `EmptyState` with reason + next action | Never silent blank region |
| Error | `Banner` status error + retry `Button`, or `EmptyState` inline in data region | Show normalized `ApiError.message`; keep filters/inputs |
| Destructive/irreversible action | `AlertDialog` confirmation | Publish, cancel, withdraw, accept/reject, declare winners, submit |
| Success | `Toast` | Show only after server 2xx |

Domain statuses are enumerated strings only (`DRAFT/PUBLISHED/IN_PROGRESS/JUDGING/CLOSED/CANCELLED`, submission `DRAFT/SUBMITTED/VERIFYING/PASSED/REJECTED/WITHDRAWN`, application `PENDING/ACCEPTED/REJECTED/WITHDRAWN`, verification `QUEUED/RUNNING/COMPLETED/ERROR`, verdict `PASS/FAIL`). Never invent statuses or display fixture values.

Responsive: `AppShell` `mobileNav` breakpoint for navigation, `Grid columns={{minWidth, max}}` for reflow, `Table` horizontally scrolls with `List hasDividers` mobile switch for phone-first pages.

## 6. Route → Astryx template map

Every screen is scaffolded from a real Astryx template id (verified via `bunx astryx template --list --type page`), then populated with real API data.

| Route | Guard | Scaffold template | Data source | Primary actions |
| --- | --- | --- | --- | --- |
| `/` | public | `side-gallery` (+ `library`, `table` sections) | MS1 list, MS6 rankings | Hero CTAs, featured challenges, leaderboard teaser |
| `/challenges` | public | `table-page` / `library` | MS1 `list(tag,status,minPrize,page,size)` | Filters, pagination, open detail |
| `/challenges/:id` | public | `product-detail` / `detail-page` | MS1 `get`, `criteria`, `prizes`; MS2 applications | URL-synced tabs, register (`POST /ms2/api/challenges/{id}/applications`) with confirm |
| `/leaderboard` | public | `table-page` | MS6 `GET /ms6/api/rankings?skill=` | Skill filter, pagination |
| `/dev` | `DEVELOPER` | `dashboard-scorecard` | MS2 applications, MS1 challenges, MS3 submissions, MS6 profile | Attention queue, stats, recent submissions |
| `/dev/registrations` | `DEVELOPER` | `table` | MS2 `GET /api/applications?deposantId=` | Withdraw (`DELETE /api/applications/{id}`) + confirm |
| `/dev/teams` | `DEVELOPER` | `table-grouped` + `form-two-column` | MS2 `GET /api/users/{id}/teams` | Create team, invitations (honest unsupported-state if endpoint absent) |
| `/dev/submissions/new` | `DEVELOPER` | `form-two-column` / `contact-form` | MS3 `POST /api/submissions`, `POST /{id}/submit` | Repo URL/branch/SHA validation, freeze acknowledgement, submit |
| `/dev/submissions/:id` | `DEVELOPER` | `detail-page` | MS3 `get`, `getVerdict`; MS5 `get`, `logs`, `getSimilarity` | Manual refresh (no fake polling), copy SHA, logs |
| `/company` | `COMPANY` | `dashboard-scorecard` | MS1 challenges, MS2 applications | Accept/reject applications, create challenge |
| `/company/challenges/new`, `/:id/edit` | `COMPANY` | `form-wizard` | MS1 `create/update`, `setCriteria`, `setPrizes`, `publish` | 5-step editor, draft save, publish confirm |
| `/company/monitoring` | `COMPANY` | `table-inbox` | MS2 applications, MS3 submissions, MS4 jury/evaluations | Challenge selector, URL-synced tabs, accept/reject |
| `/expert` | `EXPERT` | `incident-console` | MS3 submissions/verdicts, MS5 similarity, MS4 evaluations | Filter queue (All/Flagged/Mine), open review |
| `/expert/review/:id` | `EXPERT` | `work-item-detail` | MS3/MS5 report, MS4 `createEvaluation`, `declareWinners` | Score rubric, weighted preview, submit evaluation, declare winners confirm |
| `/expert/leaderboard` | `EXPERT` | `table-comparison` | MS4 `listExperts`, `getWinners`; MS6 rankings | Skill filter, evaluator table, winners podium |
| `/profile` | auth | `settings` | MS2 `getUser`/`updateUser`; MS6 `profile`/`badges` | Edit display name/bio/github, save via API |
| `/reputation/:id` | auth | `dashboard-composition` | MS6 `profile`, `badges`, `rankings` | Skill filter, badges, ranking, history |
| `/admin` | `ADMIN` | `dashboard-alert-rail` | MS1 list, MS6 profiles/events, Gateway/Actuator health | Honest MS7-disabled banner; no fixture disputes |
| `/forbidden`, `/500`, `*` | public | `blank` | none | Recovery actions (Back to challenges / Go home / Retry) |

Authenticated workspace frame: `shell-nav` (`AppShell` + `TopNav` + `SideNav` + `MobileNav`). Public auth entry: `login-card` or `login-sso` for Keycloak redirect. `ADMIN` inherits all roles in `useAuth().hasRole`. Guards preserve `?returnUrl=`.

## 7. API integration contract

Typed clients in `Frontend/src/api-clients/ms{1..6}-*/` already match the implemented controllers (reconciled in `e9e169a`), unlike the older Angular handoff notes:

- **MS1** `/ms1/api/challenges`: list/create/get/update/delete, `POST /{id}/publish`, `PATCH /{id}/status?status=`, `GET/PUT /{id}/acceptance-criteria`, `GET/PUT /{id}/prizes`. Prizes live in the prizes endpoint, not on `Challenge`.
- **MS2** `/ms2/api`: `/users`, `/users/{id}/teams`, `/applications`, `/applications/{id}`, `/challenges/{id}/applications`. No `/api/developers` or `/api/teams` create endpoints; teams UI must reflect that gap honestly or add backend endpoints.
- **MS3** `/ms3/api/submissions`: create, list (requires `challengeId`), get, `POST /{id}/submit?commitSha=&deadline=`, `GET/PUT /{id}/verdict`.
- **MS4** `/ms4`: `/experts/*`, `/evaluations/*`, `/evaluations/rubrics`, `/evaluations/leaderboard/{challengeId}`, `/evaluations/winners/{challengeId}`. No `/api` prefix.
- **MS5** `/ms5/api`: `/verifications`, `/verifications/{id}/logs`, `/similarity/analyze`, `/similarity/{submissionId}`, `/ai/summarize/{submissionId}`. Local stub/fixture/AI-disabled modes must render real error or pending states.
- **MS6** `/ms6/api`: `/developers/{id}/reputation`, `/developers/{id}/badges`, `/rankings` (returns `List<RankingEntry>`), `/reputation/events`.
- **MS7**: spec only; company `enterpriseId` and admin disputes have no backend. Show explicit unavailable states, never fabricated records.

HTTP layer (`Frontend/src/core/api/http.ts`): `Authorization: Bearer` on API calls, single 401 refresh + retry, normalized `ApiError` with `status/code/message`, 403 → `/forbidden`. Attach `AbortSignal` on every `useEffect` fetch to prevent stale updates; derive one `ViewState` (`loading | ready | empty | error`) per surface.

Identity mapping: Keycloak `sub` → MS2 user (`Utilisateur`) and MS6 profile. Resolve on auth success via `GET /ms2/api/users` (match `keycloakId`/`email`/`username`) and store `backendUserId` in `AuthUser`; surfaces that need it must show an honest "identity not linked" state if no match exists.

CORS: add `http://localhost:3000` (Bun dev) to `Backend/api-gateway/src/main/resources/application.properties` `globalcors.allowed-origins` alongside `http://localhost:4200`, or proxy `/msN/**` through `Frontend/src/index.ts`; document chosen option.

## 8. Auth configuration

- `KEYCLOAK_CONFIG` defaults: `url: http://localhost:8180`, `realm: arene`, `clientId: arene-frontend`, `roleClaimPath: realm_access.roles`.
- `window.__ARENE_CONFIG__` overrides remain supported for other environments; `Frontend/arene-config.js` (or a new `Frontend/public/config.js`) can provide local overrides.
- Keep `KEYCLOAK_ENABLED` opt-out rather than opt-in so login works out of the box, with `check-sso` + PKCE S256 and silent anonymous fallback when Keycloak is unreachable.
- Canonical role names `DEVELOPER`, `COMPANY`, `EXPERT`, `ADMIN` (matching MS3 `SecurityConfig.java`); accept uppercase claims and map case-insensitively; `ADMIN` inherits all roles.

## 9. Implementation phases

### Phase 0 — Tooling and cleanup (~20 min)

1. Pin `typescript@6` in `Frontend/package.json` and run `bun install`; confirm `bunx astryx doctor` reports `core-props` checked.
2. Delete Angular leftovers `Frontend/arene/{Dockerfile,nginx.conf,arene-config.js,.dockerignore}` and their untracked `node_modules`; update `docker-compose.yml` `frontend` service to build the Bun React app.
3. Fix `Frontend/index.html` title to `Arène`; remove `APITester.tsx`, `logo.svg`, `react.svg`, and default `src/App.tsx` / `src/app/App.tsx`.
4. Update Gateway CORS for `http://localhost:3000` and Keycloak defaults to `http://localhost:8180`.

### Phase 1 — Delete old UI, scaffold Astryx frame & shared kit (~45 min)

1. **Delete `Frontend/src/app/{layouts,ui}.tsx` and all `Frontend/src/features/**`** — no reuse, no patching.
2. Run `bunx astryx build "Arène hackathon platform with role workspace"` and `bunx astryx template shell-nav` + `shell-top-nav` to get canonical frames.
3. Build `src/app/layouts.tsx` from scratch with `AppShell` + `TopNav` + `SideNav` + `MobileNav` + `LinkProvider` (public vs authenticated).
4. Build `src/app/ui.tsx` from scratch with Astryx-native `PageHeader` (`Section` + `Heading` + `Text`), `StateView` (`Skeleton`/`EmptyState`/`Banner`), `DataTable` (`Table` data-driven with `columns`), and `ConfirmAction` (`AlertDialog`).
5. Add `src/app/view-state.ts` (`useAsyncData` with AbortController, retry, `loading|ready|empty|error`) and `src/core/auth/identity.ts` (Keycloak `sub` → MS2 user id).

### Phase 2 — Rebuild every screen from templates with real API data (~2–3 h)

1. **Landing first** (`/`): scaffold `side-gallery`, build asymmetric hero + real StatBlocks, `library` featured challenges, 4-step "How it works", `table` leaderboard teaser. Verify visually before moving on.
2. Public: Challenges (`table-page`), Challenge detail (`product-detail`), Leaderboard (`table-page`).
3. Developer: Dashboard (`dashboard-scorecard`), Registrations (`table`), Teams (`table-grouped`), Submission form (`form-two-column`), Submission detail (`detail-page`).
4. Company: Dashboard (`dashboard-scorecard`), 5-step Challenge editor (`form-wizard`), Monitoring (`table-inbox`).
5. Expert: Queue (`incident-console`), Review (`work-item-detail`), Expert leaderboard (`table-comparison`).
6. Shared/Admin: Profile (`settings`), Reputation (`dashboard-composition`), Admin (`dashboard-alert-rail`), Error pages (`blank`).
7. Every type imported from `api-clients/*/api.types.ts` or generated models; no hand-invented fields, no fixture copy.

### Phase 3 — Tests and verification (~45 min)

1. Add `bun test` specs for `http.ts` (401 refresh retry, 403, error normalization, query strings), `auth.tsx` role mapping, and `useAsyncData` state transitions with mocked `fetch`.
2. Run `bun run typecheck`, `bun test`, `bun run build`, `bunx astryx doctor --built Frontend/dist`.
3. Start Gateway + MS1/MS3/MS5/MS6 (+ Keycloak/MySQL for MS2/MS4 when available) and smoke-test public → auth → register → submit → verify → review → winners → reputation end to end.
4. Browser check at 390 / 768 / 1440 px; confirm no console errors, no raw `<div>` style hacks, no fixture copy, accessible focus/keyboard states.

## 10. Acceptance criteria

- [x] Previous UI files listed in §2 are gone; every page is template-derived.
- [x] Landing page has a real asymmetric hero, featured challenges, "how it works", and leaderboard teaser — not a 3-card stack.
- [x] `cd Frontend && bun run typecheck` → 0 errors (49 files).
- [x] `cd Frontend && bun test` → 31 pass, 0 fail.
- [x] `cd Frontend && bun run build` → clean static bundle in `Frontend/dist`.
- [x] `cd Frontend && bunx astryx doctor --built dist` → 28 pass, 0 warn, 0 fail.
- [x] All Astryx rules satisfied: 0 raw `<div>`/`<span>`, 0 inline `style={{...}}`, no raw hex/px, semantic tokens only, template-derived layout.
- [ ] Every screen renders real Gateway data with one honest loading/empty/error state per surface; no fixtures, no "pending API" copy, no fake success (code wired; live Gateway smoke test pending).
- [ ] Keycloak login/logout + role guards work against `http://localhost:8180/realms/arene` (configured; live Keycloak smoke test pending).

## 11. Verification log (2026-12-25)

| Gate | Result |
| --- | --- |
| `bun run typecheck` | 0 errors in 49 files |
| `bun test` | 31 pass, 0 fail (51 assertions) |
| `bun run build` | `dist/index.html` + JS 1.64 MB + CSS 476 KB |
| `bunx astryx doctor` | 26 pass, 0 warn, 0 fail |
| `bunx astryx doctor --built dist` | 28 pass, 0 warn, 0 fail |
| Production server smoke | `/` 200, SPA fallback `/challenges/abc` 200, JS chunk 200 |
| Raw `<div>`/`<span>`/inline style sweep | 0 matches |

## 12. References

- `Frontend/AGENTS.md` / `Frontend/CLAUDE.md` — generated Astryx agent conventions (v0.7.35).
- `bunx astryx docs getting-started`, `principles`, `layout`, `use-a-theme`, `bunx astryx component <Name>`, `bunx astryx template --list --type page` — CLI reference.
- `handoff.md`, `TASK.md`, `Frontend/docs/Design/DESIGN.md`, `Frontend/docs/Design/implementation-notes.md` — platform, screen catalog, and prior design decisions.
- `docs/Document-technique.md`, `docs/MS7-spec.md`, `contracts/*.openapi.yaml` — backend architecture and contracts.
