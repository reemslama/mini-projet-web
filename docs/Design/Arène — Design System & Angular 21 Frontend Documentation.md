---
title: Arène Design System and Angular 21 Frontend Documentation
aliases:
  - Arène Design System
  - Arène frontend spec
tags:
  - design-system
  - angular
  - zard-ui
  - arene
status: living-document
updated: 2026-11-29
---

# Arène: Design System and Angular 21 Frontend Documentation

UI library: **Zard UI** · Framework: **Angular 21 (standalone, signals)** · Styling: **Tailwind CSS v4** · Auth: **Keycloak OIDC** · API: **Gateway `http://localhost:8080`**

> [!info] Source of truth
> Colors, sizes and component names below were verified against [zardui.com/docs/theming](https://zardui.com/docs/theming), [zardui.com/docs/dark-mode](https://zardui.com/docs/dark-mode) and the six frozen OpenAPI files in `contracts/`. Where this document and a contract disagree, the contract wins and the mismatch is logged in [section 12](#12-api-gaps-to-verify).

## 0. Design direction

**Design read:** competitive arena product UI for technical users, dark-first and high contrast, with monospace reserved for technical data. Gold means reward, cyan means focus and code, orange means caution. Nothing glows, nothing is decorative.

### 0.1 Dials

| Surface | Variance | Motion | Density | Reason |
| --- | --- | --- | --- | --- |
| Authenticated app (dashboard, tables, forms) | 4 | 3 | 7 | Dense work needs predictability and fast scanning, not surprise. |
| Public landing page | 7 | 5 | 3 | One strong message, one action, room to breathe. |

High-variance landing layouts collapse to one column below 768px. Product layouts stay linear and tabular on mobile.

### 0.2 Visual rules

1. **Status is the language.** One badge component, one color, one icon per state, everywhere.
2. **Gold has one job.** Primary action and winner/podium only. Warning is orange, so a warning never looks like a prize.
3. **Mono is for facts.** SHAs, scores, test counts, logs, countdowns and currency use JetBrains Mono with tabular numerals. Prose never does.
4. **Surface over shadow.** Dark mode separates layers with a 1px border and a lighter surface, not drop shadows.
5. **One theme per page.** `.dark` on `<html>` decides the whole page. No section inverts mid-scroll.
6. **No decorative UI copy.** No version stamps, no locale or weather strips, no scroll cues, no em-dashes in visible strings. Use hyphens or separate sentences.

### 0.3 Theme lock

Use Zard's `ZardDarkMode` service and the `@custom-variant dark (&:is(.dark *))` rule. Default to `system`, persist the user's choice, and add the inline script in `index.html` so the first paint does not flash. `ThemeToggle` reads `themeMode()` for its icon and `currentTheme()` for its selected state. Never override tokens on a section to fake a light island inside a dark page.

## 1. Principles

1. **Competitive, not corporate.** The platform is an arena: dark-first, high-contrast, monospace accents for technical data (SHAs, logs, scores), gold for prizes and winners.
2. **Status is the language.** Challenge, submission, application and verification states always use the same badge, color and icon everywhere.
3. **Never fabricate.** If a contract has no field or endpoint, the UI shows a clearly marked placeholder and the gap is logged in [section 12](#12-api-gaps-to-verify).
4. **Every async view has four states:** loading, empty, error, success. See [section 6.3](#63-four-state-contract).
5. **Irreversible actions confirm.** Publish, cancel, withdraw, declare winners.
6. **Contract values are the only enum values.** No UI-only statuses such as `PENDING` for a verdict.

## 2. Design Tokens

Zard UI reads plain CSS variables from `src/styles.css` and maps them to Tailwind utilities through `@theme inline`. Keep Zard's managed regions (`zard:theme`, `zard:font-imports`, `zard:fonts`) intact so `zard-cli apply` can update them without destroying our overrides.

> [!warning] `--accent` is not a link color in Zard
> Zard uses `--accent` for hover and active surfaces in menus, selects and calendars. Painting it cyan would turn every hovered row into a neon highlight. Links and tech accents use the new `--link` token; `--ring` stays cyan for focus.

### 2.1 Color palette

| Token | Dark | Light | Duty |
| --- | --- | --- | --- |
| `--background` | `#0B0F14` | `#FFFFFF` | App canvas |
| `--foreground` | `#E6EDF3` | `#0B0F14` | Body text |
| `--card` | `#111820` | `#F7F8FA` | Cards, panels |
| `--card-foreground` | `#E6EDF3` | `#0B0F14` | Text on card |
| `--popover` | `#111820` | `#FFFFFF` | Dialogs, menus, command palette |
| `--popover-foreground` | `#E6EDF3` | `#0B0F14` | Text on popover |
| `--muted` | `#18212B` | `#EEF1F5` | Quiet surfaces, skeletons, table headers |
| `--muted-foreground` | `#8B98A5` | `#5B6673` | Secondary text, placeholders |
| `--border` | `#233040` | `#DDE3EA` | Dividers, card strokes |
| `--input` | `#233040` | `#DDE3EA` | Form control borders |
| `--secondary` | `#1E2A38` | `#E4E9F0` | Low-emphasis buttons and surfaces |
| `--secondary-foreground` | `#E6EDF3` | `#0B0F14` | Text on secondary |
| `--accent` | `#1E2A38` | `#E4E9F0` | Hover and selected rows |
| `--accent-foreground` | `#E6EDF3` | `#0B0F14` | Text on accent |
| `--primary` | `#F5B301` | `#D99A00` | Arena gold: main action, prize, winner |
| `--primary-foreground` | `#1A1300` | `#1A1300` | Text on gold |
| `--link` | `#22D3EE` | `#0E7490` | Links, inline code, technical highlight |
| `--ring` | `#22D3EE` | `#0E7490` | Focus ring |
| `--destructive` | `#EF4444` | `#DC2626` | Error, cancel, reject |
| `--success` | `#22C55E` | `#15803D` | PASS, passed, accepted |
| `--warning` | `#F97316` | `#B45309` | Caution, similarity flag, deadline under 24h |
| `--info` | `#60A5FA` | `#1D4ED8` | In progress, verifying |
| `--sidebar` | `#0E141B` | `#F7F8FA` | App shell sidebar |
| `--sidebar-foreground` | `#E6EDF3` | `#0B0F14` | Sidebar text |
| `--sidebar-border` | `#233040` | `#DDE3EA` | Shell divider |
| `--sidebar-accent` | `#1E2A38` | `#E4E9F0` | Active nav item surface |

Status badges use a tinted surface derived from their text token, never a solid fill:

```css
.status-badge {
  background: color-mix(in oklab, var(--status-color) 12%, var(--card));
  color: var(--status-color);
  border: 1px solid color-mix(in oklab, var(--status-color) 28%, transparent);
}
```

**Verified contrast (WCAG):** `#F5B301` on `#0B0F14` is 10.4:1; `#1A1300` on `#F5B301` is 10.0:1; `#E6EDF3` on `#0B0F14` is 16.3:1; `#8B98A5` on `#0B0F14` is 6.6:1; `#EF4444` on `#0B0F14` is 5.1:1. In light mode, gold is a **filled surface with dark text only**. Gold text on white is 2.5:1 and fails AA for body text.

### 2.2 Stylesheet

```css
/* src/styles.css: keep Zard's imports and layers in this order */
@layer ng-icon, theme, base, components, utilities;
@import 'tailwindcss';
@import './app/shared/core/css/zard';
@plugin "tailwindcss-animate";
@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.5rem;
  --background: #FFFFFF;
  --foreground: #0B0F14;
  --card: #F7F8FA;
  --card-foreground: #0B0F14;
  --popover: #FFFFFF;
  --popover-foreground: #0B0F14;
  --primary: #D99A00;
  --primary-foreground: #1A1300;
  --secondary: #E4E9F0;
  --secondary-foreground: #0B0F14;
  --muted: #EEF1F5;
  --muted-foreground: #5B6673;
  --accent: #E4E9F0;
  --accent-foreground: #0B0F14;
  --destructive: #DC2626;
  --destructive-foreground: #FFFFFF;
  --border: #DDE3EA;
  --input: #DDE3EA;
  --ring: #0E7490;
  --link: #0E7490;
  --success: #15803D;
  --warning: #B45309;
  --info: #1D4ED8;
  --chart-1: #15803D;
  --chart-2: #B45309;
  --chart-3: #1D4ED8;
  --chart-4: #D99A00;
  --chart-5: #5B6673;
  --sidebar: #F7F8FA;
  --sidebar-foreground: #0B0F14;
  --sidebar-primary: #0B0F14;
  --sidebar-primary-foreground: #FFFFFF;
  --sidebar-accent: #E4E9F0;
  --sidebar-accent-foreground: #0B0F14;
  --sidebar-border: #DDE3EA;
  --sidebar-ring: #0E7490;
}

.dark {
  --background: #0B0F14;
  --foreground: #E6EDF3;
  --card: #111820;
  --card-foreground: #E6EDF3;
  --popover: #111820;
  --popover-foreground: #E6EDF3;
  --primary: #F5B301;
  --primary-foreground: #1A1300;
  --secondary: #1E2A38;
  --secondary-foreground: #E6EDF3;
  --muted: #18212B;
  --muted-foreground: #8B98A5;
  --accent: #1E2A38;
  --accent-foreground: #E6EDF3;
  --destructive: #EF4444;
  --destructive-foreground: #0B0F14;
  --border: #233040;
  --input: #233040;
  --ring: #22D3EE;
  --link: #22D3EE;
  --success: #22C55E;
  --warning: #F97316;
  --info: #60A5FA;
  --chart-1: #22C55E;
  --chart-2: #F97316;
  --chart-3: #60A5FA;
  --chart-4: #F5B301;
  --chart-5: #8B98A5;
  --sidebar: #0E141B;
  --sidebar-foreground: #E6EDF3;
  --sidebar-primary: #F5B301;
  --sidebar-primary-foreground: #1A1300;
  --sidebar-accent: #1E2A38;
  --sidebar-accent-foreground: #E6EDF3;
  --sidebar-border: #233040;
  --sidebar-ring: #22D3EE;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-link: var(--link);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-info: var(--info);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --font-sans: 'Inter Variable', system-ui, sans-serif;
  --font-heading: 'Space Grotesk Variable', 'Inter Variable', sans-serif;
  --font-mono: 'JetBrains Mono Variable', ui-monospace, monospace;
}
```

> [!tip] Why `@theme inline` matters
> `inline` makes Tailwind emit `var(--primary)` instead of baking the light value into the CSS. Without it, `.dark` never wins and every component stays light.

### 2.3 Typography

| Role | Font | Package | Notes |
| --- | --- | --- | --- |
| Display / page titles | **Space Grotesk Variable** | `@fontsource-variable/space-grotesk` | `--font-heading`, tight tracking, 700. Landing hero only above 40px. |
| UI & body | **Inter Variable** | `@fontsource-variable/inter` | `--font-sans`, 14px base, 22px line height. |
| Code, SHAs, logs, scores, countdowns | **JetBrains Mono Variable** | `@fontsource-variable/jetbrains-mono` | `--font-mono`, 13px, `font-variant-numeric: tabular-nums`. |

Self-host through `@fontsource-variable/*` imports in `styles.css`. Do not use a Google Fonts `<link>` in production. Emphasis inside a headline uses bold or italic of **the same family**, never a second font inserted for effect.

| Style | Size / line height | Weight |
| --- | --- | --- |
| Display (landing hero) | 48 / 52 | 700 |
| H1 | 30 / 36 | 700 |
| H2 | 24 / 32 | 600 |
| H3 | 18 / 28 | 600 |
| Body | 14 / 22 | 400 |
| Small / caption | 12 / 16 | 500 |
| Mono | 13 / 20 | 400 |

### 2.4 Spacing, radius, elevation

- **Spacing:** Tailwind 4px scale. Page padding 16px mobile / 24px tablet / 32px desktop. Card padding 20px. Section gap 24px.
- **Radius system:** `--radius: 0.5rem`. Controls and cards use `rounded-lg` (8px). Dialogs and sheets use `rounded-xl` (11px). Badges and avatars are `rounded-full`. No other radii.
- **Elevation:** dark mode uses a surface step plus `border-border`. Light mode may use `shadow-sm` tinted toward `--border`. No pure black shadows.
- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`. Max content width 1280px.
- **Density:** dashboard tables use 36px rows; card grids use 20px padding. Do not invent a third density.

### 2.5 Iconography and motion

- Icons come from `@ng-icons/core` + `@ng-icons/lucide` with `<ng-icon>` and `provideIcons`, matching Zard's own components. Do not install a second icon family. One family, one stroke width.
- Sizes: 16px inline with labels, 20px in navigation, 14px inside badges.
- Motion: 150ms ease-out for hover and focus, 200ms for dialogs and sheets. Animate `transform` and `opacity` only. A spinner is allowed only while a real request is pending.
- Under `prefers-reduced-motion: reduce`, disable transitions and keep only the spinner for pending state. No infinite decorative loops, no parallax.

## 3. Status Badge System

One `StatusBadgeComponent` with `kind` and `value` inputs, mapped centrally in `shared/ui/status-badge/status-map.ts`. Every badge renders an icon plus a text label. Color alone never carries meaning.

**Anatomy:** 12px tinted chip, `rounded-full`, 6px 10px padding, icon 14px, label 12px/500, optional spinner replacing the icon for pending states. Sizes: `sm` for table cells, `md` for page headers. Place one badge per entity in the page header and one per row in tables. Never stack two badges for the same state.

### 3.1 Challenge status

Contract: `ms1-challenges.openapi.yaml` → `ChallengeStatus`.

| Status | Color token | Icon | Label |
| --- | --- | --- | --- |
| `DRAFT` | muted | `pencil` | Draft |
| `PUBLISHED` | link | `megaphone` | Open |
| `IN_PROGRESS` | info | `play` | In progress |
| `JUDGING` | warning | `scale` | Judging |
| `CLOSED` | success | `flag` | Closed |
| `CANCELLED` | destructive | `ban` | Cancelled |

### 3.2 Submission status

Contract: `ms3-submissions.openapi.yaml` → `SubmissionStatus`.

| Status | Color token | Icon |
| --- | --- | --- |
| `DRAFT` | muted | `file-pen` |
| `SUBMITTED` | link | `send` |
| `VERIFYING` | info, spinner | `loader` |
| `PASSED` | success | `check-circle` |
| `REJECTED` | destructive | `x-circle` |
| `WITHDRAWN` | muted | `undo-2` |

### 3.3 Application status

Contract: `ms2-participants.openapi.yaml` → `Application.status`.

| Status | Color token | Icon | Label |
| --- | --- | --- | --- |
| `PENDING` | warning | `clock` | Pending |
| `ACCEPTED` | success | `check` | Accepted |
| `REJECTED` | destructive | `x` | Rejected |
| `WITHDRAWN` | muted | `undo-2` | Withdrawn |

### 3.4 Verification state

Three different fields describe verification. Do not collapse them into one invented enum.

| Field | Source | Values | UI treatment |
| --- | --- | --- | --- |
| Submission status | `ms3` `Submission.status` | `DRAFT`, `SUBMITTED`, `VERIFYING`, `PASSED`, `REJECTED`, `WITHDRAWN` | Submission badge in lists and detail headers. |
| Verification job | `ms5` `Verification.status` | `QUEUED`, `RUNNING`, `COMPLETED`, `ERROR` | Panel header plus spinner while not terminal. |
| Verification result | `ms5` `Verification.result`, `ms3` `Verdict.result` | `PASS`, `FAIL`, `null` until complete | Verdict badge only when result is non-null. |

`COMPLETED` with `result: null` is a data anomaly, not a fallback state: show `ErrorState` and log it. A similarity flag from `SimilarityReport.flagged` is a separate warning badge with the copy "For jury review. This does not reject the submission." It never replaces the verdict.

> [!example] status-map.ts shape
> ```ts
> export type BadgeKind = 'challenge' | 'submission' | 'application' | 'verification';
> export type BadgeTone = 'muted' | 'link' | 'info' | 'warning' | 'success' | 'destructive';
> export interface BadgeSpec { label: string; tone: BadgeTone; icon: string; pending?: boolean; }
>
> export const statusMap: Record<BadgeKind, Record<string, BadgeSpec>> = {
>   challenge: {
>     DRAFT: { label: 'Draft', tone: 'muted', icon: 'lucidePencil' },
>     PUBLISHED: { label: 'Open', tone: 'link', icon: 'lucideMegaphone' },
>     // remaining contract values only
>   },
>   verification: {
>     QUEUED: { label: 'Queued', tone: 'info', icon: 'lucideClock', pending: true },
>     RUNNING: { label: 'Running', tone: 'info', icon: 'lucideLoader', pending: true },
>     COMPLETED: { label: 'Completed', tone: 'success', icon: 'lucideCheck' },
>     ERROR: { label: 'Error', tone: 'destructive', icon: 'lucideTriangleAlert' },
>   },
>   submission: {}, application: {},
> };
> ```
> Keep the record keys typed from generated DTO unions where the generator supports it, so a new backend value breaks the build instead of rendering a blank chip.

## 4. Component Inventory

### 4.1 Zard UI components

Install with the current CLI (verified on zardui.com):

```bash
npx zard-cli@latest init                 # once, at the Angular project root
npx zard-cli@latest add dark-mode        # theme service + index.html script + provider
npx zard-cli@latest add button input textarea select native-select checkbox radio-group switch field
npx zard-cli@latest add card badge tabs table data-table pagination
npx zard-cli@latest add dialog alert-dialog sheet sidebar dropdown tooltip popover avatar
npx zard-cli@latest add skeleton sonner toast alert progress breadcrumb accordion
npx zard-cli@latest add calendar date-picker separator command empty spinner
```

> [!warning] Names that changed
> The CLI is `zard-cli`, not a generic `zard` command. Use `field` for labels and form fields, `data-table` for sortable paginated tables, `sonner` for toasts, `radio-group` and `switch` as separate items, and `empty` for empty states. There is no combined `radio/switch` or `toast/sonner` item.

Usage follows Zard's attribute selectors and signal inputs, for example:

```html
<button z-button zType="default" [zLoading]="submitting()">Submit</button>
<button z-button zType="destructive" (click)="confirmOpen.set(true)">Cancel challenge</button>
```

`zType` accepts `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`. Zard components read the tokens in [section 2.2](#22-stylesheet); do not override their internal classes per screen.

If a component is missing in the installed version, build it in `shared/ui` with Angular CDK + Tailwind and the same tokens.

### 4.2 Custom Arène components (`shared/ui`)

| Component | Purpose | Key inputs, grounded in contracts |
| --- | --- | --- |
| `StatusBadge` | Unified badges, section 3 | `kind`, `value` |
| `ChallengeCard` | Discovery grid card | `Challenge`: `id`, `title`, `tags`, `status`, `deadline`, `enterpriseId` |
| `PrizePodium` | Top 3 display | `Prize[]`: `rank`, `amount`, `currency` |
| `DeadlineCountdown` | Time left, warning under 24h | `deadline: date-time`; mono, tabular numerals |
| `TagChip` / `TagFilter` | Tag display and selection | `tags: string[]`; filter maps to `?tag=` (single value) |
| `PageHeader` | Title, breadcrumb, primary actions | `title`, `actions` |
| `DataTable` | Zard `data-table` wrapper with 4 states | `columns`, `page: Page<T>`, `state` |
| `StatCard` | KPI tile | `label`, `value` (mono), `trend?` |
| `EmptyState` | Zard `empty` with a next action | `title`, `message`, `cta?` |
| `ErrorState` | Error with retry | `error: ApiError`, `retry` |
| `ConfirmDialog` | Reusable irreversible-action confirmation | `title`, `message`, `confirmLabel` |
| `RepoLink` | Repository, branch, frozen SHA, copy button | `repoUrl`, `branch`, `commitSha` |
| `VerificationReport` | Verdict and metrics | `Verification` + `Verdict` fields |
| `LogViewer` | Mono, scrollable, copyable logs | `text: string` from `GET /ms5/api/verifications/{id}/logs` |
| `SimilarityAlert` | Warning for jury | `SimilarityReport`: `maxSimilarity`, `flagged`, `matches` |
| `CriteriaForm` | Rubric scoring | `Rubric.criteria`: `label`, `weight`, `maxScore` |
| `LeaderboardTable` | Rank and score, top 3 highlighted | `LeaderboardEntry`: `rank`, `averageScore`, `evaluationsCount` |
| `BadgeIcon` | Earned badge | `Badge.code` mapped to an icon, `label` from API |
| `RoleGate` | Role-based UI gating | `roles: Role[]` |
| `ThemeToggle` | Dark/light/system | uses `ZardDarkMode` |

## 5. Layout & Navigation

### 5.1 Shells

1. **Public shell** (anonymous): 64px top bar (logo, Challenges, Leaderboard, Login), footer. Nav stays on one line at `lg`; below `md` it moves to a `sheet`.
2. **App shell** (authenticated): 240px collapsible sidebar, 64px top bar, content `max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8`. Below `md`, the sidebar becomes a `sheet` and the top bar keeps search plus user menu.

Top bar: global command palette (`command`), theme toggle, user menu. The notifications bell stays omitted until an API exists. Sidebar uses Zard `sidebar` tokens, not raw Tailwind grays.

### 5.2 Role-based navigation

| Role | Sidebar items |
| --- | --- |
| Company | Dashboard, My Challenges, Create Challenge, Leaderboards, Profile |
| Developer | Dashboard, Browse Challenges, My Registrations, My Teams, My Submissions, Reputation, Leaderboards, Profile |
| Expert | Dashboard, Evaluations, Leaderboards, Profile |
| Admin | Overview, Users, Disputes, plus all of the above |

Page header pattern: breadcrumb, H1, one line of context, actions on the right at `md+`, stacked above content on mobile. No split header with a floating paragraph in the top-right corner.

## 6. Screen Inventory

| Module | Screens | Route |
| --- | --- | --- |
| Public | Landing, Challenge list, Challenge details, Global leaderboard | `/`, `/challenges`, `/challenges/:id`, `/leaderboard` |
| Auth/Profile | Profile (role-adaptive), edit profile | `/profile` |
| Developer | Dashboard, registrations, teams (list/detail), submission form, submission detail, reputation | `/dev/**` |
| Company | Dashboard, challenge list, challenge editor (stepper), challenge monitoring | `/company/**` |
| Verification | Verification result panel (embedded in submission and expert views) | component |
| Expert | Evaluation queue, challenge jury view, submission review, rubric form, leaderboard and winner declaration | `/expert/**` |
| Reputation | Developer reputation profile, global ranking with skill filter | `/reputation/:id`, `/leaderboard` |
| Admin | Overview, user moderation, dispute list/detail | `/admin/**` |
| System | 403, 404, 500, session expired | `/forbidden`, `**` |

### 6.1 Key screen specifications

**Challenge list.** Filter bar with `tag` (single select), `status` (select), `minPrize` (number input), then a responsive card grid (1 / 2 / 3 columns) and `pagination`. Query params mirror `GET /ms1/api/challenges`: `tag`, `status`, `minPrize`, `page`, `size`, so URLs are shareable. There is no text search and no multi-tag filter in the contract; show a disabled search control with a tooltip pointing to section 12 until the API supports it. Never filter silently on the client and pretend the server did it.

**Challenge details.** Header with title, `enterpriseId`, status badge, deadline countdown and one primary CTA. Tabs: Overview, Requirements, Acceptance Criteria, Prizes, Submissions/Ranking (when allowed). Prize podium on the right at `lg`, stacked below the tabs on mobile. CTA matrix: *Register* for developer with `PUBLISHED`; *Submit* for registered developer before deadline; *Edit* for company with `DRAFT`; otherwise disabled with a tooltip explaining why. One label per intent across the whole page.

**Challenge editor (company).** Stepper: Basics (title, description, tags) → Requirements and acceptance criteria (including each criterion's `testCommand`) → Deadline → Prizes (top 3) → Review and publish. Editing is locked when status is not `DRAFT`; show a read-only banner. Autosave only if the API supports it, otherwise explicit *Save draft*. *Publish* and *Cancel* use `ConfirmDialog`.

**Submission form (developer).** Fields: public GitHub `repoUrl` and `branch` (default `main`). There is no `summary` field in `SubmissionCreate`; do not render one. After submit, the frozen `commitSha` is displayed in mono and the badge moves to `SUBMITTED`, then `VERIFYING`. After the deadline, the action is disabled with an explanation.

**Verification panel.** Header with job status (`QUEUED`, `RUNNING`, `COMPLETED`, `ERROR`) plus verdict badge when `result` is non-null. Metric tiles: `passed`, `failed`, `total`, `coverage` (nullable), `durationMs` in mono. A thin progress bar for `passed / total` without a filled background track. Logs load on demand from `GET /ms5/api/verifications/{id}/logs` (`text/plain`) or via `Verdict.logsUrl`. Similarity appears as a separate warning panel. Pending state: skeleton shaped like the metric tiles, "Verification in progress", polling.

**Expert review.** Desktop split view: left, `RepoLink` and `VerificationReport`; right, `CriteriaForm` built from `Rubric.criteria`. Weights and `maxScore` come from the rubric and are read only for the expert. Live total is a preview only until the backend formula for `Evaluation.weightedScore` is confirmed. `EvaluationCreate.comment` is a plain textarea. Only submissions with `PASSED` verdict are listed; the API returns `409` otherwise. *Declare winners* sits on the challenge leaderboard behind an irreversible-action confirmation.

**Landing page.** The only marketing surface, so it follows landing-page discipline: asymmetric split hero with one headline (maximum two lines), one subtext (maximum 20 words) and one primary CTA plus at most one secondary. No version labels, no trust micro-strip inside the hero, no scroll cue, no decoration text strip. A real image or product capture is required in the hero; a div-drawn fake screenshot is not acceptable. If no asset exists, leave a labeled placeholder slot and request one. Trust logos, if used, sit in their own section below the hero and use real SVG marks with no category labels. At most one marquee on the page. One accent, one radius system, dark or light locked for the whole page.

### 6.2 Detail states

| State | Requirement |
| --- | --- |
| Loading | Zard `skeleton` matching the final layout geometry, not a centered spinner. |
| Empty | `EmptyState` that names the reason and offers the next action. |
| Error | `ErrorState` with `ApiError.message` and a retry button. Field errors inline below the input. |
| Success | Short, specific toast via `sonner`. |

> [!example] Submission list skeleton
> Render three rows of a 36px-tall table with a 40px badge block and a 120px SHA block. Keep the same grid as the loaded table so there is no layout shift. Use `bg-muted` with a slow shimmer gated behind `prefers-reduced-motion: no-preference`.

### 6.3 Four-state contract

Every async view declares a `state` signal with four variants: `loading | empty | error | success`. Render exactly one branch with `@switch`. Do not infer empty from `undefined` while the request is still pending.

## 7. UX Patterns

| Situation | Pattern |
| --- | --- |
| Loading | Zard `skeleton` matching final layout |
| Empty | `EmptyState` with next action |
| Error | `ErrorState` with retry; field errors inline |
| Success | Short, specific toast |
| `409` conflict | Toast or inline alert showing the backend `message` (already registered, deadline passed) |
| `202` accepted | "Verification started", switch to pending state, begin polling |
| `401` | Silent token refresh, else redirect to login |
| `403` | Redirect to `/forbidden` |
| `503` from AI summary | Hide the summary block, keep the review usable, no error toast |
| Forms | Label above input, validate on blur and submit, required markers, disable submit while pending |

**Polling for verification:** poll `GET /ms5/api/verifications/{id}` with `timer` + `switchMap` in signals, 3-5s interval with backoff up to 30s. Stop when `status` is `COMPLETED` or `ERROR`, or when the component is destroyed. A `QUEUED` or `RUNNING` job keeps the spinner; `result` stays hidden until `COMPLETED`. Offer a manual *Refresh* button and announce changes with `aria-live="polite"`.

## 8. Accessibility & Responsiveness

- WCAG AA contrast for every token pair. Verified ratios are in [section 2.1](#21-color-palette). Re-check any new token before merging it.
- Every status badge carries an icon and a text label. Similarity warning uses a triangle icon, not just orange.
- Focus ring: 2px `var(--ring)` with a 2px offset, visible on keyboard focus only. Zard's base layer already applies `outline-ring/50`.
- Forms: label above input, helper text optional, error text below, placeholder never used as a label. Placeholder, helper and error text must all pass AA against the section background.
- `aria-live="polite"` on verification status changes. Countdown updates announce once per minute, not once per second.
- Tables become stacked cards below `md` with column names rendered as labels. On mobile, filters move into a `sheet`.
- Touch targets at least 40px. Icon-only buttons require `aria-label`.
- Keyboard support in dialogs, menus, command palette and tables. `ConfirmDialog` returns focus to the trigger on cancel.
- Under `prefers-reduced-motion: reduce`, remove transitions and shimmer; keep state changes instant.
- Under `forced-colors: active`, badges keep their icon and label because color is stripped.

## 9. Angular 21 Architecture

### 9.1 Conventions

- Standalone components only, no NgModules.
- Signals for state (`signal`, `computed`, `resource`/`httpResource` where suitable), RxJS for streams and polling.
- `inject()` instead of constructor injection.
- New control flow (`@if`, `@for`, `@switch`), `@defer` for heavy sections (logs, charts).
- `ChangeDetectionStrategy.OnPush` everywhere; lazy-loaded feature routes.
- Typed reactive forms.
- Strict TypeScript. DTO types come from the six OpenAPI contracts (`openapi-typescript` or `openapi-generator`), never hand-invented.

### 9.2 Folder structure

```text
src/
  styles.css                 # Zard tokens, fonts, semantic colors
  app/
    core/
      auth/                  # Keycloak init, auth.service, role guards, token interceptor
      api/                   # api-base, error interceptor, error model, pagination model
      layout/                # public-shell, app-shell, sidebar, topbar
      config/                # environment, route constants
    shared/
      ui/                    # generated Zard components + Arène custom components
      pipes/ directives/ utils/
    api-clients/             # one folder per service, generated types + thin services
      ms1-challenges/ ms2-participants/ ms3-submissions/
      ms4-evaluation/ ms5-verification/ ms6-reputation/
    features/
      public/ profile/ developer/ company/ expert/ reputation/ admin/
    app.routes.ts
    app.config.ts
```

Zard's `components.json` aliases point generated components at `src/app/shared/components` and services at `src/app/shared/services`. Keep those aliases consistent with the imports above.

### 9.3 Setup checklist

1. `ng new arene --style=css --routing --ssr=false` (Angular 21, standalone by default).
2. Run `npx zard-cli@latest init` at the project root. It installs Tailwind v4, writes `.postcssrc.json`, registers `provideZard()`, creates `components.json` and writes the initial theme tokens. Use `--yes --type angular` for a non-interactive run.
3. Add the four font packages from [section 2.3](#23-typography) and paste the token set from [section 2.2](#22-stylesheet) into `src/styles.css`.
4. `npx zard-cli@latest add dark-mode` and confirm the inline script is injected into `src/index.html`.
5. Install `keycloak-js` (or `keycloak-angular`) and configure the OIDC initializer in `app.config.ts`.
6. Generate API types from the six OpenAPI files.
7. Add `npx zard-cli@latest add ...` components as screens are built, then create shells, routes and guards.

## 10. Authentication & Access Control

- **Keycloak OIDC** with Authorization Code + PKCE, initialized before app bootstrap via `provideAppInitializer`.
- **Token interceptor:** attach `Authorization: Bearer <JWT>` only to the gateway base URL; refresh before expiry.
- **Roles:** read from the JWT (realm or client roles; confirm the claim path with the backend team). Map to `Company | Developer | Expert | Admin`.
- **Guards:** `authGuard` and `roleGuard(['EXPERT','ADMIN'])` as functional `CanActivateFn`, declared in route `data`.
- **UI gating:** `RoleGate` hides actions the role cannot use. The backend remains the authority, so the UI also handles `403`.
- Admin inherits Developer and Expert capabilities.

### Permissions matrix in the UI

| Action | Company | Developer | Expert | Admin |
| --- | --- | --- | --- | --- |
| Browse | yes | yes | yes | yes |
| Create, edit, publish, cancel challenge | yes | no | no | yes |
| Register, submit | no | yes | no | yes |
| View verification | yes | yes | yes | yes |
| Evaluate, declare winners | no | no | yes | yes |
| Moderate | no | no | no | yes |

## 11. API Integration Layer

- Base URL from `environment.apiBaseUrl` (`http://localhost:8080`); prefixes `/ms1/api` through `/ms6/api`.
- One thin service per microservice wrapping `HttpClient`, returning typed observables or signals.

```ts
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
```

- **Global error interceptor:** normalizes errors to `ApiError`, triggers re-login on `401`, navigates on `403`, lets `409` and `400` bubble to the feature for inline display.
- **`202` handling:** verification requests return immediately; the client switches to polling.
- **Immutability rules reflected in UI:** `commitSha` is frozen after submit; challenge editing only in `DRAFT`; no submission after deadline; only `PASSED` submissions are evaluable.

## 12. API Gaps to Verify

> [!warning] Never fabricate a field or endpoint
> If a contract lacks something, render a clearly marked placeholder and keep it in this table. Do not silently client-side-filter, rename an enum or add a form field.

Resolved against the frozen contracts:

| Area | Contract answer |
| --- | --- |
| Jury | `GET /ms4/api/challenges/{challengeId}/jury` returns `expertIds`; `POST` assigns them. |
| Verification logs | Separate `GET /ms5/api/verifications/{id}/logs` (`text/plain`); `Verdict.logsUrl` also exists. No inline size limit is documented. |
| Skill-filtered ranking | `GET /ms6/api/rankings?skill=` exists and returns `RankingEntry[]`. |
| Challenge search | `GET /ms1/api/challenges` supports `tag` (single), `status`, `minPrize`, `page`, `size`. No text query, no multi-tag. |
| Badges | `GET /ms6/api/developers/{id}/badges` returns `code`, `label`, `awardedAt`. No icon or description field, so the UI maps `code` to an icon locally. |
| Company registrations | `GET /ms2/api/challenges/{challengeId}/applications` exists for company monitoring. |

Still open, with placeholder required until answered:

| Area | Question |
| --- | --- |
| Admin | No service prefix is dedicated to admin. Where are user moderation and dispute endpoints? |
| Company names | `Challenge` carries `enterpriseId` only. Where do name and logo come from? |
| Expert and company profiles | `ms2` defines developer and team profiles, and `ms4` defines experts. Full profiles for expert and company views need confirmation. |
| Weighted score formula | `Evaluation.weightedScore` is returned but the formula is not described. Do not present a live total as final before it is confirmed. |
| Leaderboard identity | `LeaderboardEntry` has `applicantId`, no display name. Which service resolves it, and how are team applicants shown? |
| Notifications | None are specified, so the bell icon stays omitted. |

Contract mismatches found in the previous version of this document, now corrected:

| Previous text | Correction |
| --- | --- |
| Submission form had a `summary` field | Not in `SubmissionCreate`. Removed. |
| Verdict `PENDING` | Not a contract value. Use `Verification.status` plus nullable `result`. |
| Challenge filters had text search and multi-tag | Only single `tag`, `status`, `minPrize`, `page`, `size`. |
| Icons via `lucide-angular` | Zard uses `@ng-icons/core` and `@ng-icons/lucide`. |
| CLI described as "Zard CLI" generically | `npx zard-cli@latest init` and `npx zard-cli@latest add <name>`. |
| `--accent` used as cyan link color | `--accent` is a hover surface. New `--link` token holds cyan. |
| Warning `#F59E0B` close to gold `#F5B301` | Warning moved to orange `#F97316` dark, `#B45309` light. |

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
- Responsive at 375, 768 and 1280px.
- Role guard and UI gating tested.
- Types and enum values come from the OpenAPI contract, with no invented fields.
- Keyboard and screen-reader checked; focus ring and badge labels verified.
- Confirmation on destructive or irreversible actions.
- Every token pair used on the screen passes WCAG AA.
- Theme locked to the page, no inverted section.
- No em-dashes, version stamps, locale strips or scroll cues in visible copy.
- Any missing API field is a labeled placeholder and is listed in [section 12](#12-api-gaps-to-verify).
