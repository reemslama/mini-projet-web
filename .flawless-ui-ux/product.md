# Arène — Product Context

> Confirmed with the user on 2026-12-26. This record describes the product; design/visual decisions live in `design.md` and this record's "Identity & constraints" section.

## Product

Arène is a competitive engineering marketplace: a hackathon and bounty platform where real code is verified and reputation is earned.

Companies publish challenges with a specification, acceptance tests, and a prize. Developers register for a challenge and submit a GitHub repository. An automated verification engine runs the tests in a sandbox and a similarity check; experts score submissions against a rubric and declare winners. Developers build a public reputation from verified work, rankings, and badges.

## Audience and prioritized tasks

- **Visitors / developers (primary public audience):** understand the offer, browse and filter open challenges, read a challenge's deadline/prize/criteria, check the leaderboard, sign in, register for a challenge, submit and track a submission, manage profile and reputation.
- **Companies:** create and edit challenge briefs (basics, acceptance criteria, prizes), publish/draft them, monitor applications and submissions.
- **Experts:** work the review queue (flagged/unreviewed first), open a submission and its verification evidence, score rubric criteria, declare winners on the leaderboard.
- **Admins:** oversight of loaded challenges, users, applications, rankings; factual notice that MS7 (enterprises/disputes) is unavailable.
- **Navigation orientation:** public top nav (Challenges, Leaderboard) + theme mode control + auth action; workspace side nav is role-scoped and task-oriented.

Demo login: `demo` / `demo1234` (has DEVELOPER, COMPANY, EXPERT, ADMIN roles; maps to MS2 participant Amira Bensalah).

## Capabilities and constraints

- **Real data only:** no fabricated metrics, counts, testimonials, or social proof. Loading / empty / error / retry states must be honest.
- **Unavailable by design:** MS7 enterprises/disputes and MS2 team creation. Do not surface them as working features; explain factually only where relevant.
- **Terminology:** user-facing outcomes, not internal module names (no "MS1…MS6") or raw UUIDs/Keycloak internals in primary views. Status values are mapped to human-readable labels.
- **Roles:** access enforced per role; a signed-in user with multiple roles chooses between workspaces.
- **Language:** English is the current interface language. Future work should target **English + French**; French localization is an explicit future direction (no i18n layer exists yet).
- **Deliverable context:** module "Applications Web Distribuées · MT-41" — a real multi-microservice platform, not a marketing demo.

## Platform and stack

- Frontend: React 19, React Router 7, Bun, Vite build; UI built with `@astryxdesign/core` components and the `@astryxdesign/theme-neutral` token base.
- Auth: Keycloak OIDC client `arene-frontend` (realm `arene`), `check-sso` with silent iframe, explicit Sign in.
- Backend: API Gateway in front of Spring Boot microservices (MS1 Challenges, MS2 Participants, MS3 Soumissions, MS4 Évaluation, MS5 Vérification, MS6 Réputation), Eureka, RabbitMQ, MySQL/H2/Postgres+pgvector.
- Runtime: Docker Compose stack; `scripts/start-all.sh` supports modes (`--infra`, `--services`, `--dev`, full), `--no-replicas`, `--only`, `--build`. Frontend at `:14200` (Docker) or `:3000` (Bun dev); Gateway `:18080`; Keycloak `:8180`; Eureka `:18761`.

## Identity and constraints (confirmed 2026-12-26)

- **Brand mark:** `Frontend/public/arene-logo.svg` (used in nav; same logo is used on the Keycloak login page).
- **Login page:** Keycloakify custom theme in Neo Violet (`Frontend/docs/Design/Login-page.html`), deployed via `keycloak-theme/`.
- **App theme:** keep **Astryx Neutral as the component/token base**, but the app must not look flat or purely black-and-white — introduce visible color. The calm, muted violet direction was judged too flat/vague; the user wants a **more vivid Neo Violet palette layered as semantic token overrides** while keeping the UI calm and easy on the eyes (not neon/overwhelming). Do not replace Astryx components or add raw color styles in components; colors belong in the theme token layer (`Frontend/src/app/theme-neo-violet.css`, imported after the neutral theme).
- Existing hard rules from `design.md` otherwise stand: Astryx primitives, semantic tokens/components, no raw `<div>`/`<span>`, no inline `style`, no `stylex.create`, no fabricated data, template structure preserved. The "no custom overrides" rule in `design.md` is superseded only for the centralized theme token layer above.
- Light/dark/system modes are supported via `Theme mode` and persisted in localStorage key `arene-theme-mode`; both modes must carry the palette and meet contrast.

## Sources

- [README](../../README.md) — platform architecture, services, team, run instructions.
- [design.md](../../design.md) — prior design direction, page map, component rules (theme section superseded as noted above).
- [docs/ui-ux-audit.md](../../docs/ui-ux-audit.md) — Phase 1 audit evidence and findings.
- [Frontend/docs/Design/Login-page.html](../../Frontend/docs/Design/Login-page.html) — Neo Violet login reference tokens.

## Open questions

- Final vivid palette tuning (accent strength, secondary accent usage) after visual QA in light and dark modes.
- French localization approach and scope (future; no i18n framework yet).
- Production deployment/auth configuration outside local Docker stack.
