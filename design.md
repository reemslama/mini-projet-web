# Arène — Design Direction & Implementation Rules (Phase 2)

**Applies to:** `Frontend/` (Astryx Neutral React).  
**Sources:** `docs/ui-ux-audit.md`, live UI inspection (1280x720, 390x844), Astryx Neutral theme inspection (`node_modules/@astryxdesign/theme-neutral`, `@astryxdesign/core/theme`).  
**Hard constraints (must hold):** Astryx Neutral only (`@astryxdesign/theme-neutral` + `@astryxdesign/core`). No raw `<div>`/`<span>`, no inline `style={{}}`, no `stylex.create`, no raw hex/px, no custom `:root` overrides. Use semantic tokens/components only. Keep template frames. No fabricated data/claims. MS7 enterprises/disputes and MS2 team creation unavailable by design.

## 1) Design direction

**Positioning:** Arène is a competitive engineering marketplace where real code is verified and reputation is earned.  
**Visual stance:** ultra-clean developer product. Neutral surfaces, strong typography, dense-but-readable data, one restrained violet accent, no decorative effects.

**Reference translation (not templates):**
- **Linear:** calm hierarchy, clear section rhythm, disciplined spacing, low-chrome surfaces.
- **Vercel:** confident typography, sharp contrast, minimal palette, content-first landing.
- **GitHub:** developer credibility cues, repository/submission identity, achievement/ranking clarity.
- **Astryx:** use native component patterns/composition; do not fight the system.

**Reject:** gradients, glassmorphism, purple-everywhere, nested cards, heavy shadows, decorative illustrations, generic AI-SaaS hero blobs, excessive motion, identical repeated card sections, fake metrics/testimonials.

## 2) Astryx capability / dark-mode verdict

**Confirmed capabilities (inspected):**
- `neutralTheme` exports `colorModes: ["light", "dark"]` (`@astryxdesign/theme-neutral/dist/neutralTheme.d.ts`).
- Theme CSS sets `:root { color-scheme: light dark; }` and uses `light-dark(...)` semantic tokens (`@astryxdesign/theme-neutral/dist/theme.css`).
- `Theme` supports `mode?: 'system' | 'light' | 'dark'` and defaults to system behavior; root Theme syncs `data-theme` to `<html>` (`@astryxdesign/core/dist/theme/Theme.d.ts`).
- `MediaTheme` exists for inverted surfaces (`mode="dark|light|auto|off"`). Not needed for global app theme.

**Current app wiring:** `Frontend/src/frontend.tsx` renders `<Theme theme={themes[defaultThemeSlug]}>` with no `mode` and no user control; `defaultThemeSlug` is `neutral` (`astryx-themes.ts`).

**Verdict:** **Astryx Neutral can support a proper light/dark theme out of the box** (token values already defined for both schemes). The missing piece is application wiring + UI control.  
**Decision:** implement app-level mode state (`system` default, options `light`/`dark`/`system`) passed to `<Theme mode={mode}>`; persist user choice in localStorage key `arene-theme-mode`; expose an accessible TopNav control. Do **not** add custom CSS overrides or a second theme package.

## 3) Color system (semantic tokens only)

Use Astryx semantic tokens (the neutral theme already resolves them for light/dark via `light-dark()`). Do not hardcode colors.

| Role | Token guidance (semantic) | Usage rule |
|---|---|---|
| App background | `--color-background-primary` / page/surface defaults | Light: white/near-white. Dark: deep neutral (not pure black). Keep dominant. |
| Secondary surface | `--color-background-secondary` / muted section/surface tokens | Use for section separation, side rails, table headers; not for every block. |
| Elevated surface | Card/Panel surface tokens (Astryx Card/Section defaults) | Only for isolated summary objects; avoid nested elevation. |
| Primary text | `--color-text-primary` | Headlines, key values, primary content. |
| Secondary text | `--color-text-secondary` | Supporting copy, metadata labels. |
| Borders/dividers | `--color-border-*` / Divider component | Subtle 1px separation; prefer dividers/spacing over boxes. |
| Accent (brand) | `--color-accent` / primary action tokens | **Violet, restrained.** Use only for primary CTA, active nav/selected state, focus emphasis, key links where needed. Never as large background fills. |
| Status success | status success tokens / `Badge variant="success"` | Passed, published, accepted, verified. |
| Status warning | status warning tokens / `Badge variant="warning"` | Pending, judging, verifying, queued. |
| Status error | status error tokens / `Badge variant="error"` | Failed, rejected, cancelled, suspended. |
| Status neutral/info | neutral/info badge variants | Draft/closed/unknown/info. |
| Podium/awards | **gold/silver/bronze only for real placement** (rank 1-3, winner/placement badges) | Use Astryx Badge/Icon + text label; no decorative gold elsewhere. If no dedicated medal token exists, use data-categorical tokens sparingly only for placement markers and confirm contrast in both modes. |

