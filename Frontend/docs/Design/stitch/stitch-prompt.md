---
title: Stitch generation prompt - Arène interfaces in Astryx design language
tags:
  - design-system
  - stitch
  - astryx
  - prompt
status: living-document
updated: 2026-12-21
---

# Stitch generation prompt

Master prompt for generating Arène interfaces with the Google Stitch SDK (`@google/stitch-sdk`).
Output: standalone HTML/CSS screens for review only. Nothing here is implemented in Angular yet.

**How it works**

1. Part 1 (design brief) is prepended to every screen prompt. It forces the Astryx design match.
2. Part 2 holds one `## screen: <slug>` section per interface.
3. `scripts/stitch/generate.mjs` parses this file, generates each selected screen, and writes
   HTML + PNG to `docs/Design/stitch/output/`.

> [!important] Astryx match is the core requirement
> Astryx (Meta, astryx.atmeta.com) is a React design system. We only match its **visual language and
> design conventions** in generated HTML/CSS. No React, no StyleX, no JS frameworks in the output.
> The HTML is a design artifact that will later be ported to Angular 21 standalone components.

---

## Part 1 - Design brief (prepended to every screen)

You are designing one screen for **Arène**, a hackathon and builder-community platform
(Angular 21 web app). Companies publish challenges with prize pools; developers register and
submit GitHub repositories; automated verification runs the test suite; an expert jury scores
and declares winners.

**The design must exactly match Arène's Neo Violet design system**, as defined in
`Frontend/docs/Design/DESIGN.md` (attached in full below). Treat that file as the single source
of truth for every color, font size, spacing value, radius, shadow and motion value. The output
is static HTML/CSS for review only; no React, no StyleX, no JS frameworks. It will later be
ported to Angular 21 standalone components.

### 1. Non-negotiable design foundations

- **Light theme only.** Canvas = `#faf5ff` (lavender tint), white content surfaces.
  No dark mode, no inverted sections, no pure black, no neon glows.
- **Semantic tokens only.** Define these as CSS custom properties at `:root` and use `var()`
  everywhere; no hardcoded hex in markup:

  | Role | Token | Hex |
  | --- | --- | --- |
  | Primary (actions, active nav) | `--color-primary` | `#7c3aed` |
  | Primary hover / pressed | `--color-primary-hover` / `--color-primary-pressed` | `#6d28d9` / `#5b21b6` |
  | On primary | `--color-on-primary` | `#ffffff` |
  | Secondary highlight (pink) | `--color-secondary` | `#ec4899` |
  | Accent (deadlines, awards) | `--color-accent` | `#fbbf24` |
  | On accent | `--color-on-accent` | `#1e1b2e` |
  | Page background | `--color-background` | `#faf5ff` |
  | Surface / raised surface | `--color-surface` / `--color-surface-raised` | `#ffffff` |
  | Surface dim | `--color-surface-dim` | `#f5f0fa` |
  | Selected container | `--color-surface-container` | `#f3e8ff` |
  | Primary / secondary / muted text | `#1e1b2e` / `#71677f` / `#958ba3` |
  | Border / subtle border / focus outline | `#e9d5ff` / `#f1e8f8` / `#a78bfa` |
  | Success / warning / error / info | `#15803d` / `#b45309` / `#dc2626` / `#0369a1` |

- **Color rules:** violet is the dominant interactive/brand color; pink is a supporting
  highlight only (never a second primary action color); amber is reserved for deadlines, prizes
  and rare high-attention callouts. Status colors are semantic and always paired with text or an
  icon. Check contrast of each pairing. Use tinted surfaces instead of saturated color blocks.
- **Typography:** **Figtree** for all text (load from Google Fonts); mono only for technical data
  (SHAs, scores, logs) using a system monospace stack. Exact scale:
  Display large 48/1.2 bold (36/1.25 mobile), headline large 32/1.25 bold, headline medium
  28/1.25 semibold, headline small 24/1.3 semibold, title large 20/1.3 semibold, title medium
  16/1.4 semibold, body medium 16/1.5 regular, body small 14/1.5 regular, label small 12/1.5
  medium. Hierarchy from size + weight; no excessive bolding. Line length 65-75ch.
