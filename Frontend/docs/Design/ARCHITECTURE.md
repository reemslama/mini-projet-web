---
title: Frontend Architecture — Arène
date: 2026-12-25
tags:
  - arene
  - angular
  - architecture
  - frontend
aliases:
  - ARÈNE Frontend Architecture
status: baseline-before-redesign
---

# Frontend Architecture — Arène

Angular 21 single-page application (`Frontend/arene`) for the Arène hackathon platform. Standalone components, signal-based state, OnPush change detection, Tailwind CSS v4, and the **Neo Violet** design system defined in [[DESIGN]].

> [!abstract] Scope
> This document is the scanned baseline of `Frontend/arene` on branch `frontend-change-design-system`, followed by the cleanup decisions applied before the full redesign. Visual tokens and screen catalog live in [[DESIGN]] and [[implementation-notes]].

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Angular 21.2, standalone components, `@angular/build:application` |
| Language | TypeScript 5.9, strict mode, path alias `@/*` → `src/app/*` |
| State | Angular signals + `computed`, local component state (no global store) |
| Styling | Tailwind CSS v4 + CSS custom properties in `src/styles.css` |
| Icons | `@ng-icons/core` + `@ng-icons/lucide` (self-contained `NgIcon` + `provideIcons`) |
| Fonts | Self-hosted `@fontsource-variable/figtree` and `@fontsource-variable/jetbrains-mono` |
| Auth | `keycloak-js` 26 (OIDC / PKCE S256, `check-sso`) |
| HTTP | `provideHttpClient` + `apiErrorInterceptor`, typed clients generated from `contracts/*.openapi.yaml` |
| Tests | Angular unit-test builder + Vitest + jsdom (`npx ng test --watch=false`) |

## Bootstrap

`src/main.ts` → `bootstrapApplication(App, appConfig)`.

`app.config.ts` registers:

1. `provideBrowserGlobalErrorListeners()`
2. `provideRouter(routes)`
3. `provideHttpClient(withInterceptors([apiErrorInterceptor]))`
4. `provideAppInitializer(() => inject(AuthService).init())`

> [!important] Auth initializer is non-blocking
> `AuthService.init()` starts Keycloak asynchronously and returns immediately. If Keycloak is unreachable the app stays anonymous and public routes still render.

## Directory layout

```text
Frontend/
├── ARCHITECTURE.md              # this document
├── README.md
└── arene/
    ├── angular.json             # single project "arene"
    ├── package.json
    ├── src/
    │   ├── main.ts              # bootstrapApplication
    │   ├── index.html
    │   ├── styles.css           # Neo Violet tokens + Tailwind theme + base/components layers
    │   └── app/
    │       ├── app.ts/.html/.css # root RouterOutlet
    │       ├── app.routes.ts     # lazy route tree, two shells + standalone error pages
    │       ├── app.config.ts
    │       ├── api-clients/      # 6 generated typed API clients (ms1–ms6)
    │       ├── core/
    │       │   ├── api/          # apiErrorInterceptor, normalizeApiError, AUTH_REFRESH, query params
    │       │   ├── auth/         # AuthService, authGuard, roleGuard, AuthUser signals
    │       │   ├── config/       # environment.ts (window.__ARENE_CONFIG__ overrides)
    │       │   ├── data/         # arena-fixtures.ts (canonical demo data)
    │       │   ├── layout/       # PublicShellComponent, AppShellComponent
    │       │   └── models/       # AppRole, AuthUser, ViewState, Page<T>, ApiError
    │       ├── features/         # 22 standalone pages grouped by role/domain
    │       └── shared/
    │           └── ui/kit/       # the single active design-system component library
```

## Routing and access control

Routes are lazy-loaded standalone components. Two shell routes share `path: ''`: `PublicShellComponent` (unguarded) and `AppShellComponent` (`authGuard`). Error pages sit outside both shells.

```mermaid
flowchart TD
    A[Request] --> B{Public shell routes<br/>'', challenges, challenges/:id, leaderboard}
    B -->|match| P[PublicShellComponent]
    A --> C{AppShellComponent<br/>authGuard}
    C -->|anonymous| H[Redirect /?returnUrl=...]
    C -->|authenticated| D{Role guard}
    D -->|DEVELOPER| DEV[/dev, registrations, teams, submissions/*/]
    D -->|COMPANY| CO[/company, challenges/new, challenges/:id/edit, monitoring/]
    D -->|EXPERT| EXP[/expert, review/:id, leaderboard/]
    D -->|ADMIN| ADM[/admin/]
    D -->|missing role| F[/forbidden?returnUrl=.../]
    C -->|any role| PROF[/profile, reputation/:id/]
    A -->|403| E403[/forbidden/]
    A -->|500| E500[/500/]
    A -->|fallback| E404[/404/]
```

| Area | Guard | Pages |
| --- | --- | --- |
| Public | none | Landing, Challenge list, Challenge detail, Leaderboard |
| Shared authenticated | `authGuard` | Profile, Reputation detail |
| Developer | `roleGuard(['DEVELOPER'])` | Dashboard, Registrations, Teams, Submission form, Submission detail |
| Company | `roleGuard(['COMPANY'])` | Dashboard, Challenge editor (new/edit), Monitoring |
| Expert | `roleGuard(['EXPERT'])` | Evaluation queue, Review, Expert leaderboard |
| Admin | `roleGuard(['ADMIN'])` | Admin overview |
| System | none | Forbidden (403), Server error (500), Not found (404) |

