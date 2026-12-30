# Kubernetes (Minikube) — Arène

Kustomize manifests split by environment and launched via `scripts/minikube.sh|ps1`.

## Modes

| Mode | Scope | Replicas |
|---|---|---|
| `dev` | Minimal slice: Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MS8 MCP, Gateway, Frontend | 1 |
| `test` | Full stack: infra + MS1–MS6 + MS8 + Gateway + Frontend + DBs | 1 per deployment; Eureka peer1 + peer2 |
| `prod` | Full stack, HA topology | 2 replicas for application services, MCP, Gateway, Frontend, Keycloak, RabbitMQ and DBs; Eureka peer1 + peer2 |

Each component uses a single local Docker image (`arene-*:1.0`, frontend `arene-frontend:2.0`) reused by both replicas in `prod`. All Spring services, Gateway and MS8 register with both Eureka peers (`eureka1:8761`, `eureka2:8762`). Frontend, DBs, Keycloak and RabbitMQ are not Eureka clients.

> DB/RabbitMQ replicas are demo-level Deployments without true replication/storage persistence. For real HA use StatefulSets/replication/operators and PVCs.

## Run

Linux/macOS:
```bash
./scripts/minikube.sh start dev|test|prod [--build] [--recreate]
./scripts/minikube.sh stop [--delete]
```

Windows:
```powershell
.\scripts\minikube.ps1 start dev|test|prod [-Build] [-Recreate]
.\scripts\minikube.ps1 stop [-Delete]
```

The launcher builds/loads local images into Minikube, recreates a broken cluster automatically once, imports `keycloak/arene-realm.json` via the `arene-realm` ConfigMap, applies the chosen overlay, waits for deployments, and opens port-forwards.

Access after start:
- Frontend `http://localhost:14200`
- Gateway `http://localhost:18080`
- Keycloak `http://localhost:8180` (`admin/admin`)
- Eureka `http://localhost:18761` / `http://localhost:18762`

## Layout

- `k8s/base/` — namespace, configmap, secret example, realm import ConfigMap, infra (Eureka x2, RabbitMQ, Keycloak, DBs: ms2/ms3/ms4/ms5/keycloak), all app Deployments/Services.
- `k8s/overlays/dev|test|prod/` — scope/replica patches.
