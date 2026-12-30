import { test, expect } from './base';
import { GATEWAY, apiCreateChallenge, apiPublishChallenge, apiRegisterParticipant, apiSetCriteria, apiSetPrizes, authHeaders, uniq } from './helpers';

test.describe('Cross-service E2E flow', () => {
  test('E2E-FLOW-001..004 publish challenge -> apply -> submit -> verdict -> evaluate -> leaderboard/reputation', async ({ request }) => {
    const headers = await authHeaders(request);

    // 1) Company creates and publishes challenge (MS1)
    const { res: createRes } = await apiCreateChallenge(request, headers, { title: uniq('Flow Challenge') });
    expect(createRes.status(), await createRes.text()).toBe(201);
    const challenge = await createRes.json();
    expect((await apiSetCriteria(request, headers, challenge.id)).status()).toBe(200);
    expect((await apiSetPrizes(request, headers, challenge.id)).status()).toBe(200);
    expect((await apiPublishChallenge(request, headers, challenge.id)).status()).toBe(200);

    // visible in catalog (N3)
    const list = await (await request.get(`${GATEWAY}/ms1/api/challenges?status=PUBLISHED&size=50`)).json();
    expect(list.content.some((c: any) => c.id === challenge.id)).toBeTruthy();

    // 2) Developer registers and applies (MS2)
    const { res: regRes } = await apiRegisterParticipant(request, { role: 'DEVELOPER' });
    expect([200,201]).toContain(regRes.status());
    const dev = await regRes.json();
    const devId = String(dev.id ?? dev.userId ?? dev.utilisateur?.id);
    const applyRes = await request.post(`${GATEWAY}/ms2/api/applications`, {
      headers,
      data: { challengeId: challenge.id, type: 'SOLO', deposantId: devId, motivation: 'End-to-end flow' },
    });
    expect([200,201], await applyRes.text()).toContain(applyRes.status());
    const app = await applyRes.json();
    const validateRes = await request.put(`${GATEWAY}/ms2/api/applications/${app.id}`, { headers, data: { statut: 'VALIDEE' } });
    expect(validateRes.status()).toBe(200);

    // application visible (N4)
    const apps = await (await request.get(`${GATEWAY}/ms2/api/applications?challengeId=${challenge.id}`, { headers })).json();
    expect(apps.some((a: any) => a.id === app.id)).toBeTruthy();

    // 3) Submission draft + submit (MS3)
    const subRes = await request.post(`${GATEWAY}/ms3/api/submissions`, {
      headers,
      data: { challengeId: challenge.id, applicantId: devId, repoUrl: 'https://github.com/example/flow-repo', branch: 'main' },
    });
    expect(subRes.status(), await subRes.text()).toBe(201);
    const sub = await subRes.json();
    const submitRes = await request.post(`${GATEWAY}/ms3/api/submissions/${sub.id}/submit?commitSha=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`, { headers });
    expect([200,409,400], await submitRes.text()).toContain(submitRes.status());

    // 4) Verdict stored/read (MS3 / N6)
    const verdictPut = await request.put(`${GATEWAY}/ms3/api/submissions/${sub.id}/verdict`, {
      headers,
      data: { submissionId: sub.id, result: 'PASS', passed: 5, failed: 0, total: 5, coverage: 0.95, logsUrl: 'http://localhost/logs/flow', verifiedAt: new Date().toISOString() },
    });
    expect([200,201], await verdictPut.text()).toContain(verdictPut.status());
    const verdictGet = await request.get(`${GATEWAY}/ms3/api/submissions/${sub.id}/verdict`, { headers });
    expect(verdictGet.status()).toBe(200);
    expect((await verdictGet.json()).result).toBe('PASS');

    // 5) Expert + rubric + evaluation (MS4)
    const expertRes = await request.post(`${GATEWAY}/ms4/experts/add`, { headers, data: { keycloakId: `flow-${uniq('k')}`, displayName: 'Flow Expert', domains: ['qa'] } });
    expect([200,201]).toContain(expertRes.status());
    const expert = await expertRes.json();
    const rubricRes = await request.post(`${GATEWAY}/ms4/evaluations/rubrics`, { headers, data: { challengeId: challenge.id, name: 'Flow rubric', criteria: [{ label: 'Quality', weight: 100, maxScore: 10 }] } });
    expect([200,201], await rubricRes.text()).toContain(rubricRes.status());
    const rubric = await rubricRes.json();
    const evalRes = await request.post(`${GATEWAY}/ms4/evaluations`, { headers, data: { submissionId: sub.id, expert: { id: expert.id }, rubric: { id: rubric.id }, scores: [{ criterionLabel: 'Quality', score: 9 }], comment: 'solid' } });
    expect([200,201], await evalRes.text()).toContain(evalRes.status());

    // leaderboard (N7 partial)
    const lb = await request.get(`${GATEWAY}/ms4/evaluations/leaderboard/${challenge.id}`, { headers });
    expect(lb.status()).toBe(200);
    const lbBody = await lb.json();
    expect(Array.isArray(lbBody)).toBeTruthy();

    // 6) Reputation event ingestion (MS6 / N7)
    const repEvent = await request.post(`${GATEWAY}/ms6/api/reputation/events`, {
      headers,
      data: { type: 'SUBMISSION_PASSED', developerId: devId, challengeId: challenge.id, weight: 10, occurredAt: new Date().toISOString() },
    });
    expect([200,202]).toContain(repEvent.status());
    const rankings = await request.get(`${GATEWAY}/ms6/api/rankings`);
    expect(rankings.status()).toBe(200);

    // persistence check (N9) - refetch key records
    const chAgain = await request.get(`${GATEWAY}/ms1/api/challenges/${challenge.id}`);
    expect(chAgain.status()).toBe(200);
    const subAgain = await request.get(`${GATEWAY}/ms3/api/submissions/${sub.id}`, { headers });
    expect(subAgain.status()).toBe(200);
  });
});
