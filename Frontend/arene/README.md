# Arène frontend

Angular 21 frontend for the Arène hackathon and bounty platform. Standalone components, signals, Tailwind CSS v4 and Zard UI.

## Commands

```bash
npm install
npm start          # http://localhost:4200
npm run build
npm test
```

The app expects the API gateway at `http://localhost:8080`. Keycloak defaults live in `src/app/core/config/environment.ts` and must be confirmed with the backend. The app still runs anonymously if Keycloak is unavailable.

## Structure

- `src/styles.css`: Arène tokens, fonts and Zard theme
- `src/app/core`: auth, guards, shells, shared models and API infrastructure
- `src/app/shared/components`: generated Zard UI components
- `src/app/shared/ui`: Arène custom components
- `src/app/api-clients`: generated OpenAPI types and thin gateway services
- `src/app/features`: public, profile, developer, company, expert, reputation and admin screens

API types are generated from the contracts in `../../contracts/` with `openapi-typescript`. Do not hand-edit `api.types.ts` files.
