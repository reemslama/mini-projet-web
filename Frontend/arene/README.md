# Arène frontend

Angular 21 frontend for the Arène hackathon and bounty platform. Standalone components, signals, Tailwind CSS v4 and the Neo Violet design system.

## Commands

```bash
npm install
npm start          # http://localhost:4200
npm run build
npm test
```

The app expects the API gateway at `http://localhost:8080`. Keycloak defaults live in `src/app/core/config/environment.ts` and must be confirmed with the backend. The app still runs anonymously if Keycloak is unavailable.

## Structure

- `src/styles.css`: Neo Violet tokens (single light theme), Figtree + JetBrains Mono fonts, shared table styles
- `src/app/shared/ui/kit`: shared `Ui*` primitives (button, badge, card, input, checkbox, metric rail, table, tabs, progress, timeline, notice, avatar, sidebar, mobile nav, topbar, dialog, state surfaces)
- `src/app/core/data/arena-fixtures.ts`: canonical fixture data shared by every screen
- `src/app/core`: auth, guards, shells, shared models and API infrastructure
- `src/app/shared/components`: Zard UI internals kept for legacy shared widgets
- `src/app/api-clients`: generated OpenAPI types and thin gateway services
- `src/app/features`: public, profile, developer, company, expert, reputation, admin and system screens

Design references live in `../docs/Design/` (`DESIGN.md`, `screens.html`, `themes.html`, `ui-primitives.md`, `implementation-notes.md`).

API types are generated from the contracts in `../../contracts/` with `openapi-typescript`. Do not hand-edit `api.types.ts` files.
