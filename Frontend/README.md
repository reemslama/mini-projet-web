# Arène — Frontend

Interface React de la plateforme Arène (défis logiciels vérifiés et récompensés), sur le
système de design Canva — voir [`docs/design-spec/CONTRACT.md`](docs/design-spec/CONTRACT.md)
et [`docs/Canva-design/`](docs/Canva-design/).

## Stack

- React 19 + React Router 7 + TypeScript
- Bun (bundler, dev server, typecheck)
- Keycloak (auth : connexion en page (`password grant`) ou redirection)
- Aucune lib de composants : tout vit dans `src/styles/arena.css` + `src/app/ui.tsx`

## Commencer

```bash
bun install
bun dev          # dev server avec HMR sur http://localhost:3000
```

## Vérifier / builder

```bash
bun check        # typecheck
bun run build.ts # bundle de production dans dist/
bun start        # sert dist/ en production
```

## Structure

```
src/
  styles/arena.css        tokens + toutes les classes (porté du design Canva)
  app/ui.tsx              composants (Text, Button, Table, formulaires, …)
  app/layouts.tsx         coque partagée (rail + barre du haut) + layout marketing
  app/App.tsx             routes
  core/auth/              AuthProvider + guards (Keycloak)
  core/api/               http + view-state (useAsyncData / useAction)
  api-clients/            clients typés MS1–MS6
  features/               écrans par espace (public, developer, company, expert, admin)
```

## Espaces

- Public : Marketplace `/challenges`, détail `/challenges/:id`, Classement `/leaderboard`
- Développeur : `/dev/*`
- Entreprise : `/company/*`
- Jury : `/expert/*`
- Admin : `/admin`
- Connexion : `/login`

Les écrans sont rendus dans la coque commune (rail à gauche, groupe par espace, une seule
action primaire dans la barre du haut). Copie d'interface en français.
