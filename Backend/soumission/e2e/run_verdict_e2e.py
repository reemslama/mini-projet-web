#!/usr/bin/env python3
"""E2E du verdict MS3/MS5, exclusivement via l'API Gateway.

Chaîne testée :
  POST /ms3/api/submissions  -> GET verdict 404 -> POST /submit
  -> POST /ms5/api/verifications -> poll GET /ms5/api/verifications/{id}
  -> GET /ms3/api/submissions/{id}/verdict (publication automatique par MS5)
  -> si MS5 est en mode stub : PUT de pont avec le verdict MS5, puis re-GET
  -> cas d'erreur 409/404 du contrat MS3.

Usage (Gateway sur 8088 car Jenkins occupe souvent 8080) :
    python3 Backend/soumission/e2e/run_verdict_e2e.py --gateway-url http://localhost:8088

Pour tester la restitution **automatique** MS5 -> MS3, démarrer MS5 avec :
    -Dms5.verdict.publish.enabled=true -Dms3.url=http://localhost:8088/ms3
puis utiliser --no-bridge : le script échoue si MS3 n'a pas reçu le verdict.
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta

DEFAULT_CHALLENGE = "11111111-1111-1111-1111-111111111111"
DEFAULT_APPLICANT = "22222222-2222-2222-2222-222222222222"
DEADLINE = "2030-12-31T23:59:59"


class Result:
    def __init__(self, status: int, body, raw: str):
        self.status = status
        self.body = body
        self.raw = raw


def call(method: str, url: str, payload=None, timeout: float = 10.0) -> Result:
    data = None
    headers = {"Accept": "application/json"}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
        headers["X-Requested-By"] = "e2e-verdict"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read().decode("utf-8", "replace")
            status = response.status
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", "replace")
        status = error.code
    try:
        body = json.loads(raw) if raw else None
    except ValueError:
        body = raw
    return Result(status, body, raw)


class Runner:
    def __init__(self, gateway: str, timeout: float, allow_bridge: bool):
        self.gateway = gateway.rstrip("/")
        self.timeout = timeout
        self.allow_bridge = allow_bridge
        self.passed = 0
        self.failed = 0
        self.mode = None

    def url(self, path: str) -> str:
        return self.gateway + "/" + path.lstrip("/")

    def step(self, label: str, condition: bool, detail: str = "") -> bool:
        if condition:
            self.passed += 1
            print(f"[PASS] {label}")
            return True
        self.failed += 1
        print(f"[FAIL] {label}" + (f" — {detail}" if detail else ""))
        return False

    def expect(self, label: str, result: Result, status: int) -> bool:
        return self.step(label, result.status == status,
                         f"HTTP {result.status} attendu {status} ; {result.raw[:240]}")

    def run(self, challenge_id: str, applicant_id: str, poll_timeout: float) -> None:
        health = call("GET", self.url("/actuator/health"), timeout=self.timeout)
        if not self.expect("Gateway /actuator/health", health, 200):
            return
        if not self.step("Gateway status UP",
                         isinstance(health.body, dict) and health.body.get("status") == "UP"):
            return

        created = call("POST", self.url("/ms3/api/submissions"), {
            "challengeId": challenge_id,
            "applicantId": applicant_id,
            "repoUrl": "https://github.com/example/verdict-e2e.git",
            "branch": "main",
        }, self.timeout)
        if not self.expect("MS3 créer une soumission", created, 201):
            return
        submission_id = created.body.get("id")
        if not self.step("MS3 identifiant renvoyé", bool(submission_id)):
            return
        sub_url = self.url(f"/ms3/api/submissions/{submission_id}")

        absent = call("GET", sub_url + "/verdict", timeout=self.timeout)
        if not self.expect("MS3 verdict absent avant dépôt", absent, 404):
            return

        submitted = call("POST", sub_url + "/submit?" + urllib.parse.urlencode({
            "commitSha": "e2e-verdict", "deadline": DEADLINE}), timeout=self.timeout)
        if not self.expect("MS3 soumettre définitivement", submitted, 200):
            return

        launched = call("POST", self.url("/ms5/api/verifications"), {
            "submissionId": submission_id}, self.timeout)
        if not self.expect("MS5 lancer la vérification", launched, 202):
            return
        verification_id = launched.body.get("id")
        if not self.step("MS5 identifiant renvoyé", bool(verification_id)):
            return

        deadline = time.monotonic() + poll_timeout
        completed = None
        while time.monotonic() < deadline:
            completed = call("GET", self.url(f"/ms5/api/verifications/{verification_id}"),
                             timeout=self.timeout)
            if completed.status != 200:
                break
            status = completed.body.get("status")
            if status in ("COMPLETED", "ERROR"):
                break
            time.sleep(0.5)
        if not self.step("MS5 vérification terminale",
                         completed is not None and completed.status == 200
                         and completed.body.get("status") == "COMPLETED",
                         completed.raw[:240] if completed else "aucune réponse"):
            return
        verdict_ms5 = completed.body
        self.step("MS5 verdict déterministe",
                  verdict_ms5.get("result") in ("PASS", "FAIL") and verdict_ms5.get("total", 0) > 0,
                  json.dumps(verdict_ms5)[:240])

        ms3_verdict = call("GET", sub_url + "/verdict", timeout=self.timeout)
        if ms3_verdict.status == 200:
            self.mode = "AUTO"
            self.step("MS3 verdict publié automatiquement par MS5", True)
        elif ms3_verdict.status == 404 and self.allow_bridge:
            self.mode = "BRIDGE"
            print("[INFO] MS5 en mode stub : simulation du PUT interne MS5 -> MS3")
            bridged = call("PUT", sub_url + "/verdict", {
                "submissionId": submission_id,
                "result": verdict_ms5.get("result"),
                "passed": verdict_ms5.get("passed"),
                "failed": verdict_ms5.get("failed"),
                "total": verdict_ms5.get("total"),
                "coverage": verdict_ms5.get("coverage"),
                "logsUrl": self.url(f"/ms5/api/verifications/{verification_id}/logs"),
                "verifiedAt": verdict_ms5.get("finishedAt"),
            }, self.timeout)
            if not self.expect("PUT verdict MS3 (pont MS5)", bridged, 200):
                return
            ms3_verdict = call("GET", sub_url + "/verdict", timeout=self.timeout)
            self.expect("MS3 relit le verdict déposé", ms3_verdict, 200)
        else:
            self.expect("MS3 verdict restitué par MS5", ms3_verdict, 200)
            return

        if isinstance(ms3_verdict.body, dict):
            self.step("MS3 et MS5 sont d'accord sur le verdict",
                      ms3_verdict.body.get("result") == verdict_ms5.get("result")
                      and ms3_verdict.body.get("passed") == verdict_ms5.get("passed")
                      and ms3_verdict.body.get("failed") == verdict_ms5.get("failed")
                      and ms3_verdict.body.get("total") == verdict_ms5.get("total"),
                      json.dumps(ms3_verdict.body)[:240])

        final_submission = call("GET", sub_url, timeout=self.timeout)
        expected_status = "PASSED" if verdict_ms5.get("result") == "PASS" else "REJECTED"
        self.expect("MS3 lit la soumission finale", final_submission, 200)
        self.step("MS3 statut final cohérent",
                  isinstance(final_submission.body, dict)
                  and final_submission.body.get("status") == expected_status,
                  f"attendu {expected_status}")

        mismatch = call("PUT", sub_url + "/verdict", {
            "submissionId": "00000000-0000-0000-0000-000000000000",
            "result": "PASS", "passed": 1, "failed": 0, "total": 1}, self.timeout)
        self.expect("MS3 refuse un id de verdict divergent", mismatch, 409)

        incoherent = call("PUT", sub_url + "/verdict", {
            "submissionId": submission_id,
            "result": "FAIL", "passed": 3, "failed": 3, "total": 10}, self.timeout)
        self.expect("MS3 refuse passed + failed != total", incoherent, 409)

        unknown = call("GET", self.url(
            "/ms3/api/submissions/00000000-0000-0000-0000-000000000000/verdict"), timeout=self.timeout)
        self.expect("MS3 verdict inconnu -> 404", unknown, 404)

    def report(self) -> int:
        print(f"\n{self.passed} passed, {self.failed} failed (mode verdict : {self.mode or 'none'})")
        gaps = []
        if self.mode == "BRIDGE":
            gaps.append("ms5.verdict.publish.enabled=false : redémarrer MS5 avec "
                        "-Dms5.verdict.publish.enabled=true -Dms3.url=<gateway>/ms3")
        gaps.append("MS3/MS5 utilisent H2 en mémoire : plusieurs instances ne partagent pas le verdict")
        gaps.append("RabbitMQ et le ReconciliationJob ne sont pas démarrés en local")
        if gaps:
            print("\nMissing / non vérifié :")
            for gap in gaps:
                print(f"  - {gap}")
        return 0 if self.failed == 0 else 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gateway-url", default="http://localhost:8088")
    parser.add_argument("--challenge-id", default=DEFAULT_CHALLENGE)
    parser.add_argument("--applicant-id", default=DEFAULT_APPLICANT)
    parser.add_argument("--timeout", type=float, default=10.0)
    parser.add_argument("--poll-timeout", type=float, default=30.0)
    parser.add_argument("--no-bridge", action="store_true",
                        help="ne pas simuler le PUT MS5 : exiger la publication automatique")
    args = parser.parse_args()
    runner = Runner(args.gateway_url, args.timeout, not args.no_bridge)
    runner.run(args.challenge_id, args.applicant_id, args.poll_timeout)
    return runner.report()


if __name__ == "__main__":
    sys.exit(main())
