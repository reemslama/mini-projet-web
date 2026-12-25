# Arène Keycloak theme (Keycloakify v11)

Minimal, branded login theme for the `arene` realm (Keycloak 26.x). Uses Keycloakify + React + Vite.

## What it covers
- Custom `Template.tsx` + `theme.css` (no default Keycloak CSS, no external fonts).
- Default Keycloakify pages for all login flows (login, register, reset password, update password, OTP, info/error, etc.) so flows keep working.
- Light/dark via `prefers-color-scheme`.
- Realm branding: **Arène — Hackathons & bounties**.

## Build
```bash
cd keycloak-theme
npm install        # deps already vendored in node_modules
npm run build-keycloak-theme
```
Output jar: `dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar` (and a kc-22-to-25 jar).

## Deploy (local docker-compose)
The jar is mounted into the Keycloak container by `docker-compose.yml`:

```yaml
volumes:
  - ./keycloak-theme/dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar:/opt/keycloak/providers/keycloak-theme.jar:ro
```

To deploy a freshly built jar into a running container:
```bash
docker cp keycloak-theme/dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar \
  arene-keycloak:/opt/keycloak/providers/keycloak-theme.jar
docker restart arene-keycloak
# wait for http://localhost:8180/realms/arene/.well-known/openid-configuration to return 200
```

## Activate the theme
Set `loginTheme` on the realm (persisted in Keycloak DB). Also kept in `keycloak/arene-realm.json` for re-imports:
```bash
TOKEN=$(curl -s -X POST 'http://localhost:8180/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password&client_id=admin-cli&username=admin&password=admin' | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8180/admin/realms/arene > /tmp/realm.json
python3 -c "import json; d=json.load(open('/tmp/realm.json')); d['loginTheme']='arene'; json.dump(d, open('/tmp/realm2.json','w'))"
curl -s -X PUT 'http://localhost:8180/admin/realms/arene' \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' --data-binary @/tmp/realm2.json
```

## Notes
- Theme name: `arene` (see `vite.config.ts` / `kc.gen.tsx`).
- Keycloakify regenerates `src/kc.gen.tsx` during build.
- No `Frontend/`, backend, or other worktree files were modified.
