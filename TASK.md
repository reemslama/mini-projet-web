---
title: Arène Angular implementation — Neo Violet UX screens
date: 2026-12-21
tags:
  - arene
  - angular
  - ux
  - neo-violet
  - todo
status: ready
sources:
  - Frontend/docs/Design/screens.html
  - Frontend/docs/Design/DESIGN.md
  - Frontend/docs/Design/themes.html
---

# Angular implementation todo

> [!danger] Scope changed
> Astryx is no longer the design source. The approved source of truth is [screens.html](Frontend/docs/Design/screens.html) plus [DESIGN.md](Frontend/docs/Design/DESIGN.md). Do not copy Astryx tokens, components or React patterns. No React, React DOM or StyleX.

## Phase 0 — Freeze the source of truth

- [ ] Read [screens.html](Frontend/docs/Design/screens.html) as the approved UX specification for all 19 screens.
- [ ] Read [DESIGN.md](Frontend/docs/Design/DESIGN.md) as the approved Neo Violet token specification.
- [ ] Keep [themes.html](Frontend/docs/Design/themes.html) as Neo Violet only; do not restore removed themes.
- [ ] Leave Stitch artifacts paused; they are not implementation inputs.
- [ ] Confirm no Angular implementation starts until Phase 1 token changes are reviewed.

## Phase 1 — Replace global token foundation

- [ ] In `Frontend/arene/src/styles.css`, replace the current gold/cyan `:root` tokens (lines 11-49) with Neo Violet tokens: primary `#7c3aed`, hover `#6d28d9`, pressed `#5b21b6`, secondary `#ec4899`, secondary text `#9d174d`, accent `#fbbf24`, background `#faf5ff`, surface `#ffffff`, surface container `#f3e8ff`, soft `#ede9fe`, ink `#1e1b2e`, muted `#71677f`, border `#e9d5ff`, success `#15803d`, warning `#b45309`, error `#dc2626`, error text `#b91c1c`, info `#0369a1`.
- [ ] Add focus outline token `#a78bfa` and use it for every interactive focus state.
- [ ] Replace the current font imports with self-hosted Figtree variable (`@fontsource-variable/figtree`); keep JetBrains Mono only for commit SHAs and verification logs.
- [ ] Define typography roles at 12, 14, 16, 20, 24, 28, 32 and 48px; remove working text below 12px.
- [ ] Define spacing tokens `4/8/16/24/32/48/64`, radius tokens `2/4/6/8/12/9999`, border-first elevation and motion durations `150/250/350ms`.
- [ ] Add `prefers-reduced-motion` handling.
- [ ] Replace or remove the old `.dark` palette. Keep light Neo Violet only unless a dark Neo Violet variant is explicitly approved.
- [ ] Update `@theme inline` aliases so Tailwind utilities point to the new tokens instead of the old color names.
- [ ] Verify no hardcoded old hex values remain in shared styles.

## Phase 2 — Build shared Angular UI primitives

- [ ] `UiButtonComponent`: primary, secondary, soft, danger, disabled and link-action variants; native `<button>` or `<a>` only, never `<span>`.
- [ ] `UiInputComponent`: persistent label, hint, error text and reactive-forms support.
- [ ] `UiCheckboxComponent`: native checkbox, label association, disabled and error states.
- [ ] `UiBadgeComponent` / status pill: violet, pink, amber, green, blue, red; always paired with text.
- [ ] `UiCardComponent`: white surface, subtle border, 12px radius, content projection.
- [ ] `UiMetricComponent` and `UiMetricRailComponent`: compact metrics that do not become four oversized dashboard tiles.
- [ ] `UiTableComponent`: semantic table, aligned columns, compact row actions as text links, responsive overflow that keeps row identity and action together.
- [ ] `UiTabsComponent`: keyboard-operable tabs with active underline and `aria-selected`.
- [ ] `UiProgressComponent` and `UiTimelineComponent`.
- [ ] `UiNoticeComponent`: neutral, warning and error variants; used only for real state, not API apologies.
- [ ] `UiAvatarComponent`: initials avatar with size variants.
- [ ] `UiSidebarComponent` and `UiMobileNavComponent`: role-aware nav, active state, no one-item sidebars, no nav hidden at narrow widths.
- [ ] `UiTopbarComponent`: public state shows `Login`; authenticated state shows avatar and workspace label.
- [ ] `UiDialogComponent`: confirmation for publish, withdraw, reject and declare-winners actions.
- [ ] `UiEmptyStateComponent`, `UiLoadingStateComponent`, `UiErrorStateComponent`: each shown alone, never layered over populated content.
- [ ] Document one usage example per primitive in `Frontend/docs/Design/`.