**Light/dark intent:** same hierarchy and accent hue in both modes. Dark mode uses deeper neutral surfaces and tuned contrast from Neutral tokens; do not "invert" marketing sections manually. Verify primary CTA, badges, table text, banners, and form focus in both modes.

## 4) Typography

**Font decision:** keep **Astryx Neutral default (Figtree)**.  
**Why:** Neutral theme already ships/loads Figtree (`theme.css`/`fonts.css` imported by `astryx-themes.ts`); it is compliant with "Astryx Neutral only" and avoids custom `:root`/font overrides. Geist/Inter would require custom font wiring and risks violating the no-custom-override constraint; treat as future only if a sanctioned Astryx theme/config supports it.

| Use | Astryx/Text/Heading props | Rule |
|---|---|---|
| Hero | `Heading level={1} type="display-2"` | One per page max; `textWrap="balance"`; max width ~560-640. |
| Page title | `Heading level={1}` (or `PageHeader` title) | Workspace/public page title; no display size outside hero. |
| Section title | `Heading level={2}` | Major sections. |
| Card/object title | `Heading level={3}` or `Text type="body" weight="semibold"` | Scannable; clamp long titles. |
| Body | `Text type="body"` / `large` for hero lead only | Default reading text. |
| Supporting/meta | `Text type="supporting" color="secondary"` | Dates, IDs-hidden metadata, helper copy. |
| Label/eyebrow | `Text type="label"` / supporting + semibold | Sparse use; no shouty uppercase everywhere. |
| Code/technical | `Text type="code"` | Repo URL, branch, commit, commands only where relevant. |
| Numeric data | `Text hasTabularNumbers` | Scores, ranks, amounts, counts. |

**Rules:** 60-75ch max for long copy; clamp descriptions (`maxLines`); never expose internal module IDs in user-facing copy.

## 5) Spacing, layout, radius, elevation

**Spacing scale:** use Astryx layout props/gap values consistently (4/8/12/16/24/32/48 rhythm via existing gap/padding props). No raw px.

| Page type | Max width | Layout |
|---|---|---|
| Marketing landing | 1200 (`contentWidth`) | Full-width sections, hero 2-col -> 1-col, content sections max 3-4 cols. |
| Public list/detail (challenges, leaderboard) | 1120-1200 | Filter + results; detail main + summary rail on desktop. |
| Workspace dashboards | 1200-1320 | PageHeader + summary strip + primary table/list + secondary panel. |
| Dense admin tables | 1320 max (only when needed) | Prefer 1200; use horizontal table behavior sparingly. |
| Forms (editor/submission/review/profile) | 800-960 content column | Clear sectioning; avoid wide full-page inputs. |

**Grid rules:** use `Grid` for card/summary layouts; `VStack/HStack` for linear flow. 2-col hero/detail (`minWidth 340`), 3-col feature/cards (`minWidth 280`), 4-col steps/stats only when content is short.

**Radius/borders:** follow Astryx Neutral defaults. Keep subtle borders/dividers; no custom radii.  
**Shadows/elevation:** `elevation="low"` only for the primary spotlight/featured object; otherwise default/none. No heavy shadows.  
**No nested cards:** filters should be a Section/Grid block or plain layout; cards only for independent objects.

## 6) Component rules

