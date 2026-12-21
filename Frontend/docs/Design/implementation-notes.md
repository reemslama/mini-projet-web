---
title: Neo Violet implementation notes
date: 2026-12-21
tags:
  - arene
  - angular
  - neo-violet
  - implementation
---

# Implementation notes

## Design source

The approved source is `screens.html` (19 screens) plus `DESIGN.md` (Neo Violet tokens). No Astryx, React, React DOM or StyleX code or tokens were used. Stitch artifacts under `stitch/` and `scripts/stitch/` remain paused and were not used as implementation input.

## Token changes

- `Frontend/arene/src/styles.css` now defines a single light Neo Violet theme. The old gold/cyan palette and `.dark` block were removed.
- Added `--secondary-text #9d174d` (pink text, 7.22:1) and `--error-text #b91c1c` (red text, 5.89:1), plus `--outline #a78bfa` used by the global `:focus-visible` outline and all primitive focus states.
- Typography roles are defined at 12/14/16/20/24/28/32/48px. Base font is Figtree Variable (self-hosted via `@fontsource-variable/figtree`); JetBrains Mono is kept for SHAs, scores, counts and verification logs.
- Spacing tokens 4/8/16/24/32/48/64, radius tokens 2/4/6/8/12/9999 and motion durations 150/250/350ms are defined in `styles.css`. `prefers-reduced-motion` collapses transitions and animations.
- `theme-toggle` and `dark-mode` were removed because only the light Neo Violet theme is approved.
- The palette contrast values recorded in `TASK.md` (pink text 7.22:1, red text 5.89:1) were used as the target for the added text tokens; they were not re-measured with an external contrast tool in this pass.

## Deviations from the static catalog

- **Challenge detail title:** the catalog shows "Real-time fraud detection API" while the canonical fixture list names the same €5,000 / Jan 4 / 14-team challenge "AI for Tomorrow". The detail screen displays the canonical title "AI for Tomorrow" so lists, dashboard queues and detail agree. The `/challenges/real-time-fraud-detection-api` id still resolves to it.
- **Navigation groups:** the developer sidebar exposes 7 items, company 4, expert 2 and admin 3, matching `TASK.md`. "My challenges" for companies links to `/company?view=challenges` and admin "Users"/"Disputes" link to `/admin?section=...` because no dedicated routes exist for those labels.
- **Challenge list cards:** page 1 shows six cards from canonical fixtures (AI for Tomorrow, GreenTech Challenge, Build in Public Weekend, Accessible design system audit, Edge caching simulator, Open-source CLI for build metrics); page 2 holds the remaining two fixture challenges. Filtering and pagination run on local state.
- **Responsive tables:** `ui-table` scrolls horizontally inside its card instead of stacking cells, which keeps the row identifier, status and action together at 390px.
- **Error pages:** each renders standalone with 403/404/500 codes and recovery actions (Back to challenges / Go home / Retry + Go home), matching screen 19's centered layout.

## Interaction truth

| Area | Real in the browser | Backend-dependent (not faked) |
| --- | --- | --- |
| Navigation, guards, shells | Role-aware sidebar/mobile nav, route guards preserved from `app.routes.ts` | Keycloak session and real role claims |
| Challenge list | Search, tag/status/min-prize filters, reset, pagination, result count | Gateway `/challenges` persistence |
| Challenge detail | Tabs synced to `?tab=`, register confirmation dialog + local registered state | Server-side registration record |
| Leaderboard | Skill filters over fixture rows | Live reputation aggregation |
| Developer dashboard | Attention queue links, active challenges, recent submissions | Live submission verification state |
| Submission form | Reactive validation (public repo URL), branch, SHA acknowledgement gate, disabled submit until acknowledged | Repository fetch, commit freezing and verification jobs |
| Submission detail | Frozen commit display, metrics, log block, timeline, refresh re-render | Live verification progress stream |
| Challenge editor | 5-step stepper, reactive fields, tags, requirements/prizes, draft save, publish confirmation | Draft/publish API persistence |
| Profile / Reputation | Editable local account form, badges, skills progress, ranking/history from fixtures | Profile and reputation persistence |
| Registrations | Status table, withdraw confirmation updates row to WITHDRAWN | Withdraw API call |
| Teams | Create-team local form, invitations accept/decline | Team and invitation persistence |
| Company dashboard | Application accept/reject confirmation updates row, challenge table | Application decisions API |
| Monitoring | Challenge selector, URL-synced tabs, accept/reject confirmations | Live monitoring and jury data |
| Expert queue / review | Queue filters, weighted criteria preview `Σ(score × weight)`, submit and declare-winners confirmations | Jury score submission and winner finalization |
| Expert leaderboard / Admin | Populated tables, dispute/section switch from query param | Administrative actions |
| Error pages | Recovery links and reload retry | Real backend error capture |

## Verification performed

- `npm run build` in `Frontend/arene`: passes.
- `npx ng test --watch=false` (Angular unit-test builder, vitest + jsdom): 5 files, 43 tests passing, covering primitive variants, form controls, dialog confirm/cancel/escape, fixture canonical values, nav counts, router/guard structure and error pages.
- `npx ng serve --port 4210`: compiles and serves the app shell at `http://localhost:4210/` (HTTP 200).
- Not performed: a visual browser pass at 390/768/1440 with screenshots, a full screen-reader audit, and a guarded browse → detail → register → submit → review browser E2E spec (authenticated routes require Keycloak claims; the flow is wired in local state and covered indirectly by primitive/route tests).
