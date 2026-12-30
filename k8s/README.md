# Kubernetes (Minikube) — Arène

Minimal manifests for **local/dev** (Minikube). Not production-hardened.

## Environments (namespaces)
| Env | Namespace | Contenu | Replicas |
|---|---|---|---|
| `dev` | `arene-dev` | infra + `ms3-soumissions` + `ms5-verification` + `ms8-mcp-server` + `api-gateway` + `frontend` | 1 |
| `test` | `arene-test` | toute la plateforme | 1 |
| `prod` | `arene-prod` | toute la plateforme (infra + services) | 2 pour les services/frontend/gateway (DB/infra = 1) |

> `prod` ici = simulation complète en local (pas un vrai prod). Prévoir plus de RAM Minikube.

## Démarrage rapide (script)
```bash
./scripts/start-minikube.sh dev    # ou test | prod
# UI: http://localhost:14200  (le script fait les port-forwards)
```

## Démarrage manuel
```bash
minikube start --memory=4096 --cpus=4          # dev/test (prod: 8192 recommandé)
./scripts/start-minikube.sh dev                # ou test | prod (recommandé)
# ou manuellement : voir scripts/start-minikube.sh pour la liste des manifests par env
```

## Arrêt
```bash
./scripts/stop-minikube.sh dev    # ou test | prod
./scripts/stop-minikube.sh dev --delete   # supprime aussi le cluster
```

## Notes
- Images : `ameen636/arene-*:1.0` (publiques). Pour images locales : `eval $(minikube docker-env)` puis build.
- Secrets : `k8s/base/parts/arene-secrets-secret.yaml` = exemples locaux uniquement (à changer hors local).
- Keycloak realm : importer `keycloak/arene-realm.json` manuellement si besoin.
