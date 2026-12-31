---
title: E2E Verdict — MS3 Soumission ↔ MS5 Vérification
date: 2026-11-29
tags:
  - arene
  - ms3
  - ms5
  - e2e
  - verdict
  - api-gateway
aliases:
  - Verdict E2E
  - Test de bout en bout du verdict
status: done
---

# E2E Verdict — MS3 Soumission ↔ MS5 Vérification

Chaîne complète exécutée **uniquement via l'API Gateway** : création de soumission → lecture `404` du verdict → dépôt définitif → lancement MS5 → attente du verdict → restitution dans MS3 → lecture finale et cas d'erreur du contrat.

> [!important] Deux modes complémentaires
> **AUTO** : MS5 publie lui-même le verdict dans MS3 (`ms5.verdict.publish.enabled=true`).
> **BRIDGE** : MS5 reste en stub ; le script simule le `PUT` interne pour valider le contrat MS3 seul.

## Commandes

```bash
# 1. Gateway sur 8088 (Jenkins occupe 8080) + MS3 sur 8083
GATEWAY_PORT=8088 scripts/compose.sh start test --demo --services gateway

# 2A. Mode AUTO : redémarrer MS5 avec la restitution activée
java -jar Backend/ms5-verification/target/ms5-verification-0.0.1-SNAPSHOT.jar \
  --server.port=8085 \
  --ms5.verdict.publish.enabled=true \
  --ms3.url=http://localhost:8088/ms3 \
  --ms5.public-base-url=http://localhost:8088

# 3A. E2E strict : exige que MS3 ait reçu le verdict sans aide du script
python3 Backend/soumission/e2e/run_verdict_e2e.py \
  --gateway-url http://localhost:8088 --no-bridge

# 2B. Mode BRIDGE : MS5 démarré sans le flag de publication
java -jar Backend/ms5-verification/target/ms5-verification-0.0.1-SNAPSHOT.jar \
  --server.port=8085 --ms5.public-base-url=http://localhost:8088

# 3B. E2E avec pont explicite (par défaut)
python3 Backend/soumission/e2e/run_verdict_e2e.py --gateway-url http://localhost:8088
```

## Étapes vérifiées

| # | Étape | Résultat attendu |
|---|-------|------------------|
| 1 | `GET /actuator/health` Gateway | `200`, `status=UP` |
| 2 | `POST /ms3/api/submissions` | `201` + identifiant |
| 3 | `GET /ms3/api/submissions/{id}/verdict` | `404` (pas encore de verdict) |
| 4 | `POST /ms3/api/submissions/{id}/submit` | `200` |
| 5 | `POST /ms5/api/verifications` | `202` + identifiant |
| 6 | `GET /ms5/api/verifications/{id}` (poll) | `COMPLETED`, `PASS`/`FAIL` |
| 7 | `GET /ms3/api/submissions/{id}/verdict` | `200`, mêmes `result/passed/failed/total` |
| 8 | `GET /ms3/api/submissions/{id}` | statut `PASSED` ou `REJECTED` cohérent |
| 9 | `PUT` avec `submissionId` divergent / somme incohérente | `409` / `409` |
| 10 | `GET` verdict d'une soumission inconnue | `404` |

## Résultats du 2026-11-29

- **AUTO** : 17 assertions, 0 échec — publication MS5 → MS3 confirmée (les logs MS5 contiennent `verdict restitué à MS3`).
- **BRIDGE** : 18 assertions, 0 échec — le `PUT` du contrat MS3 est accepté et relu.
- `mvn -q test` dans `Backend/soumission` et `Backend/ms5-verification` : `0`.
- `git diff --check` : `0`.

![[verdict-e2e-evidence]]

> [!tip] Idempotence et conflit
> `RestClientVerdictPublisher` fait d'abord un `GET` : si le verdict existe et est identique, le `PUT` est ignoré ; s'il existe et diffère, il lève `ManualOverrideException` et MS5 passe en `ERROR / MANUAL_OVERRIDE` sans émettre `verification.completed`.

## Ce qui manque encore / n'est pas vérifié ici

- [ ] **Persistance partagée** : MS3 et MS5 utilisent H2 en mémoire. Deux instances (`8093`, `8095`) ne partagent pas le verdict ; le mode AUTO exige une seule instance de chaque côté.
- [ ] **RabbitMQ / outbox** : le broker et le `ReconciliationJob` ne sont pas démarrés en local. Le retry MS3 (`ms5.verdict.publish.retry-delays-ms=2000,10000,60000`) est couvert par tests unitaires, pas par un scénario de panne réelle.
- [ ] **Sandbox Docker réelle** : le verdict E2E utilise le runner local déterministe (`LocalFixtureSandbox`), pas un conteneur épinglé.
- [ ] **CI** : le runner n'est pas encore branché dans un pipeline ; commandes à exécuter manuellement pour l'instant.
- [ ] **Auth** : le `PUT /verdict` est appelé sans JWT ; en environnement sécurisé il faudra un compte de service avec le rôle interne.

## Voir aussi

- [[postman-tests-soumission-verification]] — les 12 commandes Postman équivalentes, une par endpoint.
- [[api-gateway]] — routage, load balancing, circuit breaker et portail Swagger unifié.
- `Backend/soumission/e2e/run_http_e2e.py` — E2E HTTP historique de `submissions.http` (MS3 direct).
