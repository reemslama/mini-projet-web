# Arène — Design System & Angular 21 Frontend Documentation

UI library: **Zard UI** · Framework: **Angular 21 (standalone, signals)** · Styling: **Tailwind CSS** · Auth: **Keycloak OIDC** · API: **Gateway `http://localhost:8080`**

> Note: Zard UI is a copy-into-your-project library (shadcn-style). Check the exact CLI commands and component names on zardui.com before installing, as they may have changed.

## 1. Principles

1. **Competitive, not corporate.** The platform is an arena: dark-first, high-contrast, monospace accents for technical data (SHAs, logs, scores), gold for prizes and winners.
2. **Status is the language.** Challenge, submission and verification states are always shown with the same badge, color and icon everywhere.
3. **Never fabricate.** If the OpenAPI contract has no field or endpoint for something, the UI shows a clearly marked placeholder and the gap is logged in section 12.
4. **Every async view has four states:** loading, empty, error, success.
5. **Irreversible actions confirm.** Publish, cancel, withdraw, declare winners.

## 2. Design Tokens

Zard UI uses CSS variables (shadcn convention). Define them once in `src/styles.css`; components pick them up automatically.

### 2.1 Color palette (dark default)

| Token | Dark | Light | Usage |
| --- | --- | --- | --- |
| `--background` | `#0B0F14` | `#FFFFFF` | Page background |
| `--foreground` | `#E6EDF3` | `#0B0F14` | Body text |
| `--card` | `#111820` | `#F7F8FA` | Cards, panels |
| `--muted` | `#18212B` | `#EEF1F5` | Subtle surfaces, table stripes |
| `--muted-foreground` | `#8B98A5` | `#5B6673` | Secondary text |
| `--border` | `#233040` | `#DDE3EA` | Borders, dividers |
| `--primary` | `#F5B301` | `#D99A00` | Arena gold: main actions, prizes |
| `--primary-foreground` | `#1A1300` | `#1A1300` | Text on primary |
| `--secondary` | `#1E2A38` | `#E4E9F0` | Secondary buttons |
| `--accent` | `#22D3EE` | `#0891B2` | Links, focus highlights, tech accents |
| `--destructive` | `#EF4444` | `#DC2626` | Errors, cancel, reject |
| `--success` | `#22C55E` | `#16A34A` | PASS, success |
| `--warning` | `#F59E0B` | `#D97706` | Similarity warnings, deadlines near |
| `--info` | `#3B82F6` | `#2563EB` | In progress, verifying |
| `--ring` | `#22D3EE` | `#0891B2` | Focus ring |

```css
:root.dark {
  --background: #0B0F14;
  --foreground: #E6EDF3;
  --card: #111820;
  --primary: #F5B301;
  --primary-foreground: #1A1300;
  --accent: #22D3EE;
  --destructive: #EF4444;
  --success: #22C55E;
  --warning: #F59E0B;
  --info: #3B82F6;
  --border: #233040;
  --ring: #22D3EE;
  --radius: 0.5rem;
}
```

Semantic colors (`success`, `warning`, `info`) are not in Zard's default set, so add them to the Tailwind theme (`@theme inline` in Tailwind v4, or `tailwind.config` in v3).

### 2.2 Typography

| Role | Font | Notes |
| --- | --- | --- |
| UI & body | **Inter** | 14px base |
| Headings | **Inter** (semibold/bold), tight tracking |  |
| Code, SHAs, logs, scores | **JetBrains Mono** | Always for commit SHA, test counts, logs |

| Style | Size / line height | Weight |
| --- | --- | --- |
| Display (landing hero) | 48 / 52 | 700 |
| H1 | 30 / 36 | 700 |
| H2 | 24 / 32 | 600 |
| H3 | 18 / 28 | 600 |
| Body | 14 / 22 | 400 |
| Small / caption | 12 / 16 | 500 |
| Mono | 13 / 20 | 400 |

### 2.3 Spacing, radius, elevation