- **Spacing:** 8px base grid with tokens xs 4, sm 8, md 16, lg 24, xl 32, 2xl 48, 3xl 64.
  Desktop screen margins 24px. Off-grid spacing only with a layout reason.
- **Radius:** 2 / 4 / 6 / 8 / 12 / full. Buttons, inputs and compact controls = 8px; cards and
  panels = 8-12px; badges and chips = pill. No toy-like rounding.
- **Elevation:** flat page, `shadow-sm` for interactive/sticky surfaces, `shadow-md` for menus
  and popovers, `shadow-xl` only for dialogs/drawers. Prefer borders and surface contrast.
- **Motion:** 150ms ease-out for button/focus states; 250ms ease-in-out for tabs, menus,
  drawers; 350ms for larger panels. Respect `prefers-reduced-motion`.
- **Frame-first layouts:** public shell = top bar + footer; authenticated shell = 240px sidebar
  with violet-tinted active item + 64px top bar + content region. Content max-width 1280px.
- **Density:** dense data uses edge-to-edge rows/tables with subtle dividers, not card grids.
  Cards are for widgets, galleries and discrete items; selected cards use `--color-surface-container`.
  Spacing expresses grouping: label→input < fields < groups < sections. Never uniform gaps.
- **Component anatomy (Neo Violet):** primary button = violet fill + white text, 8px radius,
  hover `#6d28d9`, pressed `#5b21b6`; secondary = white surface + border + primary text;
  tertiary = transparent with violet text; destructive = error color. Inputs: white/surface-container
  background, visible border, persistent label above, violet focus outline. Status chips:
  semantic tinted background, icon + text label, pill radius. Active nav: violet-tinted surface
  + violet foreground. Focus ring: 2px `#a78bfa`, 2px offset, visible on keyboard focus.
- **Accessibility:** WCAG AA text/background pairs; no status by color alone; `aria-label` on
  icon-only buttons; hit areas >= 40px; `min-height: 100dvh` for full-height pages.
- **Responsive:** single-column collapse below 768px, no horizontal scroll, tables become stacked
  rows with labels on mobile, mobile filters move into a sheet/drawer.

### 2. Product and content rules

- UI copy in **English**. Realistic hackathon content: challenge titles like
  "Real-time fraud detection API", prize amounts in EUR, real-looking dates, 7-40 char hex
  commit SHAs, repos like `github.com/team/repo`.
- **Contract statuses only.** Challenge: `DRAFT, PUBLISHED, IN_PROGRESS, JUDGING, CLOSED,
  CANCELLED` (labels Draft, Open, In progress, Judging, Closed, Cancelled). Submission:
  `DRAFT, SUBMITTED, VERIFYING, PASSED, REJECTED, WITHDRAWN`. Application: `PENDING, ACCEPTED,
  REJECTED, WITHDRAWN`. Verification job: `QUEUED, RUNNING, COMPLETED, ERROR`; verdict
  `PASS`/`FAIL` only when complete. Badges must show icon + text.
- Design the four async states where relevant: loading (skeletons matching final layout, no
  centered spinners), empty (reason + next action), error (message + retry), success (toast).
- Irreversible actions (publish, cancel, declare winners) get a confirmation dialog design.
- Missing API fields (company name, admin endpoints, display names) get clearly labeled
  placeholders; never invent data silently.

### 3. Output constraints (HTML/CSS for later Angular port)

- One self-contained HTML file per screen: semantic HTML + Tailwind CSS (Stitch default) +
  a `:root` block defining every design token as a CSS custom property. No React, no external JS.
- Component-friendly markup: consistent class names and identical repeated structures (rows,
  badges, buttons) so a later Angular port maps 1:1 to standalone components.
- Icons: inline SVG, one family, one stroke width (Lucide-style outlines). Images: labeled
  placeholder blocks, never broken links. No emoji.

