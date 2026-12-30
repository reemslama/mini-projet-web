---
title: Livrable 3 — Fonctionnalités métier MS3 & MS5
date: 2026-12-29
tags:
  - livrable
  - fonctionnalites
  - sync
  - async
  - soumission
  - verification
  - partie3
aliases:
  - Partie 3 Fonctionnalités
---

# Livrable 3 — Fonctionnalités métier (MS3 Soumissions + MS5 Vérification)

> [!warning] Mise à jour 2026-12-30
> La version courante de MS5 dans l'arbre de travail a été réduite aux endpoints de similarité (voir `contracts/ms5-verification.openapi.yaml`). Les sections décrivant `POST/GET /api/verifications`, l'outbox, le worker et les 44 tests ne correspondent plus au code courant ; elles conservent la cible historique du livrable.

> [!abstract] Périmètre
> MS3 : 2 features synchro avec 1 MS, 1 feature synchro avec ≥ 2 MS, 3 features asynchrones.
> MS5 (service partagé du groupe) : 2 sync + 2 async sur une **technologie différente**,
> en communication avec les MS Spring.

## 3.1 MS3-Soumissions

| # | Type | Feature | Endpoint | Appels distants |
| --- | --- | --- | --- | --- |
| S1 | sync (1 MS) | Éligibilité d'un défi | `GET /api/submissions/challenge/{id}/eligibility` | MS1-Challenges |
| S2 | sync (1 MS) | Profil candidat | `GET /api/submissions/applicant/{id}/profile` | MS2-Participants |
| S3 | sync (≥ 2 MS) | Contexte d'une soumission | `GET /api/submissions/{id}/context` | MS1 + MS2 |
| A1 | async | Notification création | `submission.created.queue` (`SUBMISSION_CREATED:<id>\|challenge=…\|applicant=…`) | — |
| A2 | async | Soumission figée → vérification | `submission.submitted.queue` (`SUBMISSION_SUBMITTED:<id>\|challenge=…\|applicant=…\|commit=…`) | MS5 (listener) |
| A3 | async | Clôture d'un défi | `POST /api/submissions/challenge/{id}/close` → `submission.command.queue` (`CLOSE_SUBMISSIONS:<challengeId>`) | MS3 lui-même (retrait des brouillons) |

Validation métier à la création (`RemoteSubmissionValidator`) : lecture du défi (MS1) et du
candidat (MS2) via OpenFeign avant persistance — 404 distant → 404, MS injoignable → 503,
deadline dépassée → 409. Deuxième feature « ≥ 2 MS » activable via
`ms3.validation.remote.enabled=true` (défaut en compose).

## 3.2 MS5-Vérification

| # | Type | Feature | Endpoint / transport |
| --- | --- | --- | --- |
| S1 | sync | Lancer une vérification (idempotent, 202/409) | `POST /api/verifications` — enrichit depuis MS3 (Feign) |
| S2 | sync | Consulter une vérification + rapport | `GET /api/verifications/{id}` |
| A1 | async | Consommation `SUBMISSION_SUBMITTED` (RabbitMQ listener) | `submission.submitted.queue` → lance la vérification |
| A2 | async | Outbox → RabbitMQ (pattern **outbox**) | `arene.exchange` (routing key par événement) ; `VerificationWorker` (scheduler, poll 1 s) |

> [!example] Technologie différente de MS3
> MS3 utilise Feign + RabbitTemplate directs. MS5 s'appuie sur le **pattern Outbox**
> (`OutboxEventJpaRepository`, `OutboxDispatcher` toutes les 500 ms) et un **worker planifié**
> (`VerificationWorker`, `ms5.worker.poll-ms=1000`) : les verdicts transitent par la base
> avant publication broker — ordre « DB puis broker » et idempotence.

Logique métier non triviale : politique de verdict déterministe (`VerdictPolicy`), analyse
de similarité (`AnalyzeSimilarity`), commandes validées (`CommandPolicy`), retry de
publication du verdict vers MS3 (`RestClientVerdictPublisher`,
`ms5.verdict.publish.retry-delays-ms=2000,10000,60000`).

## 3.3 Parcours bout-en-bout

```bash
# 1. Créer une soumission (MS3, via Gateway)
curl -X POST http://localhost:18080/ms3/api/submissions \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"challengeId":"11111111-1111-1111-1111-111111111111",
       "applicantId":"22222222-2222-2222-2222-222222222222",
       "repoUrl":"https://github.com/example/solution.git","branch":"main"}'
# → 201 (event SUBMISSION_CREATED sur submission.created.queue)

# 2. Figer la soumission (déclenche SUBMISSION_SUBMITTED → MS5)
curl -X POST "http://localhost:18080/ms3/api/submissions/$ID/submit?commitSha=abc123&deadline=2030-12-31T23:59:59" \
  -H "Authorization: Bearer $TOKEN"
# → MS5 reçoit sur submission.submitted.queue et crée une vérification (202)

# 3. Vérifier (MS5)
curl http://localhost:18080/ms5/api/verifications/$VERIF_ID -H "Authorization: Bearer $TOKEN"
```

## 3.4 Preuves

> [!note] Captures & preuves
> - Tests Maven : MS3 **47 tests / 0 échec**, MS5 **44 tests / 0 échec**.
> - Parcours complet : `docs/evidence/e2e-soumission-verification.txt`
>   (create 201 → submit 200 → verification 202 → COMPLETED PASS 3/3 → MS3 `PASSED`,
>   et CLOSE_SUBMISSIONS → brouillon `WITHDRAWN`).
> - Parcours verdict bout-en-bout historique : [[verdict-e2e]] et
>   `docs/evidence/verdict-e2e-evidence.txt`.
> - Files RabbitMQ et consommateurs : `docs/evidence/rabbitmq-queues.txt`
>   (`submission.command.queue` → 2 consommateurs MS3, `submission.submitted.queue` → MS5).
> - Console RabbitMQ : `http://localhost:15672` — `docs/screenshots/rabbitmq-console.png`.
> - JWT propagé dans le header AMQP : logs `SubmissionCommandConsumer` /
>   `SubmissionSubmittedListener` (voir `e2e-soumission-verification.txt`).