### Buttons
- Variants: `primary` = one main action per view; `secondary` = alternative; `ghost` = tertiary/nav-like.
- Sizes: `lg` hero only; `md` default; `sm` table/inline actions.
- States: rely on Astryx built-ins (`isDisabled`, `isLoading`); never create custom disabled styling.
- Labels: verb-first ("Explore challenges", "Create challenge", "Submit solution", "Save changes").

### Inputs / selectors / textareas
- Always visible `label`; use `description` for constraints; `isRequired`/`isOptional` consistently.
- Errors via Banner/field error patterns (Astryx-supported); keep inline, specific.
- Search: server-side for real discovery; if client-side page filter remains, label "Filter this page".

### Cards / surfaces
- Use Card for: challenge spotlight, summary metric, leaderboard highlight, prize/rank highlight.
- Do not use Card for: filter bars, whole-page wrappers, table containers unless needed, nested content.
- Prefer `Section` + `Divider` + `List/Table/MetadataList` for structured data.

### Tables / lists
- `DataTable` for operational records (submissions, applications, monitoring, admin). 
- `List` for activity, badges, compact metadata. 
- Mobile: reduce columns; for key public lists consider stacked Card/List rendering at small widths (implementation choice) with same data.
- Status cells: `StatusBadge` with mapped human label; keep raw enum in code mapping.

### Badges / achievements
- Status badges: neutral/info/success/warning/error mapped from real status.
- Skill tags: neutral outline/subtle.
- Achievement badges: icon + label + awarded date; locked state only if real data exists (do not fabricate).
- Podium: rank 1/2/3 get gold/silver/bronze treatment only in rank/award context.

### Navigation
- TopNav: brand + public links + theme toggle + auth action. No anchor-only item except landing-local section.
- SideNav: role sections; task-oriented items; no action labeled as nav unless it is a destination.
- Footer: product name, key links, legal/placeholder only if real.

## 7) Theme toggle (required)

**Placement:** TopNav end content, before auth action; also available in mobile nav.  
**Control:** Astryx `Selector` or compact `Button` group (segmented) with options System/Light/Dark; icons optional.  
**Behavior:**
- default `system` (no stored pref) -> `Theme mode="system"`.
- user selection persisted to localStorage key `arene-theme-mode`.
- invalid/missing storage falls back to `system`.
- updates `<Theme mode>`; root Theme handles `data-theme`/color-scheme.
- accessible name: "Color mode" / "Theme"; current value announced.

**Implementation note:** wire in `frontend.tsx` or small app-level theme mode provider; keep no custom CSS.

## 8) Motion & interaction

- Motion minimal and functional (150-200ms equivalent, rely on Astryx defaults). No decorative entrance animations.
- Hover/focus/active/disabled: use Astryx component states. Ensure visible focus.
- Loading: Skeleton for initial loads; button loading for actions.
- Empty: EmptyState with specific next action.
- Error: Banner with retry when `reload` exists; inline field/action errors near source.
- Success: toast/banner only after real action success.

## 9) Accessibility

- WCAG AA contrast in both light/dark (verify violet accent on surfaces, badge text, secondary text).
- Keyboard: all nav, filters, tabs, dialogs, forms, theme toggle reachable.
- Focus visible: do not suppress; rely on Astryx.
- Semantics: one `h1` per page; headings ordered; tables have headers; icons with meaning have labels.
- Labels: no placeholder-only inputs.
- Status meaning not color-only: include text labels.
- Error recovery: retry + clear message + preserve user input.

## 10) Page-by-page direction

### Landing (`/`)
- **Purpose:** explain value and route developers/companies to the right next action.
- **Structure:** hero (headline, 1-paragraph proof, primary CTA Explore challenges, secondary For companies) + trust strip (real counts only when available) + featured open challenge (real) + how-it-works (4 outcome steps, no MS IDs) + developer/company value blocks + final CTA.
- **Remove:** internal module IDs, duplicate CTAs, fake/unavailable metrics, broken stats cards when data missing.

### Challenge discovery (`/challenges`)
- **Purpose:** find a relevant challenge fast.
- **Structure:** title + result count; filter bar (search, status, tag, min prize) with clear active state; results as scannable table/cards with title, status, deadline, prize, tags; pagination.
- **Fix:** real search semantics or honest label; no filter Card wrapper.