### 4. Anti-patterns (banned)

- No dark theme, no neon/purple glow, no gradient text, no pure black, no opaque hover fills.
- No emoji, no scroll cues ("Scroll to explore"), no version stamps, no locale strips, no
  em-dashes in visible copy.
- No amber as a default button color, no pink as a competing primary, no saturated brand
  backgrounds on large areas where a tint works.
- No heavy shadows on every card, no off-grid spacing without reason, no toy-like rounding.
- No generic names ("John Doe", "Acme"), no fake round numbers ("99.99%").
- No Inter font, no off-scale font sizes, no fabricated API fields/statuses.

---

## Part 2 - Screen prompts

Generate each screen as a full-page desktop design (1440px reference width, responsive rules
still applied). deviceType: `DESKTOP`.

## screen: landing

Public landing page at `/` (anonymous). The only marketing surface - landing discipline applies:
asymmetric split hero (never centered), one headline of at most two lines, one subtext of at most
20 words, one primary CTA ("Browse challenges") and at most one secondary ("View leaderboard").
Hero right side: labeled placeholder block for a real product screenshot. Sections below:
(1) featured challenges - 2-3 challenge cards with status badge, prize in mono, deadline;
(2) how it works - 3 numbered steps (Publish, Compete, Win) in a non-equal layout;
(3) leaderboard teaser - top 3 rows with gold accent on rank 1 only; footer with minimal links.
No scroll cues, no decoration strips, no marquee, dark theme locked for the whole page.

## screen: challenge-list

Public challenge discovery at `/challenges`. Filter bar: tag select (single value), status select,
min prize number input, and a disabled text-search control with tooltip "Search coming soon when
the API supports it". Below: responsive card grid (3 columns desktop, 2 tablet, 1 mobile) -
each card = challenge title, one-line description, tag chips, status badge, prize amount in mono
(gold, winner context only), deadline countdown, "View" link. Pagination bar at the bottom
(page numbers, prev/next). Show a loading-skeleton variant note in a comment for the grid.

## screen: challenge-detail

Challenge detail at `/challenges/:id`. Header: H1 title, company name as a labeled placeholder
("Company name pending API"), status badge, deadline countdown in mono (turns orange under 24h),
one primary CTA that reflects developer context ("Register"). Tab row: Overview, Requirements,
Acceptance criteria, Prizes, Submissions. Active tab underlined in accent. Body: Overview =
description prose (65ch) + metadata list; Requirements = bullet list; Acceptance criteria = rows
each with criterion text and its `testCommand` in mono; Prizes = top-3 prize podium (rank 1 gold).
Right rail at lg+: prize summary card + deadline card; stacks below tabs on mobile.

## screen: leaderboard

Public global leaderboard at `/leaderboard`. Page header with one-line context. Skill filter chips
(all, backend, frontend, ml, security - single select). Leaderboard table edge-to-edge with
dividers: rank (top 3 highlighted, rank 1 gold), applicant/team (avatar + name, note
"Display name pending API" as supporting text), average score in mono, evaluations count,
badges earned (small icons). Rows 48px, hover alpha tint, sticky header. Pagination footer.
Show one empty-state example below the table ("No rankings for this skill yet" + next action).

## screen: dev-dashboard

Developer dashboard at `/dev` (authenticated app shell: 240px sidebar with developer nav -
Dashboard, Browse Challenges, My Registrations, My Teams, My Submissions, Reputation, Leaderboards,
Profile - plus 64px top bar with command search, theme toggle, user menu). Content: page header
(H1 "Dashboard", one line of context, primary action "Browse challenges"); 4 stat tiles in an
non-equal grid (Registrations, Active submissions, Verification pass rate in mono, Prize earned
in mono); "Active challenges" list rows with status badge + deadline countdown; "Recent
submissions" table: challenge, repo, commit SHA in mono (truncated + copy icon), status badge
(VERIFYING shows spinner icon), date. Sidebar active item uses accent-tinted surface.

## screen: submission-form

