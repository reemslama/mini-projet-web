# Handoff — Redesign Arène frontend (Canva design system)

Status: **committed**. Read this before touching the frontend.

## What just happened (one paragraph)

The frontend was redesigned end-to-end onto the design found in
`Frontend/docs/Canva-design/` (`landing.html`, `auth.html`, `Developer-view.html`,
`design-breif.html`). The old Astryx + Tailwind + Stylex stack was removed entirely;
there is now a hand-rolled design system in `src/styles/arena.css` and a component
layer in `src/app/ui.tsx`. Auth goes through Keycloak from a new in-app screen at
`/login` (password grant + registration redirect). Every screen keeps fetching real
data through `src/api-clients/ms1–ms6`.

## Ground rules (from `Frontend/AGENTS.md` + the redesign contract)

1. Design source of truth: `Frontend/docs/design-spec/CONTRACT.md`.
2. No `@astryxdesign/*` imports, no Tailwind, no `style={{…}}` with colors/spacing,
   no raw hex. Everything is an `arena.css` class or a `ui.tsx` component.
3. UI copy is **French** (the Canva design is French). Data-driven strings untouched.
4. Never invent a number the API doesn't return — drop the KPI instead.
5. Edit shared files (`ui.tsx`, `arena.css`, `layouts.tsx`, `App.tsx`) carefully —
   every screen depends on them.

## File map

| Path | Role |
| --- | --- |
| `Frontend/src/styles/arena.css` | All tokens + classes. Scopes: `.marketing` (landing), `.auth-page` bits, app shell, every component. |
| `Frontend/src/app/ui.tsx` | Components (Text, Button, Table, forms, chips, tabs, stepper, KPI…). Contains a **compat layer** shaped like the old Astryx API (`label`, `renderCell`, `clickAction`, `isLoading`, `onChange(value)`…) so screens only changed imports. |
| `Frontend/src/app/layouts.tsx` | `MarketingLayout` (landing) + `AppLayout` (rail 248px + topbar, breadcrumb, search, one primary action). `workspaceHome(roles)` lives here. |
| `Frontend/src/app/App.tsx` | Routes. Every route (except `/` and `/login`) is wrapped in `<Shell crumb="…">`. |
| `Frontend/src/features/public/AuthPage.tsx` | New `/login` screen per `auth.html`. |
| `Frontend/src/core/auth/auth.tsx` | `AuthProvider`. Key additions: `loginWithPassword(email, password)` (Keycloak password grant), `register()`, `login(redirectUri?)`. |
| `Frontend/src/core/auth/guards.tsx` | `RequireAuth` / `RequireRole` now redirect to `/login?returnUrl=…`. |
| `Frontend/src/api-clients/*` | Typed OpenAPI clients MS1–MS6 — unchanged, still the data layer. |
| `Frontend/src/app/view-state.ts` | `useAsyncData` / `useAction` — unchanged. |

## Running / verifying

```bash
cd /home/ameen/mini-projet-web
docker compose up -d                 # Keycloak + gateway + MS1–MS6
docker compose up frontend --build   # rebuild the UI container
# dev mode instead:
cd Frontend && bun install && bun dev   # http://localhost:3000
bun check                             # typecheck (49 files, clean)
bun run build.ts                      # production bundle -> dist/
```

Keycloak test users (seeded in `keycloak/arene-realm.json`):
`demo` / `demo1234` and `test` / `test` — both have DEVELOPER+COMPANY+EXPERT+ADMIN.
At `/login`, type the username in the "Adresse e-mail" field (the password grant
matches on `username`).

## Decisions & gotchas

1. **French copy** — nav, buttons, headers, empty states are French per the design.
   Some internal page body copy (tables on expert/company screens) is still English
   from the old screens; a full French sweep is a follow-up.
2. **In-app login is a real Keycloak password grant** — `POST /realms/arene/protocol/
   openid-connect/token` with `grant_type=password`, then `keycloak.init({token,
   refreshToken, idToken})`. Requires the frontend client's
   `directAccessGrantsEnabled: true` (it is). CORS works because
   `http://localhost:3000` is in the client's `webOrigins`.
3. **GitHub/Google buttons are honest** — the realm has no identity providers, so
   they show an info note instead of pretending. To enable them: add IdPs in
   `keycloak/arene-realm.json` + register the button click to `kc.login({idpHint})`.
4. **"Primes en jeu" was dropped** from the auth side panel — the Challenge schema
   has no `prizes` field on list; prizes are a separate endpoint per challenge.
5. **Keycloak login theme** (`keycloak-theme/`) repaletted violet → ink and rebuilt:
   `npm run build-keycloak-theme` → `dist_keycloak/*.jar` (gitignored; the container
   mounts the jar via docker-compose). `dist_keycloak` was root-owned from an old
   container — reclaim ownership before rebuilding: `sudo chown -R $USER dist_keycloak`.
6. **Subagent quota note** — background agents for page conversions failed on the
   free model limit; conversions were done inline. Keep this in mind for parallel work.
7. **ADMIN inherits all roles** in `auth.tsx` (`extractRoles`) — unchanged behaviour.
8. Shell search navigates to `/challenges?search=…`; `ChallengesPage` reads it.
9. The dev server serves `/silent-check-sso.html` for Keycloak SSO checks
   (`src/index.ts`) — keep it.

## Follow-ups (ranked)

1. Sweep remaining English body copy on internal screens to French (brief.txt has the text).
2. Wire GitHub/Google IdPs in Keycloak and the social buttons.
3. Run the docker stack once and eyeball each space (dev/company/jury/admin) with real data.
4. `AuthPage` register flow: pre-fill the Keycloak registration page with the chosen role
   (currently stored in `sessionStorage["arene.intendedRole"]` only).
5. Optional: extract the compat layer out of `ui.tsx` into `ui-compat.tsx` to keep
   the design components clean.

## Design reference

`Frontend/docs/Canva-design/` (the source HTML/CSS) and
`Frontend/docs/design-spec/` (extracted text + CONTRACT.md). The old Astryx-era
`Frontend/docs/Design/` was deleted — it is the previous UI, not the target.
