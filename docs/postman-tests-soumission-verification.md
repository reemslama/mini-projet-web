---
title: Commandes Postman — Soumission (MS3) et Vérification (MS5)
date: 2026-11-27
tags:
  - arene
  - postman
  - ms3
  - ms5
  - api-gateway
aliases:
  - Tests Postman MS3/MS5
status: done
---

# Commandes Postman — Soumission (MS3) et Vérification (MS5)

> [!abstract] Objectif
> Commandes **à copier une par une**, dans le même terminal, pour tester les 6 endpoints de MS3 et les 6 endpoints de MS5 **uniquement via la Gateway**. Chaque commande porte ses propres assertions Postman (`pm.test`).

## 0. Variables à poser une seule fois

> [!warning] Ne pas mettre `8080` en dur
> Jenkins occupe souvent le port 8080 et renvoie alors `403 No valid crumb was included in the request`.
> `scripts/compose.sh start test` bascule automatiquement la Gateway sur `8088`, `8888` ou `18080` si 8080 est pris.
> Le bloc ci-dessous détecte le port réellement ouvert : laissez-le faire.

```bash
export GATEWAY_URL=""
for port in 8080 8088 8888 18080; do
  if curl -fsS "http://localhost:$port/actuator/health" >/dev/null 2>&1; then
    export GATEWAY_URL="http://localhost:$port"
    break
  fi
done
echo "Gateway utilisée : ${GATEWAY_URL:-AUCUNE (lancer scripts/compose.sh start test)}"

export CHALLENGE_ID=11111111-1111-1111-1111-111111111111
export APPLICANT_ID=22222222-2222-2222-2222-222222222222

# MS3 n'a pas de jeu de données préchargé : SUBMISSION_ID sera renvoyé par le POST ci-dessous.
export SUBMISSION_ID=""

# MS5 utilise le submissionID conventionnel des tests (StubSubmissionGateway).
export MS5_SUBMISSION_ID=33333333-3333-3333-3333-333333333333

# VERIFICATION_ID sera renvoyé par le POST /ms5/api/verifications ci-dessous.
export VERIFICATION_ID=""
```

> [!warning] Deux identifiants à récupérer
> - Après le **POST MS3**, copiez la valeur de `id` dans `export SUBMISSION_ID="..."`.
> - Après le **POST MS5**, copiez la valeur de `id` dans `export VERIFICATION_ID="..."`.

> [!warning] Instances en double : état non partagé
> `scripts/compose.sh start test` lance aussi les instances de repli MS3 (`8093`) et MS5 (`8095`). Chaque instance utilise une base H2 **en mémoire distincte** : une ressource créée sur l'une est introuvable sur l'autre (le Gateway répartit les appels). Pour une séquence complète, ne gardez qu'une instance par service :
>
> ```bash
> kill $(cat scripts/run/ms3-soumission-2.pid) $(cat scripts/run/ms5-verification-2.pid)
> sleep 40   # laisser le cache de découverte du Gateway oublier les instances arrêtées
> ```
>
> Relancez ensuite les instances avec `GATEWAY_PORT=8088 scripts/compose.sh start test` si vous en avez besoin pour une autre démonstration.

---

## 1. MS3 · Soumission (`/ms3/api/submissions`)

### 1.1 Créer une soumission (brouillon) — `201`

```bash
postman request POST "$GATEWAY_URL/ms3/api/submissions" \
  -H "Content-Type:application/json" \
  --body '{"challengeId":"11111111-1111-1111-1111-111111111111","applicantId":"22222222-2222-2222-2222-222222222222","repoUrl":"https://github.com/example/solution.git","branch":"main"}' \
  --script-post-request "pm.test('MS3 create 201', function () { pm.response.to.have.status(201); }); pm.test('MS3 id returned', function () { pm.expect(pm.response.json().id).to.be.a('string'); });"
```

Puis :

```bash
export SUBMISSION_ID="<id renvoyé par la commande précédente>"
```

### 1.2 Lister les soumissions d'un défi — `200`

```bash
postman request GET "$GATEWAY_URL/ms3/api/submissions?challengeId=$CHALLENGE_ID" \
  --script-post-request "pm.test('MS3 list 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 list is array', function () { pm.expect(pm.response.json()).to.be.an('array'); });"
```

### 1.3 Détail d'une soumission — `200`

```bash
postman request GET "$GATEWAY_URL/ms3/api/submissions/$SUBMISSION_ID" \
  --script-post-request "pm.test('MS3 detail 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 detail is object', function () { pm.expect(pm.response.json()).to.be.an('object'); });"
```

### 1.4 Soumettre définitivement — `200`

```bash
postman request POST "$GATEWAY_URL/ms3/api/submissions/$SUBMISSION_ID/submit?commitSha=abc123&deadline=2030-12-31T23%3A59%3A59" \
  --script-post-request "pm.test('MS3 submit 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 status SUBMITTED', function () { pm.expect(pm.response.json().status).to.eql('SUBMITTED'); });"
```

### 1.5 Enregistrer le verdict — `200`