New submission at `/dev/submissions/new` (same app shell, developer nav). Page header with
breadcrumb (Dashboard / New submission). Single Section card, max-width 720px: field 1 =
repository URL (label above, helper "Public GitHub repository"), field 2 = branch (default value
`main`), one checkbox "I understand the commit SHA is frozen after submission", primary button
"Submit for verification" + ghost "Cancel". Right side or below: an info panel explaining the
verification flow in 3 steps (Submit, Automated tests, Jury review) with supporting text.
No summary field anywhere. Include inline error example under the URL field.

## screen: submission-detail

Submission detail at `/dev/submissions/:id` (app shell, developer nav). Header: H1 repo name,
submission status badge (VERIFYING with spinner), challenge name link. Two-column split at lg+:
LEFT - RepoLink card (repo URL, branch, frozen commit SHA in mono with copy button) and
Verification panel: job status header (QUEUED/RUNNING/COMPLETED/ERROR + spinner while pending),
4 metric tiles (passed, failed, total, coverage) in mono, thin progress bar (passed/total),
verdict badge PASS/FAIL only when COMPLETED, duration in mono; log viewer block (dark mono
terminal-style, scrollable, copy button, ~10 lines of realistic test output); similarity warning
panel (triangle icon, orange tinted, copy: "For jury review. This does not reject the
submission."). RIGHT - activity timeline (Submitted, Verification started, Verification
completed) with supporting-text timestamps. Show polling hint as a Refresh button.

## screen: challenge-editor

Company challenge editor at `/company/challenges/new` (app shell, company nav - Dashboard, My
Challenges, Create Challenge, Leaderboards, Profile). Horizontal stepper with 5 steps:
1 Basics (title, description, tags) 2 Requirements and acceptance criteria (repeatable rows:
criterion text + testCommand mono input) 3 Deadline (date) 4 Prizes (3 amount inputs in EUR, rank
labels) 5 Review and publish (read-only summary list + Publish primary button). Step 1 active,
steps 2-5 upcoming (disabled look). Footer bar: "Save draft" ghost + "Publish" primary.
Header shows DRAFT status badge. One field shows an inline validation error.

## screen: profile

Profile at `/profile` (app shell, no role section - Profile item). Two-column: LEFT - avatar,
display name, role badge (Developer), short bio, member since (supporting text), stats row
(challenges won, evaluations, reputation score - mono). RIGHT - Section "Account" with edit form:
display name, email (read-only, helper "Managed by Keycloak"), bio textarea, save button.
Below stats: earned badges grid - each badge = icon tile + label + awarded date (supporting).

## screen: registrations

My registrations at `/dev/registrations` (app shell, developer nav). Page header + count.
Edge-to-edge table: challenge (title + link), status badge (PENDING warning / ACCEPTED success /
REJECTED error / WITHDRAWN muted, icon + label), applied date (supporting), action (View
challenge ghost button; Withdraw as destructive text button on PENDING rows only). One row shows
each status. Table footer: pagination. Loading skeleton variant: 3 rows of 48px matching the
loaded geometry.

## screen: teams

My teams at `/dev/teams` (app shell, developer nav). Header with primary action "Create team".
Grid of 2 team cards (Card is allowed - discrete items): team name, member count, role chip
(Owner/Member), member avatar row, challenge the team is registered for, status badge. One card
is an empty-state example: "No teams yet" + explanation + "Create team" CTA. Below: pending
invitations Section with 2 invite rows (team, challenger, Accept/Decline actions).

## screen: company-dashboard

Company dashboard at `/company` (app shell, company nav). Page header (H1, context line,
primary "Create challenge"). Stat row: Active challenges, Pending applications, Submissions
awaiting review, Committed prizes (EUR, mono) - unequal grid, first tile wider. "My challenges"
edge-to-edge table: title, status badge (per contract), applications count, submissions count,
deadline countdown, actions (Edit ghost when DRAFT, Monitoring icon button). Right column:
"Recent applications" list rows (applicant, challenge, PENDING badge, Accept/Reject actions).