- **Spacing:** Tailwind 4px scale; page padding 16 (mobile) / 24 (tablet) / 32 (desktop); card padding 20; section gap 24.
- **Radius:** `--radius: 8px`; badges full-round; inputs and buttons 8px; modals 12px.
- **Elevation:** minimal shadows in dark mode; use border + slightly lighter surface instead. Light mode may use `shadow-sm`.
- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`. Max content width 1280px.

### 2.4 Iconography and motion

- Icons: Lucide (`lucide-angular`), 16px inline, 20px in navigation.
- Motion: 150ms ease-out for hover/focus, 200ms for dialogs and sheets. Respect `prefers-reduced-motion`.

## 3. Status Badge System

One `StatusBadgeComponent` with a `kind` and `value` input, mapped centrally in `shared/ui/status-badge/status-map.ts`.

### Challenge status

| Status | Color | Icon | Label |
| --- | --- | --- | --- |
| `DRAFT` | muted | `pencil` | Draft |
| `PUBLISHED` | accent | `megaphone` | Open |
| `IN_PROGRESS` | info | `play` | In progress |
| `JUDGING` | warning | `scale` | Judging |
| `CLOSED` | success | `flag` | Closed |
| `CANCELLED` | destructive | `ban` | Cancelled |

### Submission status

| Status | Color | Icon |
| --- | --- | --- |
| `DRAFT` | muted | `file-pen` |
| `SUBMITTED` | accent | `send` |
| `VERIFYING` | info (animated spinner) | `loader` |
| `PASSED` | success | `check-circle` |
| `REJECTED` | destructive | `x-circle` |
| `WITHDRAWN` | muted | `undo-2` |

### Verification verdict

`PASS` (success), `FAIL` (destructive), `PENDING` (info, spinner). A **similarity warning** is a separate warning badge and never replaces the verdict, since it does not reject a submission.

## 4. Component Inventory

### 4.1 Zard UI components to install

From Zard UI, use for: **button**, **input**, **textarea**, **select**, **checkbox**, **radio/switch**, **form field/label**, **card**, **badge**, **tabs**, **table**, **pagination**, **dialog** and **alert-dialog** (confirmations), **sheet** (mobile filters/nav), **dropdown-menu**, **tooltip**, **popover**, **avatar**, **skeleton**, **toast/sonner**, **alert**, **progress**, **breadcrumb**, **accordion**, **calendar/date-picker**, **separator**, **command** (global search).

If a component is missing in your Zard version, build it in `shared/ui` using Angular CDK + Tailwind and the same tokens.

### 4.2 Custom Arène components (`shared/ui`)

| Component | Purpose | Key inputs |
| --- | --- | --- |
| `StatusBadge` | Unified badges (section 3) | `kind`, `value` |
| `ChallengeCard` | Discovery grid card | `challenge` |
| `PrizePodium` | Top-3 prize display (gold/silver/bronze) | `prizes` |
| `DeadlineCountdown` | Time left, turns warning < 24h | `deadline` |
| `TagChip` / `TagFilter` | Tag display and multi-select | `tags` |
| `PageHeader` | Title, breadcrumb, primary actions | `title`, `actions` |
| `DataTable` | Wrapper on Zard table with sort, pagination, empty/error/loading | `columns`, `page` |
| `StatCard` | KPI tile on dashboards | `label`, `value`, `trend?` |
| `EmptyState` | Icon, message, call to action | `title`, `cta?` |
| `ErrorState` | Error message with retry | `error`, `retry` |
| `ConfirmDialog` | Reusable destructive confirmation | `title`, `message`, `confirmLabel` |
| `RepoLink` | GitHub URL, branch, short SHA in mono, copy button | `url`, `branch`, `sha` |
| `VerificationReport` | Verdict, test counts, coverage, duration, logs | `result` |
| `LogViewer` | Mono, scrollable, copyable logs | `text` |
| `SimilarityAlert` | Warning panel for jury | `warning` |
| `ScoreSlider` / `CriteriaForm` | Weighted rubric input with live total | `criteria` |
| `LeaderboardTable` | Rank, avatar, score, trend; top 3 highlighted | `rows` |
| `BadgeIcon` | Earned reputation badge | `badge` |
| `RoleGate` | Structural directive/component showing content by role | `roles` |
| `ThemeToggle` | Dark/light | none |

## 5. Layout & Navigation

### Shells

1. **Public shell** (anonymous): top navbar (logo, Challenges, Leaderboard, Login), footer.
2. **App shell** (authenticated): collapsible left sidebar (role-based) + top bar (global search, notifications placeholder, theme toggle, user menu). On mobile, the sidebar becomes a `sheet`.

### Role-based navigation

| Role | Sidebar items |
| --- | --- |
| Company | Dashboard, My Challenges, Create Challenge, Leaderboards, Profile |
| Developer | Dashboard, Browse Challenges, My Registrations, My Teams, My Submissions, Reputation, Leaderboards, Profile |
| Expert | Dashboard, Evaluations, Leaderboards, Profile |
| Admin | Overview, Users, Disputes, plus access to all above |

## 6. Screen Inventory

| Module | Screens | Route |
| --- | --- | --- |
| Public | Landing, Challenge list, Challenge details, Global leaderboard | `/`, `/challenges`, `/challenges/:id`, `/leaderboard` |
| Auth/Profile | Profile (role-adaptive), edit profile | `/profile` |
| Developer | Dashboard, registrations, teams (list/detail), submission form, submission detail, reputation | `/dev/**` |
| Company | Dashboard, challenge list, challenge editor (stepper), challenge monitoring (registrations, submissions, ranking) | `/company/**` |
| Verification | Verification result panel (embedded in submission and expert views) | component |
| Expert | Evaluation queue, challenge jury view, submission review, rubric form, leaderboard + declare winners | `/expert/**` |
| Reputation | Developer reputation profile, global ranking with skill filter | `/reputation/:id`, `/leaderboard` |
| Admin | Overview, user moderation, dispute list/detail | `/admin/**` |
| System | 403, 404, 500, session expired | `/forbidden`, `**` |

### Key screen specifications

**Challenge list.** Sticky filter bar (search, tags multi-select, status select) above a responsive card grid (1/2/3 columns). Pagination at the bottom using `content`, `totalElements`, `totalPages`, `number`, `size`. Filters sync to query params so URLs are shareable.

**Challenge details.** Hero (title, company, status badge, deadline countdown, primary CTA), then tabs: Overview, Requirements, Acceptance Criteria, Prizes, Submissions/Ranking (when allowed). Prize podium on the right column (desktop). The CTA changes with role and state: *Register* (developer, `PUBLISHED`), *Submit* (registered developer, before deadline), *Edit* (company, `DRAFT` only), disabled with tooltip otherwise.

**Challenge editor (company).** Stepper: 1 Basics (title, description, tags) → 2 Requirements & acceptance criteria → 3 Test commands → 4 Deadline → 5 Prizes (top 3) → 6 Review & publish. Autosave is only allowed if the API supports it; otherwise explicit *Save draft*. Editing is locked when status is not `DRAFT` (show read-only banner). *Publish* and *Cancel* use `ConfirmDialog`.

**Submission form (developer).** Fields: GitHub repository URL (validated as public GitHub URL), branch select, summary. After submit: show frozen commit SHA, status `SUBMITTED`, then `VERIFYING`. Disabled after the deadline with an explanation.

**Verification panel.** Header with verdict badge; metric tiles (passed, failed, total, coverage, duration); progress bar for passed/total; collapsible logs; similarity alert (warning style, copy: "For jury review. This does not reject the submission."). Pending state: skeleton + "Verification in progress" + auto-refresh.

**Expert review.** Split view on desktop: left, repo link and verification report; right, rubric form with weighted sliders, live weighted total, comment field, *Save evaluation*. Only `PASS` submissions are listed. *Declare winners* appears only on the leaderboard for the top three, behind an irreversible-action confirmation.

## 7. UX Patterns

| Situation | Pattern |
| --- | --- |
| Loading | Zard `skeleton` matching final layout |
| Empty | `EmptyState` with next action |
| Error | `ErrorState` with retry; field errors inline |
| Success | Toast, short and specific |
| `409` conflict | Toast or inline alert showing the backend `message` (e.g., already registered, deadline passed) |
| `202` accepted | Show "Verification started", move to pending state, begin polling |
| `401` | Silent token refresh, else redirect to login |
| `403` | Redirect to `/forbidden` |
| Forms | Validate on blur and submit; show required markers; disable submit while pending |

**Polling for verification:** use signals plus RxJS `timer` + `switchMap`, 3–5s interval with backoff up to 30s, stop on terminal state (`PASSED`, `REJECTED`, `WITHDRAWN`) or when the component is destroyed. Offer a manual *Refresh* button.

## 8. Accessibility & Responsiveness

- WCAG AA contrast (verify gold on dark and badge colors).
- All status badges carry an icon and text, never color alone.
- Visible focus ring (`--ring`); full keyboard support in dialogs, menus, tables.
- `aria-live="polite"` on verification status changes.
- Tables become stacked cards below `md`; filters move into a `sheet`.
- Touch targets at least 40px.

## 9. Angular 21 Architecture

### 9.1 Conventions

- Standalone components only, no NgModules.
- Signals for state (`signal`, `computed`, `resource`/`httpResource` where suitable), RxJS for streams and polling.
- `inject()` instead of constructor injection.
- New control flow (`@if`, `@for`, `@switch`), `@defer` for heavy sections (logs, charts).
- `ChangeDetectionStrategy.OnPush` everywhere; lazy-loaded feature routes.
- Typed reactive forms.
- Strict TypeScript; DTO types generated from the six OpenAPI contracts (e.g., `openapi-typescript` or `openapi-generator`), never hand-invented.

### 9.2 Folder structure

```
src/app/
  core/
    auth/            # keycloak init, auth.service, role guards, token interceptor
    api/             # api-base, error interceptor, error model, pagination model
    layout/          # public-shell, app-shell, sidebar, topbar
    config/          # environment, route constants
  shared/
    ui/              # Zard components + Arène custom components
    pipes/ directives/ utils/
  api-clients/       # one folder per service, generated types + thin services
    ms1-challenges/ ms2-participants/ ms3-submissions/
    ms4-evaluation/ ms5-verification/ ms6-reputation/
  features/
    public/ profile/ developer/ company/ expert/ reputation/ admin/
  app.routes.ts
  app.config.ts
```

### 9.3 Setup checklist

1. `ng new arene --style=css --routing --ssr=false` (Angular 21, standalone by default).
2. Add Tailwind CSS following the Angular guide.
3. Initialize Zard UI via its CLI, then add components as needed.
4. Define tokens (section 2) in `styles.css`; add Inter and JetBrains Mono.
5. Install `keycloak-js` (or `keycloak-angular`) and configure in `app.config.ts`.
6. Generate API types from the six OpenAPI files.
7. Create shells, routes, guards, interceptors.

## 10. Authentication & Access Control

- **Keycloak OIDC** with Authorization Code + PKCE; initialize before app bootstrap (`provideAppInitializer`).
- **Token interceptor:** attach `Authorization: Bearer <JWT>` only for requests to the gateway base URL; refresh token before expiry.
- **Roles:** read from the JWT (realm or client roles; confirm claim path with the backend team). Map to `Company | Developer | Expert | Admin`.
- **Guards:** `authGuard` (logged in) and `roleGuard(['EXPERT','ADMIN'])` as functional `CanActivateFn`, declared in route `data`.
- **UI gating:** `RoleGate` hides actions the role cannot use; the backend remains the authority, so the UI also handles `403`.
- Admin inherits Developer and Expert capabilities per the permissions table.

### Permissions matrix in the UI

| Action | Company | Developer | Expert | Admin |
| --- | --- | --- | --- | --- |
| Browse | ✔ | ✔ | ✔ | ✔ |
| Create/edit/publish/cancel challenge | ✔ |  |  | ✔ |
| Register, submit |  | ✔ |  | ✔ |
| View verification | ✔ | ✔ | ✔ | ✔ |
| Evaluate, declare winners |  |  | ✔ | ✔ |
| Moderate |  |  |  | ✔ |

## 11. API Integration Layer

- Base URL from `environment.apiBaseUrl` (`http://localhost:8080`); prefixes `/ms1/api` … `/ms6/api`.
- One thin service per microservice wrapping `HttpClient`, returning typed observables or signals.
- **Pagination model:**

```ts
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
```

- **Error model:**

```ts
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
```

- **Global error interceptor:** normalizes errors to `ApiError`, triggers re-login on `401`, navigates on `403`, and lets `409`/`400` bubble to the feature for inline display.
- **`202` handling:** verification requests return immediately; the client switches to polling.
- **Immutability rules to reflect in UI:** the commit SHA is frozen after submit; challenge editing only in `DRAFT`; no submission after deadline; only `PASS` submissions are evaluable.

## 12. API Gaps to Verify (do not invent)

Confirm each against the frozen OpenAPI contracts before building the screen. If absent, show a placeholder and report it to the backend team.

| Area | Question |
| --- | --- |
| Admin | No service prefix is dedicated to admin. Are there user-moderation and dispute endpoints, and in which service? |
| User profiles | Where are developer, expert and company profiles stored (ms2?) and which fields exist? |
| Company names | Does the challenge payload include company name/logo, or only an ID? |
| Jury | Is there an endpoint listing the jury members and assigned challenges for an expert? |
| Registrations monitoring | Can a company list registrations and teams for its challenge? |
| Verification logs | Are logs returned inline or via a separate endpoint; any size limit? |
| Skill-filtered ranking | Does the ranking endpoint accept a skill parameter? |
| Badges | Are badge icons/descriptions returned by the API or must the UI define a mapping? |
| Notifications | None are specified, so the bell icon is omitted until an API exists. |
| Search | Which query parameters does challenge search support (text, tags, status)? |

## 13. Delivery Plan

| Phase | Scope | Output |
| --- | --- | --- |
| 1 | Project setup, tokens, Zard install, shells, routing, Keycloak, guards | Running skeleton with login and role-based nav |
| 2 | Challenge list and details | Public discovery |
| 3 | Developer profile, teams, registration, submissions | Developer flow |
| 4 | Company dashboard and challenge editor | Company flow |
| 5 | Verification panel with polling | Results UI |
| 6 | Expert evaluation and leaderboard, declare winners | Jury flow |
| 7 | Reputation and rankings | Reputation UI |
| 8 | Admin | Moderation UI |

## 14. Definition of Done (per screen)

- Matches tokens and uses shared components only.
- Loading, empty, error and success states implemented.
- Responsive at 375, 768 and 1280 px.
- Role guard and UI gating tested.
- Types come from the OpenAPI contract; no invented fields.
- Keyboard and screen-reader checked.
- Confirmation on destructive or irreversible actions.
