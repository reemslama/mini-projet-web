---
title: Commandes Postman — API Gateway (algorithmes et instances)
date: 2026-11-30
tags:
  - arene
  - postman
  - api-gateway
  - load-balancing
  - circuit-breaker
aliases:
  - Tests Postman API Gateway
status: done
---

# Commandes Postman — API Gateway (algorithmes et instances)

> [!abstract] Objectif
> Commandes **à copier une par une**, dans le même terminal, pour prouver que la Gateway change d'algorithme et d'instance. Tout passe par `$GATEWAY_URL` : aucun appel direct à un microservice.

## 0. Variables à poser une seule fois

> [!warning] Ne pas mettre `8080` en dur
> Jenkins occupe souvent `8080` et renvoie `403 No valid crumb was included in the request`.
> `scripts/compose.sh start test` bascule alors la Gateway sur `8088`, `8888` ou `18080`. Le bloc ci-dessous détecte le port réellement ouvert.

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
```

> [!tip] Logs en parallèle
> Ouvrez un second terminal pour voir la décision de routage à chaque appel :
> ```bash
> tail -f scripts/logs/api-gateway.log
> grep -E 'Routing decision:|HeaderHash LB' scripts/logs/api-gateway.log | tail -40
> ```

---

## 1. Gateway en bonne santé

### 1.1 Health — `200`

```bash
postman request GET "$GATEWAY_URL/actuator/health" \
  --script-post-request "pm.test('Gateway health 200', function () { pm.response.to.have.status(200); }); pm.test('Gateway UP', function () { pm.expect(pm.response.json().status).to.eql('UP'); });"
```

### 1.2 Info — `200`

```bash
postman request GET "$GATEWAY_URL/actuator/info" \
  --script-post-request "pm.test('Gateway info 200', function () { pm.response.to.have.status(200); }); pm.test('Gateway app name', function () { pm.expect(pm.response.json().app.name).to.eql('API-Gateway'); });"
```

---

## 2. Changement d'algorithme

### 2.1 MS1 · HeaderHash(X-Route-Key) — routage collant

> [!info] Attendu
> La même clé (`alice`) doit toujours tomber sur la même instance (`8081` ou `8091`) ; `bob` sur l'autre. Les logs affichent `HeaderHash LB [...]` et `algorithm=HeaderHash(X-Route-Key)`.

```bash
postman request GET "$GATEWAY_URL/ms1/api/challenges" \
  -H "X-Route-Key:alice" \
  --script-post-request "pm.test('MS1 alice 200', function () { pm.response.to.have.status(200); }); pm.test('MS1 page', function () { pm.expect(pm.response.json().content).to.be.an('array'); });"
```

```bash
postman request GET "$GATEWAY_URL/ms1/api/challenges" \
  -H "X-Route-Key:bob" \
  --script-post-request "pm.test('MS1 bob 200', function () { pm.response.to.have.status(200); });"
```

```bash
postman request GET "$GATEWAY_URL/ms1/api/challenges" \
  -H "X-Route-Key:alice" \
  --script-post-request "pm.test('MS1 alice again 200', function () { pm.response.to.have.status(200); });"
```

### 2.2 MS2 · Random — `8082` ou `8092` dans la réponse

> [!info] Attendu
> Relancez la commande plusieurs fois : le corps renvoie tantôt `"port":"8082"`, tantôt `"port":"8092"`, sans ordre fixe. Les logs affichent `algorithm=Random`.

```bash
postman request GET "$GATEWAY_URL/ms2/api/participants/hello" \
  --script-post-request "pm.test('MS2 hello 200', function () { pm.response.to.have.status(200); }); pm.test('MS2 instance port', function () { pm.expect(pm.response.json().port).to.be.oneOf(['8082','8092']); });"
```

```bash
postman request GET "$GATEWAY_URL/ms2/api/participants/hello" \
  --script-post-request "pm.test('MS2 hello again 200', function () { pm.response.to.have.status(200); }); pm.test('MS2 instance port', function () { pm.expect(pm.response.json().port).to.be.oneOf(['8082','8092']); });"
```

### 2.3 MS6 · RoundRobin(default) — alternance visible

> [!info] Attendu
> Les appels consécutifs alternent `8086` et `8096` dans la réponse, et les logs affichent `algorithm=RoundRobin(default)` avec l'`upstream` correspondant.

```bash
postman request GET "$GATEWAY_URL/ms6/api/reputation/instance" \
  --script-post-request "pm.test('MS6 instance 200', function () { pm.response.to.have.status(200); }); pm.test('MS6 instance port', function () { pm.expect(pm.response.json().port).to.be.oneOf(['8086','8096']); });"
