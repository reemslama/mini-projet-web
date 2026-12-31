# Arène scripts

Two launchers, one for Docker Compose and one for Minikube, available for Linux/macOS and Windows.

## Docker Compose

Linux/macOS:
```bash
./scripts/compose.sh start dev|test|prod [--build]
./scripts/compose.sh stop [--volumes]
```

Windows (PowerShell):
```powershell
.\scripts\compose.ps1 start dev|test|prod [-Build]
.\scripts\compose.ps1 stop [-Volumes]
```
`compose.bat` is a double-click/CMD wrapper around `compose.ps1`.

### Modes
| Mode | Services |
|---|---|
| `dev` | Minimal slice: Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MS8 MCP, Gateway, Frontend, Prometheus, Grafana (single replicas) |
| `test` | Full stack: infra + MS1–MS6 + MS8 + Gateway + Frontend + Prometheus + Grafana, single replica per service, Eureka x2 |
| `prod` | Same full stack, but **2 containers per app image** (MS1–MS6, MS8, Gateway, Frontend), Keycloak x2, Eureka x2 (eureka1 + eureka2). Each app image is built once and reused by both containers. Services register against both Eureka peers. |

> MySQL/PostgreSQL/RabbitMQ remain single stateful containers in Compose to avoid split data/broken queues. Eureka, Keycloak, Gateway and every application service are replicated in `prod`.

## Minikube

Linux/macOS:
```bash
./scripts/minikube.sh start dev|test|prod [--build] [--recreate]
./scripts/minikube.sh stop [--delete]
```

Windows (PowerShell):
```powershell
.\scripts\minikube.ps1 start dev|test|prod [-Build] [-Recreate]
.\scripts\minikube.ps1 stop [-Delete]
```
`minikube.bat` wraps `minikube.ps1`.

### Modes
| Mode | Deployments |
|---|---|
| `dev` | Minimal slice: Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MS8 MCP, Gateway, Frontend — 1 replica |
| `test` | Full stack: infra + all services + DBs — 1 replica per deployment, Eureka x2 |
| `prod` | Full stack — 2 replicas for application services, MCP, Gateway, Frontend, Keycloak, RabbitMQ and DBs; Eureka peer1 + peer2 |

The Minikube script:
- verifies the Minikube API and automatically recreates a broken cluster once;
- builds host Docker images if needed and loads them into Minikube (one image per component, reused by all replicas);
- applies `k8s/overlays/<mode>`, waits for deployments, starts port-forwards and checks the Keycloak realm.

URLs after start:
- Frontend `http://localhost:14200`
- Gateway `http://localhost:18080`
- Keycloak `http://localhost:8180` (`admin/admin`)
- Eureka `http://localhost:18761` and `http://localhost:18762`
- Prometheus `http://localhost:9090`
- Grafana `http://localhost:3001` (`admin/admin`)

All Spring services (MS1–MS6, MS8, Gateway) register on both Eureka peers via `EUREKA_CLIENT_SERVICEURL_DEFAULTZONE`. Frontend, DBs, Keycloak and RabbitMQ are not Eureka clients (frontend/DBs/broker are infrastructure/apps without Eureka discovery).