## screen: monitoring

Challenge monitoring at `/company/monitoring` (app shell, company nav). Challenge selector at
top (select with 2 challenges). Status summary strip: 4 mini stats (Applications, Accepted,
Submissions, Passed verification - mono). Tabs: Applications, Submissions, Jury. Applications
table: applicant/team, date, status badge, actions (Accept/Reject on PENDING). Submissions tab
content: table with repo, SHA mono, verification verdict badge (PASS/FAIL), submitted date.
Jury tab: assigned expert list with placeholder note "Expert names pending API" + Assign expert
button.

## screen: expert-queue

Evaluation queue at `/expert` (app shell, expert nav - Dashboard, Evaluations, Leaderboards,
Profile). Page header + supporting line "Only submissions with a passing verdict appear here."
Edge-to-edge table: challenge, submission repo (mono), verifier verdict badge PASS, similarity
flag (orange triangle chip when flagged), submitted date, action "Review" primary-ghost button.
One row flagged for similarity shows the orange chip. Filter chips: All, Flagged, Mine.
Pagination footer.

## screen: expert-review

Submission review at `/expert/review/:id` (app shell, expert nav). Desktop split view.
LEFT column: challenge + submission header (repo, SHA mono with copy), RepoLink card,
Verification report card (verdict PASS badge, metric tiles passed/failed/total/coverage in mono,
thin progress bar), log viewer (mono, collapsed height with "Expand" ghost button), similarity
panel when flagged. RIGHT column: Section "Evaluation" - rubric criteria rows, each: criterion
label, weight chip (supporting), score input (number, max shown, helper "max 10"), one row
filled (8/10). Live total block: "Preview total: 8.2 / 10" with supporting note "Final weighted
score is computed by the backend." Comment textarea, primary "Submit evaluation" button.
Header shows "Declare winners" destructive-outline button with lock icon.

## screen: expert-leaderboard

Expert evaluation leaderboard at `/expert/leaderboard` (app shell, expert nav). Page header +
skill filter chips. Leaderboard table: rank (top 3 highlighted, rank 1 gold), evaluator name
(placeholder-marked), evaluations count (mono), average score given (mono), accuracy trend
(small up/down arrow + percent, supporting), last active (supporting). Below: a compact
"Challenge winners" Section - 3 podium rows with challenge name, winner team, prize amount in
mono (gold on rank 1 only).

## screen: reputation

Developer reputation at `/reputation/:id` (app shell). Profile header: avatar, name, role,
reputation score big (display-3 mono), rank chip ("Rank #12 globally"). Two-column: LEFT -
badges grid (earned badges: icon tile + label + awarded date; 2 locked slots shown as dashed
placeholders with lock icon); skills section with per-skill bars (label, bar, score mono).
RIGHT - Section "Global ranking" with skill filter select and 5 leaderboard rows (rank, name,
score mono, top 3 highlighted); Section "Challenge history" with 3 rows (challenge, placement
chip, prize mono).

## screen: admin-overview

Admin overview at `/admin` (app shell, admin nav - Overview, Users, Disputes, plus read-only
links to other role sections). Page header (H1, context). Stat row: Users, Disputes open,
Challenges published, Verification errors (all mono, one wider tile). "Disputes" edge-to-edge
table: ID (mono), challenge, reason, opened date, status chip, action Review - with a labeled
placeholder banner above the table: "Admin endpoints pending API - data shown is sample data."
"Recent moderation" list: 3 action rows (user, action, timestamp supporting). Right column:
system health mini-cards (Gateway, Keycloak, Verification workers) with status dots.

## screen: error-page

System error page design (applies to /forbidden, 404, 500 - one design, three variants stacked
in one image for review). Each variant: centered-content block on the public shell (top bar +
footer), large display-2 error code (403 / 404 / 500) in mono, one-line explanation, one primary
action (Back to challenges / Go home / Retry) and one ghost link. Keep each variant minimal -
no illustrations, no mascots, alpha-tinted accent detail only.