```

```bash
postman request GET "$GATEWAY_URL/ms6/api/reputation/instance" \
  --script-post-request "pm.test('MS6 instance again 200', function () { pm.response.to.have.status(200); }); pm.test('MS6 instance port', function () { pm.expect(pm.response.json().port).to.be.oneOf(['8086','8096']); });"
```

### 2.4 MS3 / MS4 / MS5 · RoundRobin(default) aussi

> [!note] Preuve dans les logs
> Ces réponses ne montrent pas toujours le port : regardez `upstream=...:8083/:8093`, `:8084/:8087`, `:8085/:8095` dans `scripts/logs/api-gateway.log`.

```bash
postman request GET "$GATEWAY_URL/ms3/api/submissions?challengeId=$CHALLENGE_ID" \
  --script-post-request "pm.test('MS3 list 200', function () { pm.response.to.have.status(200); }); pm.test('MS3 list is array', function () { pm.expect(pm.response.json()).to.be.an('array'); });"
```

```bash
postman request GET "$GATEWAY_URL/ms4/experts/getAll" \
  --script-post-request "pm.test('MS4 experts 200', function () { pm.response.to.have.status(200); }); pm.test('MS4 experts is array', function () { pm.expect(pm.response.json()).to.be.an('array'); });"
```

```bash
postman request GET "$GATEWAY_URL/ms5/actuator/health" \
  --script-post-request "pm.test('MS5 health 200', function () { pm.response.to.have.status(200); }); pm.test('MS5 UP', function () { pm.expect(pm.response.json().status).to.eql('UP'); });"
```

---

## 3. Circuit breaker MS6 et fallback `/fallback/ms`

### 3.1 Cible du fallback (diagnostic direct) — `200`

```bash
postman request GET "$GATEWAY_URL/fallback/ms" \
  --script-post-request "pm.test('Fallback 200', function () { pm.response.to.have.status(200); }); pm.test('Fallback body', function () { pm.expect(pm.response.json().status).to.eql('SERVICE_UNAVAILABLE'); });"
```

### 3.2 État du circuit — `200`

```bash
postman request GET "$GATEWAY_URL/actuator/circuitbreakers" \
  --script-post-request "pm.test('Circuit breakers 200', function () { pm.response.to.have.status(200); }); pm.test('ms6CircuitBreaker present', function () { pm.expect(pm.response.json().circuitBreakers.ms6CircuitBreaker).to.be.an('object'); });"
```

### 3.3 Bascule réelle (optionnel)

```bash
# Arrêter les deux instances MS6, puis rappeler la route :
kill $(cat scripts/run/ms6-reputation-1.pid) $(cat scripts/run/ms6-reputation-2.pid)
```

```bash
postman request GET "$GATEWAY_URL/ms6/api/reputation/instance" \
  --script-post-request "pm.test('MS6 fallback 200', function () { pm.response.to.have.status(200); }); pm.test('SERVICE_UNAVAILABLE', function () { pm.expect(pm.response.json().status).to.eql('SERVICE_UNAVAILABLE'); });"
```

```bash
postman request GET "$GATEWAY_URL/actuator/circuitbreakers" \
  --script-post-request "pm.test('Circuit OPEN', function () { pm.response.to.have.status(200); });"
```

> [!tip] Retour à la normale
> Relancez MS6 (`scripts/compose.sh start test --services ms6`), attendez ~10 s (`waitDurationInOpenState=10s`), puis rejouez le §2.3 : la réponse redevient le JSON de l'instance et le circuit repasse `CLOSED`.

---

## 4. Rappel

- Chaque commande passe par `$GATEWAY_URL` avec le prefix `/ms1` … `/ms6` : aucune n'appelle directement `8081`, `8082`, etc.
- Pour une démonstration « algorithmes + instances » en un seul fichier, utilisez aussi `Backend/api-gateway/api-gateway-load-balancing.http` (VS Code REST Client).
- La collection globale reste disponible :
  `postman collection run "postman/collections/API Gateway.postman_collection.json" --env-var gatewayUrl=$GATEWAY_URL`
- Voir aussi [[postman-tests-soumission-verification]] et [[api-gateway]].
