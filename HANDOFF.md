# Handoff — Arène (Astryx React frontend)

## Current state
- Branch: `feat/astryx-react-frontend` (latest commit: `0da16c0 updated platform logo`)
- `main` is behind this branch (last merge into main was older; see git log).
- Working tree has **uncommitted** changes (not committed/pushed):
  - `scripts/start-all.sh` — updated start script (see below)
  - `Frontend/src/astryx-themes.ts` + `Frontend/src/app/theme-neo-violet.css` — Neo Violet theme override
  - `keycloak-theme/*` (Template/theme + other local keycloak-theme edits present in worktree) — login theme/logo work partially in progress
- No errors at last check: `cd Frontend && bun run typecheck` and `bun run build` passed.

## What was completed (this session)
- Confirmed UI colors: app uses Astryx Neutral base with a centralized Neo Violet palette override (`Frontend/src/app/theme-neo-violet.css`, vivid violet accent + lavender-tinted surfaces/borders/status colors, light+dark). Earlier muted version was invisible because the selector targeted `html` instead of `[data-astryx-theme="neutral"]`; fixed. Keycloak login uses Neo Violet.
- **Start/stop scripts:** Docker Compose based (`scripts/start-all.sh`, `scripts/stop-all.sh`).
  - `start-all.sh` updated to support:
    - `--no-replicas` = single service instances (omits `*-2` replicas; keeps `eureka2` because compose `depends_on` references it)
    - `--dev` = infra + backend, **no frontend container** (run frontend locally)
    - `--only svc1,svc2` = start only selected services
    - existing `--infra` / `--services` / `--full` / `--build`
- **App theme switched to Neo Violet (vivid but calm):** no official `@astryxdesign/theme-neo-violet` npm package exists. Implemented by keeping `@astryxdesign/theme-neutral` as the full base (tokens/components/fonts/theme object) and layering `Frontend/src/app/theme-neo-violet.css` on `[data-astryx-theme="neutral"]` (violet accent, lavender surfaces/borders, colored statuses/categories, `light-dark()` for light/dark). Verified in browser at light + dark.
- Product context record created at `.flawless-ui-ux/product.md` (confirmed via flawless-ui-ux init; English + French is the future i18n target).
- Logo replacement started (frontend nav uses `/arene-logo.svg`; keycloak template updated) but **Keycloak theme jar rebuild/restart was interrupted** — redeploy keycloak theme if you want the logo change visible on login.

## How to run
```bash
cd /home/ameen/mini-projet-web-apis

# Dev mode, single instances (recommended for local dev)
./scripts/start-all.sh --dev --no-replicas

# Run frontend locally (dev, hot reload)
cd Frontend && bun install && bun run dev   # http://localhost:3000

# Full docker stack, single instances
./scripts/start-all.sh --no-replicas

# Full docker stack (with replicas)
./scripts/start-all.sh

# Rebuild images only when code/Dockerfile/deps changed
./scripts/start-all.sh --build --no-replicas
```

Stop:
```bash
./scripts/stop-all.sh          # stop containers (keeps volumes/data)
./scripts/stop-all.sh --volumes # full reset (deletes DB/Keycloak data)
```

URLs: Frontend http://localhost:14200 (docker) / http://localhost:3000 (bun dev) · Gateway http://localhost:18080 · Keycloak http://localhost:8180 (admin/admin) · Eureka http://localhost:18761

Demo login: `demo` / `demo1234` (realm `arene`, client `arene-frontend`).

## Known caveats / notes
- `docker compose down` may not remove old `arene-*` containers created outside the current compose project; if you see name conflicts: `docker rm -f $(docker ps -aq --filter "name=^/arene-")`.
- `--no-replicas` removes service replicas but keeps `eureka2` because base services/gateway declare `depends_on: eureka2` in `docker-compose.yml`.
- Keycloak login theme source is `keycloak-theme/` (Keycloakify). Built jar: `keycloak-theme/dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar` (mounted by docker-compose). After theme changes: `cd keycloak-theme && npm run build-keycloak-theme` then restart keycloak container.
- MS7 enterprises/disputes and MS2 team creation are unavailable by design (honest UI states).
- Auth: Keycloak `check-sso`, silent SSO iframe (`Frontend/public/silent-check-sso.html`), no React StrictMode.

## Next steps
1. Decide whether to include current uncommitted changes (Neo Violet theme override + start script + keycloak-theme edits) and commit/push on `feat/astryx-react-frontend`.
2. Rebuild/redeploy Keycloak theme if the login logo/template changes should go live.
3. Merge `feat/astryx-react-frontend` into `main` and push `main`.
4. Visual QA with live stack (dark/light, mobile, role flows): landing, challenges, leaderboard, dev/company/expert/admin.
5. If desired, tune Neo Violet token values further (keep calm/muted) after visual QA.
