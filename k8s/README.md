# Kubernetes (Minikube) — Arène

Kustomize-based Minikube manifests, split by environment.

## Topology

| Env | What it deploys | Replicas |
|---|---|---|
| `dev` | `ms3-soumissions`, `ms5-verification`, `frontend`, `ms8-mcp-server` + required infra (eureka, rabbitmq, keycloak+db, ms3-db, ms5-db, api-gateway) | 1 (no replicas) |
| `test` | Full stack: infra + all services + DBs | 1 (no replicas) |
| `prod` | Full stack: infra + all services + DBs | 2 for stateless services/infra/gateway/frontend/DBs; eureka stays as 2 instances (`eureka1`+`eureka2`) |

> DB replicas in `prod` are **demo-level** (Deployment `replicas: 2` behind one Service). Real DB HA needs a StatefulSet + replication/operator. Data is ephemeral (no PVC).

## Layout

- `k8s/base/` — namespace, configmap, secret example, infra, all app manifests (1 replica defaults)
- `k8s/overlays/dev|test|prod/` — env-specific selection + replica patches

## Prereqs

- `minikube`, `kubectl`
- Images available as `ameen636/arene-*:1.0` (or build locally with `eval $(minikube docker-env)`)

## Run

```bash
./scripts/start-minikube.sh dev    # or test | prod
```

Manual:

```bash
minikube start --memory=4096 --cpus=4
kubectl apply -k k8s/overlays/test
kubectl -n arene get pods
```

## Access (port-forward)

```bash
kubectl -n arene port-forward svc/frontend 14200:80
kubectl -n arene port-forward svc/api-gateway 18080:8080
kubectl -n arene port-forward svc/keycloak 8180:8080
```

(`start-minikube.sh` opens these automatically when the service exists.)

## Stop

```bash
./scripts/stop-minikube.sh test      # remove env resources
./scripts/stop-minikube.sh test --delete  # also delete minikube cluster
```

## Notes

- Replace `k8s/base/secret.example.yaml` values before any shared use.
- Keycloak is started with `start-dev`; realm auto-import is not wired in-cluster (mount `keycloak/arene-realm.json` via ConfigMap if needed).