## Phase 3 — App shell and routing

- [ ] Update `PublicShellComponent` to match screens 01-04 and 19: public topbar, no workspace sidebar.
- [ ] Update `AppShellComponent` to match authenticated screens: topbar + role-aware sidebar + compact horizontal nav below 1000px.
- [ ] Preserve `authGuard` and `roleGuard` from `app.routes.ts`; do not bypass role boundaries to reach demo pages.
- [ ] Map sidebar sections by role: developer (7 items), company (4 items), expert (2 items), admin (3 items).
- [ ] Keep all existing lazy-loaded route component paths from `app.routes.ts`; do not rename routes without updating screens and tests.
- [ ] Add explicit 403, 404 and 500 route titles and recovery actions.

## Phase 4 — Implement the 19 screens

- [ ] `/` — Landing: hero with real deadline board instead of placeholder art; open-challenge rows with date, prize, teams and text action; non-card “From brief to result” flow; public topbar.
- [ ] `/challenges` — Challenge list: filters for tag, status and minimum prize; real search input; six comparable challenge cards; working pagination.
- [ ] `/challenges/:id` — Challenge detail: tabs, requirements, acceptance criteria, prize podium, deadline rail, register action with confirmation.
- [ ] `/leaderboard` — Public leaderboard: skill filters, one populated table, no empty state while rows exist.
- [ ] `/dev` — Developer dashboard: “Needs your attention” queue leads; compact metric rail; active challenges and recent submissions below.
- [ ] `/dev/submissions/new` — Submission form: valid public repository URL with no false error; branch field; commit-SHA acknowledgement; submit disabled until acknowledged.
- [ ] `/dev/submissions/:id` — Submission detail: frozen commit, verification metrics, live-looking log block only if real state exists; similarity notice; no fake polling claim.
- [ ] `/company/challenges/new` — Challenge editor: 5-step stepper, basics form, draft status, save draft and publish with confirmation.
- [ ] `/profile` — Profile: full developer nav, account form, earned badges, profile metrics.
- [ ] `/dev/registrations` — Registrations: populated table with pending/accepted/rejected/withdrawn states; withdraw confirmation; no “loading example” copy next to rows.
- [ ] `/dev/teams` — Teams: team cards, member avatars, pending invitations with accept/decline; no “No teams yet?” beside populated teams.
- [ ] `/company` — Company dashboard: applications-to-decide queue leads; compact metric rail; my-challenges table below.
- [ ] `/company/monitoring` — Monitoring: compact metric strip; applications/submissions/jury tabs; applicant table with accept/reject actions.
- [ ] `/expert` — Expert queue: only passing verdicts; flagged/similarity column; full expert nav.
- [ ] `/expert/review/:id` — Expert review: verification report, weighted criteria, `8.3 / 10` preview from `8×0.4 + 9×0.3 + 8×0.3`, comment field, submit evaluation, declare-winners confirmation.
- [ ] `/expert/leaderboard` — Expert leaderboard: evaluator table and challenge winners; remove “pending API” copy.
- [ ] `/reputation/:id` — Reputation: profile header, badges, skills progress, global ranking, challenge history; full developer nav.
- [ ] `/admin` — Admin overview: open-disputes queue leads; compact metric rail; system-health list.
- [ ] `/forbidden`, `**`, `/500` — Error pages: 403/404/500 variants with consistent copy and working recovery actions.

## Phase 5 — Data truth and canonical fixtures

