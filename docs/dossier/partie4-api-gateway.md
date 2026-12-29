---
title: Livrable 4 — API Gateway (LB, Swagger, Circuit Breaker)
date: 2026-12-29
tags:
  - livrable
  - gateway
  - loadbalancing
  - swagger
  - circuitbreaker
  - partie4
aliases:
  - Partie 4 API Gateway
---

# Livrable 4 — API Gateway

> [!abstract] Périmètre
> Gateway enregistrée dans Eureka, point d'entrée unique, tests Postman par MS via la
> Gateway, capture Eureka, portail Swagger unifié, load balancing Random + algorithme
> non-RR/non-Random, circuit breaker Resilence4j vérifié en arrêtant le MS.

## 4.1 Point d'entrée unique

La Gateway (`arene-api-gateway:1.0`, publiée sur **18080**) est enregistrée dans Eureka et
aiguille via `lb://<serviceId>` avec `StripPrefix` :

| Route | Service cible | Exemple via Gateway |
| --- | --- | --- |
| `/ms1/**` | `lb://ms1-challenges` | `GET http://localhost:18080/ms1/api/challenges` |
| `/ms2/**` | `lb://participants` | `GET http://localhost:18080/ms2/api/participants` |
| `/ms3/**` | `lb://ms3-soumissions` | voir [[partie3-fonctionnalites-ms3-ms5]] |
| `/ms4/**` | `lb://ms4-evaluation` | `GET http://localhost:18080/ms4/api/evaluations` |
| `/ms5/**` | `lb://ms5-verification` | voir [[partie3-fonctionnalites-ms3-ms5]] |
| `/ms6/**` | `lb://ms6-reputation` | `GET http://localhost:18080/ms6/api/reputation` |

## 4.2 Eureka multi-pairs & portail Swagger unifié

- Registres : `http://localhost:18761`, `http://localhost:18762` —
  screenshot `docs/screenshots/eureka-peer1.png`,
  export XML `docs/evidence/openfeign-eureka-apps.xml`.
- Swagger unifié (agrégation springdoc des 6 MS) : `http://localhost:18080/swagger-ui.html` —
  screenshot `docs/screenshots/swagger-portail.png`.

## 4.3 Tests Postman par MS via la Gateway

Preuves existantes : `docs/evidence/postman-run.txt`, `docs/screenshots/api-gateway-postman.png`,
[[postman-tests-soumission-verification]], [[postman-tests-api-gateway-verification]].

Reproduction rapide (token → [[partie2-keycloak-securite]]) :

```bash
curl -i http://localhost:18080/ms3/api/submissions -H "Authorization: Bearer $TOKEN"
curl -i -X POST http://localhost:18080/ms5/api/verifications \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"submissionId":"11111111-1111-1111-1111-111111111111"}'
```

## 4.4 Load balancing : Random + algorithme non-RR/non-Random

| Route | Algorithme | Implémentation |
| --- | --- | --- |
| `/ms2/**` | **Random** | `ParticipantLoadBalancerConfig` (`RandomLoadBalancer`) |
| `/ms1/**` | **Header Hash** (ni RR ni Random) | `ChallengeHashLoadBalancer` — hash du header `X-Route-Key` → même clé, même instance |
| `/ms3/**`, `/ms5/**` | Round Robin (défaut) | Spring Cloud LoadBalancer, 2 instances chacune |

```bash
docker compose --profile lb up -d    # MS1 × 2 (18081/18091), MS2 × 2 (18082/18092)
curl -s http://localhost:18080/ms2/api/participants | jq -r '.[0].id'   # instance varie
curl -s http://localhost:18080/ms1/api/challenges -H "X-Route-Key: fixe" >/dev/null  # même instance
```

Preuve : `docs/evidence/load-balancing.txt` (journal `RoutingAuditFilter`), [[api-gateway]].

## 4.5 Circuit breaker (Resilience4j) sur MS6

`spring-cloud-starter-circuitbreaker-reactor-resilience4j`, route `/ms6/**` avec filtre
`CircuitBreaker` → `fallbackUri=forward:/fallback/ms` (message « Service indisponible »).

**Vérification (preuve `docs/evidence/circuit-breaker.txt`) :**

1. MS6 up : `curl http://localhost:18080/ms6/api/reputation` → 200.
2. `docker stop arene-ms6-reputation-1`.
3. Même requête → état OPEN, bascule sur le fallback (200 + message de secours).
4. `docker start arene-ms6-reputation-1` → retour à la normale après `waitDurationInOpenState`.

## 4.6 Preuves (captures de la pile démarrée)

> [!note] Screenshots & preuves (pile démarrée)
> - `docs/screenshots/eureka-peer1.png` — registre Eureka : MS3 × 2 et MS5 × 2 enregistrés
>   (+ `docs/evidence/eureka-apps.txt`, 8 applications).
> - `docs/screenshots/swagger-portail.png` — portail unifié des 6 MS (18080).
> - `docs/evidence/gateway-lb-roundrobin.txt` — Round Robin MS3/MS5
>   (`algorithm=RoundRobin(default)`, upstream alternés).
> - `docs/evidence/circuit-breaker.txt` — MS6 arrêté → fallback `/fallback/ms` (200),
>   reprise après `docker start`.
> - Postman via Gateway : `docs/evidence/postman-run.txt`, `api-gateway-postman.png`.