```bash
postman request PUT "$GATEWAY_URL/ms3/api/submissions/$SUBMISSION_ID/verdict" \
  -H "Content-Type:application/json" \
  --body "{\"submissionId\":\"$SUBMISSION_ID\",\"result\":\"PASS\",\"passed\":3,\"failed\":0,\"total\":3,\"coverage\":95.5,\"logsUrl\":\"https://ci.example.com/builds/42/logs\"}" \
  --script-post-request "pm.test('MS3 verdict PUT 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 result PASS', function () { pm.expect(pm.response.json().result).to.eql('PASS'); });"
```

### 1.6 Lire le verdict — `200`

```bash
postman request GET "$GATEWAY_URL/ms3/api/submissions/$SUBMISSION_ID/verdict" \
  --script-post-request "pm.test('MS3 verdict GET 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 verdict submissionId', function () { pm.expect(pm.response.json().submissionId).to.be.a('string'); });"
```

> [!note] Avant l'étape 1.5
> Le même `GET .../verdict` répond **404** tant qu'aucun verdict n'a été déposé : c'est le comportement prévu par le contrat.

---

## 2. MS5 · Vérification (`/ms5/api`)

### 2.1 Lancer une vérification — `202`

```bash
postman request POST "$GATEWAY_URL/ms5/api/verifications" \
  -H "Content-Type:application/json" \
  -H "X-Requested-By:postman:cli" \
  --body "{\"submissionId\":\"$MS5_SUBMISSION_ID\"}" \
  --script-post-request "pm.test('MS5 launch 202', function () { pm.response.to.have.status(202); }); pm.test('MS5 id returned', function () { pm.expect(pm.response.json().id).to.be.a('string'); });"
```

Puis :

```bash
export VERIFICATION_ID="<id renvoyé par la commande précédente>"
```

### 2.2 État / résultat d'une vérification — `200`

```bash
postman request GET "$GATEWAY_URL/ms5/api/verifications/$VERIFICATION_ID" \
  --script-post-request "pm.test('MS5 status 200', function () { pm.response.to.have.status(200); }); pm.test('MS5 submissionId returned', function () { pm.expect(pm.response.json().submissionId).to.eql('$MS5_SUBMISSION_ID'); });"
```

> [!tip] Worker asynchrone
> Le worker passe la vérification en `COMPLETED` après ~2 s. Relancez la commande si vous voulez voir `result: PASS`.

### 2.3 Logs d'exécution — `200` (`text/plain`)

```bash
postman request GET "$GATEWAY_URL/ms5/api/verifications/$VERIFICATION_ID/logs" \
  --script-post-request "pm.test('MS5 logs 200', function () { pm.response.to.have.status(200); });"
```

### 2.4 Analyser la similarité — `200`

```bash
postman request POST "$GATEWAY_URL/ms5/api/similarity/analyze" \
  -H "Content-Type:application/json" \
  --body "{\"submissionId\":\"$MS5_SUBMISSION_ID\",\"challengeId\":\"$CHALLENGE_ID\"}" \
  --script-post-request "pm.test('MS5 similarity analyze 200', function () { pm.response.to.have.status(200); }); pm.test('MS5 flagged boolean', function () { pm.expect(pm.response.json().flagged).to.be.a('boolean'); });"
```

### 2.5 Rapport de similarité déjà calculé — `200`

```bash
postman request GET "$GATEWAY_URL/ms5/api/similarity/$MS5_SUBMISSION_ID" \
  --script-post-request "pm.test('MS5 similarity GET 200', function () { pm.response.to.have.status(200); }); pm.test('MS5 similarity submissionId', function () { pm.expect(pm.response.json().submissionId).to.eql('$MS5_SUBMISSION_ID'); });"
```

### 2.6 Résumé IA — `503` attendu en local

```bash
postman request POST "$GATEWAY_URL/ms5/api/ai/summarize/$MS5_SUBMISSION_ID" \
  --script-post-request "pm.test('MS5 AI 503 (désactivé en local)', function () { pm.response.to.have.status(503); });"
```

> [!info] Pourquoi 503 ?
> `ms5.ai.enabled=false` dans `Backend/ms5-verification/src/main/resources/application.properties`. Le contrat prévoit explicitement ce `503` : la plateforme reste utilisable sans le service IA.

---

## 3. Rappel

- Aucune commande n'appelle directement `8083` ou `8085` : tout passe par `$GATEWAY_URL` avec le prefix `/ms3` ou `/ms5`.
- Le code de sortie de `postman request` vaut le nombre d'assertions en échec **sauf pour une réponse d'erreur attendue** : la commande `503` du §2.6 renvoie `1` même quand son test passe. Vérifiez alors la ligne `tests ★ N passed` / l'absence de `✗`.
- La collection globale reste disponible si vous préférez `postman collection run` :
  `postman collection run "postman/collections/API Gateway.postman_collection.json" --env-var gatewayUrl=$GATEWAY_URL`
- Pour la chaîne complète verdict MS3 ↔ MS5 (publication automatique et mode pont), voir [[verdict-e2e]].