- [ ] Create one shared fixture source for challenge data used across all screens.
- [ ] Canonical AI for Tomorrow: winner `€5,000`, closes `Jan 4`, `14` teams/applications.
- [ ] Canonical GreenTech Challenge: `€2,500`, closes `Jan 4`, `18` teams/applications.
- [ ] Canonical Build in Public Weekend: `€1,200`, closes `Dec 23`, `42` teams.
- [ ] Remove all invented API caveats, “coming soon”, “pending API”, “sample data”, “placeholder” and fake error text from product UI.
- [ ] Show one state per surface: populated, loading, empty or error — never two at once.
- [ ] Compute weighted evaluation scores from criteria weights; do not hardcode a conflicting preview.
- [ ] Freeze commit SHA after submission and display it without a fake `copy` affordance.

## Phase 6 — Interactions and forms

- [ ] Wire filter controls to real local state; keep applied values visible.
- [ ] Wire pagination to real page state and announce result counts.
- [ ] Wire registration, withdraw, accept, reject and publish flows through confirmation dialogs.
- [ ] Wire submission form with Angular reactive forms and validation that matches displayed errors.
- [ ] Wire expert criteria inputs to a derived weighted score signal.
- [ ] Wire tab selection and keep the selected tab reflected in the URL where practical.
- [ ] Wire recovery actions on 403/404/500 pages.
- [ ] Keep all destructive actions confirmed and cancellable.

## Phase 7 — Responsive and accessibility

- [ ] Verify every screen at 390px, 768px and 1440px.
- [ ] Replace hidden sidebar with horizontal nav below 1000px; never leave a route without navigation.
- [ ] Make tables scroll inside their card or stack rows while keeping identifier, status and action together.
- [ ] Give every control a visible focus ring using `#a78bfa`.
- [ ] Use keyboard-operable native controls; verify Tab, Shift+Tab, Enter, Space and Escape in dialogs.
- [ ] Verify pink text contrast `7.22:1` and red text contrast `5.89:1` after the token change.
- [ ] Never communicate status by color alone; keep text labels and icons only where they add meaning.
- [ ] Support reduced motion and avoid delayed content.
- [ ] Check long commit hashes, empty lists, maximum filters and validation errors at 390px.

## Phase 8 — Anti-slop verification

- [ ] No decorative geometric glyphs in nav, stats, rows or badges.
- [ ] No card-everything layout: metrics stay in slim rails; action queues lead operational screens.
- [ ] No hero placeholder; the landing hero uses a real deadline board.
- [ ] No repeated promise across hero, “How it works” and footer; each region gives distinct information.
- [ ] No repeated identical card groups for unrelated information types.
- [ ] No buttons where a text link is clearer; keep only primary actions visually heavy.
- [ ] Compare implemented screens against [screens.html](Frontend/docs/Design/screens.html) at matching widths.
- [ ] Run the `flawless-ui-ux` final pattern pass if the CLI is available.

## Phase 9 — Tests and checks

- [ ] Add unit tests for token-driven primitive variants.
- [ ] Add component tests for form validation, confirmation dialogs and derived score calculation.
- [ ] Add router tests for guard behaviour and 403/404/500 routes.
- [ ] Add end-to-end coverage for: browse challenge → view detail → register → submit → review.
- [ ] Run `npm run build` in `Frontend/arene` and resolve all errors.
- [ ] Run `npm test` and resolve failures.
- [ ] Run `npm start` and visually inspect all 19 screens.
- [ ] Record checks actually performed; do not claim full accessibility conformance from a build or one screenshot.

## Phase 10 — Documentation and handoff

- [ ] Update [DESIGN.md](Frontend/docs/Design/DESIGN.md) if any token changed during implementation.
- [ ] Document each component API with inputs, outputs and usage examples.
- [ ] Document deviations from the static UX catalog and why they were necessary.
- [ ] Record which interactions are real and which remain backend-dependent.
- [ ] Remove or clearly mark obsolete Astryx references from project docs.
- [ ] Keep Stitch artifacts untouched until explicitly reactivated.

> [!success] Definition of done
> All 19 screens render in Angular with Neo Violet tokens, real semantic controls, role-aware navigation, responsive layouts, truthful states, passing build and tests, and no generic template slop.