`ADMIN` inherits every role via `AuthService.hasRole()`. Role guards preserve `returnUrl` on both redirect paths.

## Auth and HTTP layer

- `environment.ts` reads `window.__ARENE_CONFIG__` for `apiBaseUrl`, `keycloak` (`url`, `realm`, `clientId`, optional `silentCheckSsoRedirectUri`), and `roleClaimPath`. Defaults target `http://localhost:8080`.
- `AuthService` uses signals (`user`, `isAuthenticated`, `roles`), maps realm/client role claims (`company`, `developer`, `expert`, `admin`) to `AppRole`, and exposes `getToken()` and `refresh()`.
- `apiErrorInterceptor` owns the `Authorization: Bearer` header, performs a single in-flight 401 token refresh with `X-Auth-Retry`, normalizes error payloads into `ApiError`, and redirects 403 to `/forbidden`.
- `AUTH_REFRESH` injection token lets other auth providers plug into the interceptor without coupling it to `AuthService`.
- `authInterceptor` and `RoleGateComponent` exist but are neither registered nor used.

## Data layer

| Source | Files | Status |
| --- | --- | --- |
| Canonical demo fixtures | `core/data/arena-fixtures.ts` | Active: every screen reads from it so counts, prizes, and deadlines stay consistent |
| Generated API clients | `api-clients/ms{1..6}-*/index.ts` + `api.types.ts` | Typed `HttpClient` services generated from `contracts/*.openapi.yaml`; not yet wired into feature pages |
| Shared HTTP helpers | `core/api/query.ts`, `core/api/api.models.ts` | Used by the generated clients |

> [!warning] Current integration gap
> All 22 feature pages render fixture state and confirm actions locally. The typed API clients are ready (added in `e9e169a`) but no feature calls them yet. This is the main seam for the redesign: swap fixture reads for client observables without rewriting page structure.

## Design system

`src/styles.css` is the single source of truth for the light **Neo Violet** palette (violet `#7c3aed`, pink `#ec4899`, amber `#fbbf24`), typography (Figtree + JetBrains Mono), spacing, radius, and motion tokens. Tokens are exposed to Tailwind v4 through `@theme inline`; `prefers-reduced-motion` collapses transitions.

`shared/ui/kit/` holds the active primitives: `avatar`, `badge`, `button`, `card`, `checkbox`, `dialog`, `error-state`, `input`, `loading-state`, `metric`, `metric-rail`, `mobile-nav`, `navigation`, `notice`, `progress`, `sidebar`, `state`, `table`, `tabs`, `timeline`, `topbar`. The kit uses semantic tokens and native ARIA roles; `kit.spec.ts` covers variants, form control wiring, tabs keyboard navigation, dialog focus/Escape, and progress semantics.

All feature templates are inline Angular templates using `ui-*` components plus Tailwind utility classes. Only `app.html`, `app-shell.html`, and `public-shell.html` are external templates.

## Cleanup applied

> [!success] One UI system only
> The scanned codebase contained two parallel component libraries. The active app used only `shared/ui/kit`; the larger **Zard UI** library (`shared/components`, `shared/core`, Zard-based `shared/ui/*` wrappers, `shared/utils`, `shared/services`, `components.json`) was unreachable dead weight — 176 component files plus ~230 total orphaned files.

Removed:

1. `src/app/shared/components/` — 176 Zard UI files, zero imports from active code.
2. `src/app/shared/core/` — Zard CSS (`zard.css`), event-manager plugins, i18n locales, overlay stack, directives; `provideZard()` removed from `app.config.ts` and its `@import` removed from `styles.css`.
3. Zard-based wrappers in `src/app/shared/ui/` (everything except `kit/`), `shared/utils/`, `shared/services/`, and `components.json`.
4. Dead dependencies in `package.json`: `@angular/cdk`, `@tanstack/angular-table`, `class-variance-authority`, `clsx`, `tailwind-merge`, `ngx-sonner`, `tailwindcss-animate`, `@fontsource-variable/inter`, `@fontsource-variable/space-grotesk`.
5. Unregistered `core/auth/auth.interceptor.ts` and unused `core/auth/role-gate/role-gate.ts` (and their `core/auth/index.ts` exports).

Kept intentionally:

- `api-clients/` and `core/api/query.ts` — contractual typed HTTP layer added for the upcoming backend integration.
- `core/api/auth-refresh.ts` — interceptor extension point.
- `Frontend/docs/Design/` — approved visual specification and screen catalog.

## Verification

```bash
cd Frontend/arene
npm install
npm run build
npx ng test --watch=false
```

| State | Files under `src` | Reachable from `main.ts` + specs | Result |
| --- | ---: | ---: | --- |
| Before cleanup | 306 | 74 (232 orphaned) | Build OK, 5 spec files / 43 tests passing |
| After cleanup | 85 | 69 (16 intentional: 12 generated `api-clients` files, `core/api/query.ts`, `core/api/index.ts`, `index.html`, `styles.css`) | Build OK (422 kB initial), 5 spec files / 43 tests passing |

> [!note] CLI warning
> `Workspace extension with invalid name (packageManager) found.` is emitted by Angular CLI 21 when reading the standard `packageManager` field in `package.json`. It is non-fatal and pre-existing.

## Related notes

- [[DESIGN]] — Neo Violet visual system and color/typography/radius/motion tokens.
- [[implementation-notes]] — token decisions and interaction truth table.
- [API contracts](../../contracts/README.md) — OpenAPI sources for `api-clients/`.