### Challenge detail (`/challenges/:id`)
- **Purpose:** decide whether to register and what to build.
- **Structure:** header (title/status/deadline/prize) + primary CTA Register/Submit path + summary rail (prize pool, deadline, criteria count, verification) + tabs/sections for Overview, Acceptance criteria, Prizes.
- **Hide:** Enterprise UUID/raw internal IDs. 

### Developer profile/reputation (`/profile`, `/reputation/:id`)
- **Purpose:** developer identity and verifiable proof.
- **Structure:** profile header (name, role/level, skills) + reputation summary + achievements/badges + recent verified work/submissions + rankings context.
- **Hide:** Keycloak internals/MS2 UUID from primary view; show only in subtle debug/details if truly needed.

### Company experience (`/company`, `/company/challenges/new`, `/company/monitoring`)
- **Purpose:** publish/manage challenges and evaluate outcomes.
- **Structure:** dashboard metrics (real), challenge list/status, structured editor, monitoring table with filters.
- **Tone:** operational, trustworthy, low-noise.

### Dashboards (dev/expert/admin)
- **Purpose:** role-specific next actions.
- **Structure:** PageHeader + 3-4 summary metrics + "needs attention" queue + recent records table.
- **Admin:** keep MS7 warning factual and compact.

### Expert (`/expert`, `/expert/review/:id`, `/expert/leaderboard`)
- **Purpose:** review queue and scoring.
- **Structure:** queue table with priority/status; review page with submission context, criteria/rubric, score form, decision action.
- **Rule:** make pass/fail/score consequences explicit.

## 11) Prioritized implementation plan

### P0 (trust/clarity blockers)
1. **Fix landing crash / data-shape guards** — `Frontend/src/features/public/LandingPage.tsx`, `Frontend/src/app/view-state.ts` (or data hooks): guard rankings/list shapes; render empty state instead of throwing. *Acceptance:* landing loads with no overlay when APIs return unexpected shapes.
2. **Wire light/dark/system theme mode** — `Frontend/src/frontend.tsx`, `Frontend/src/app/layouts.tsx` (new ThemeMode control), possibly small `Frontend/src/app/theme-mode.ts`: add mode state + localStorage (`arene-theme-mode`) + TopNav toggle; pass `mode` to `Theme`. *Acceptance:* toggle works, persists, defaults to system, no custom CSS.
3. **Repair discovery search semantics** — `Frontend/src/features/public/ChallengesPage.tsx`: either make search server-side or rename to "Filter this page" and add active filter chips/clear; show total results clearly. *Acceptance:* user understands search scope; filters/reset obvious.
4. **Remove internal IDs/module labels from user UI** — `LandingPage.tsx` (MS module IDs), `ChallengeDetailPage.tsx` (Enterprise ID), `ProfilePage.tsx` (Keycloak/MS2 ID prominence). *Acceptance:* no MS1-MS6/UUID shown in primary public/developer flows.
5. **Status label mapping** — `Frontend/src/app/ui.tsx` (`StatusBadge`): map enums to human labels (keep enum value for logic). *Acceptance:* no raw `IN_PROGRESS`/French enum leakage in primary UI.

### P1 (identity and core UX)
6. **Landing hierarchy redesign** — `Frontend/src/features/public/LandingPage.tsx`: new hero, proof strip, featured challenge, outcome steps, reduced cards. 
7. **Challenge detail decision layout** — `Frontend/src/features/public/ChallengeDetailPage.tsx`: summary rail, primary CTA, criteria/prizes prominence.
8. **Navigation/IA cleanup** — `Frontend/src/app/layouts.tsx`, `Frontend/src/app/App.tsx`: public nav items, workspace nav grouping, footer copy, active states.
9. **Profile/reputation reframing** — `Frontend/src/features/shared/ProfilePage.tsx`, `ReputationPage.tsx`: developer identity first, achievements, hide internal IDs.
10. **Responsive table/filter behavior** — `ChallengesPage.tsx`, `LeaderboardPage.tsx`, workspace list pages: mobile-friendly filters and record display.

