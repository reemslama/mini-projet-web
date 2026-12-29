# Kubernetes (Minikube) — Arène

Minimal manifests for **local/dev** (Minikube). Not production-hardened (small resources, single replicas, simple secrets).

## Prereqs
- `minikube`, `kubectl`, Docker images available as `ameen636/arene-*:1.0` (or build locally).

## Quick start (local images)
```bash
minikube start --memory=4096 --cpus=4
# use minikube's docker daemon so it can see local images
eval $(minikube docker-env)
# (optional) build images locally, or docker pull ameen636/arene-*:1.0
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.example.yaml   # replace values first for real use
kubectl apply -f k8s/infra.yaml
kubectl apply -f k8s/apps.yaml
kubectl -n arene get pods
```

## Access
```bash
kubectl -n arene port-forward svc/api-gateway 18080:8080
kubectl -n arene port-forward svc/frontend 14200:80
kubectl -n arene port-forward svc/keycloak 8180:8080
```

## Notes
- Single replica per service, low memory requests/limits (student/demo setup).
- Secrets in `secret.example.yaml` are placeholders; change before any shared use.
- Keycloak realm import: mount/provide `keycloak/arene-realm.json` via a ConfigMap if you need auto-import in-cluster.