### P2 (polish)
11. **Company dashboard/editor clarity** — `CompanyDashboardPage.tsx`, `ChallengeEditorPage.tsx`, `MonitoringPage.tsx`.
12. **Expert review workflow clarity** — `ExpertQueuePage.tsx`, `ReviewPage.tsx`, `ExpertLeaderboardPage.tsx`.
13. **Empty/loading/error copy pass** — all feature pages; consistent, actionable messages.
14. **A11y pass** — focus order, labels, heading order, contrast check in both modes, keyboard theme toggle.

## 12) File-level change map (for implementation phase)

| File | Expected changes |
|---|---|
| `Frontend/src/frontend.tsx` | Theme mode state/provider wiring; pass `mode` to `Theme`. |
| `Frontend/src/app/layouts.tsx` | Theme toggle control; nav IA/copy; footer copy; active nav states. |
| `Frontend/src/app/ui.tsx` | Status label mapping; shared page header/section patterns; small reusable summary primitives if needed (Astryx-only). |
| `Frontend/src/app/view-state.ts` | Safer data-shape guards / empty handling for landing robustness. |
| `Frontend/src/features/public/LandingPage.tsx` | Hero/content restructure; remove MS IDs; fix crash; real proof hierarchy. |
| `Frontend/src/features/public/ChallengesPage.tsx` | Search semantics, filters, result summary, mobile layout. |
| `Frontend/src/features/public/ChallengeDetailPage.tsx` | Summary rail, CTA hierarchy, hide internal IDs. |
| `Frontend/src/features/public/LeaderboardPage.tsx` | Human labels, mobile-friendly layout, podium treatment (real ranks only). |
| `Frontend/src/features/shared/ProfilePage.tsx` | Identity-first layout; hide Keycloak/MS2 internals. |
| `Frontend/src/features/shared/ReputationPage.tsx` | Portfolio/achievement presentation. |
| `Frontend/src/features/shared/ErrorPages.tsx` | Brand-consistent copy/states. |
| `Frontend/src/features/developer/*` | Dashboard hierarchy, clearer next actions, status labels. |
| `Frontend/src/features/company/*` | Structured editor/dashboard/monitoring. |
| `Frontend/src/features/expert/*` | Queue/review clarity. |
| `Frontend/src/features/admin/AdminPage.tsx` | Compact factual admin view. |

## 13) Do-not-touch / constraints

- Do **not** edit backend, docker, Keycloak, `package.json`, or `design-plan.md`.
- Do **not** edit generated API clients except only if strictly required by a later approved implementation (not in this phase).
- Do **not** introduce raw `<div>`/`<span>`, `style={{}}`, `stylex.create`, raw hex/px, or custom `:root` overrides.
- Do **not** add non-Astryx UI libraries or custom theme packages.
- Do **not** fabricate challenges, metrics, testimonials, winners, or badges.
- Do **not** implement MS7 enterprises/disputes or MS2 team creation; keep them clearly unavailable.
- Keep template frames (AppShell/Layout/TopNav/SideNav patterns) but refactor composition inside them.

## 14) Ambiguous decisions / alternatives

| Decision | Alternatives | Recommendation |
|---|---|---|
| Dark mode control | (A) System only, no toggle; (B) Light/Dark toggle; (C) System/Light/Dark control | **C**. Meets "light/dark/system toggle" expectation and uses Astryx `Theme mode` natively. Default system. |
| Search on challenges | (A) Keep client-side page search; (B) Server-side query; (C) Hybrid with explicit label | **B** if API supports; otherwise **C** immediately with honest "Filter this page" label and P1 follow-up for server search. |
| Accent color | (A) Keep neutral-only; (B) Violet accent restrained; (C) Multi-accent | **B**. Matches brand brief; use only for primary actions/selection/focus. |
| Typography | (A) Figtree/Astryx default; (B) Geist; (C) Inter | **A** now (compliant, already loaded). **B/C** only with sanctioned theme/font mechanism. |
| Landing stats | (A) Hide when unavailable; (B) Show skeleton/error; (C) Show static claims | **A/B**. Never C. Show real counts only; hide the block when data cannot be trusted. |
| Profile IDs | (A) Show raw Keycloak/MS2 IDs; (B) Hide completely; (C) Hide behind "Technical details" | **C** for own profile (debug/support) / **B** for public reputation. |
