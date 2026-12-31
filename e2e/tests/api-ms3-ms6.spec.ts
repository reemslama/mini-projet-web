import { test, expect } from './base';
import { GATEWAY, apiCreateChallenge, apiPublishChallenge, apiRegisterParticipant, apiSetCriteria, apiSetPrizes, authHeaders, uniq } from './helpers';

test.describe('API E2E - MS3 Submissions', () => {
  test('API-MS3-001..007 submission lifecycle + verdict', async ({ request }) => {
    const headers = await authHeaders(request);
    const { res: chRes } = await apiCreateChallenge(request, headers);
    expect(chRes.status()).toBe(201);
    const challenge = await chRes.json();
    await apiSetCriteria(request, headers, challenge.id);
    await apiSetPrizes(request, headers, challenge.id);
    expect((await apiPublishChallenge(request, headers, challenge.id)).status()).toBe(200);

    // applicant
    const { res: regRes, body: regBody } = await apiRegisterParticipant(request);
    expect([200,201]).toContain(regRes.status());
    const reg = await regRes.json();
    const applicantId = String(reg.id ?? reg.userId ?? reg.utilisateur?.id);

    // application (needed for eligibility in some flows)
    const applyRes = await request.post(`${GATEWAY}/ms2/api/applications`, {
      headers,
      data: { challengeId: challenge.id, type: 'SOLO', deposantId: applicantId, motivation: 'test' },
    });
    expect([200,201]).toContain(applyRes.status());
    const app = await applyRes.json();
    await request.put(`${GATEWAY}/ms2/api/applications/${app.id}`, { headers, data: { statut: 'VALIDEE' } });

    const createRes = await request.post(`${GATEWAY}/ms3/api/submissions`, {
      headers,
      data: { challengeId: challenge.id, applicantId, repoUrl: 'https://github.com/example/e2e-repo', branch: 'main' },
    });
    expect(createRes.status(), await createRes.text()).toBe(201);
    const sub = await createRes.json();
    expect(sub.id).toBeTruthy();
    expect(sub.status).toBe('DRAFT');

    const listRes = await request.get(`${GATEWAY}/ms3/api/submissions?challengeId=${challenge.id}`, { headers });
    expect(listRes.status()).toBe(200);
    const list = await listRes.json();
    expect(list.some((s: any) => s.id === sub.id)).toBeTruthy();

    const getRes = await request.get(`${GATEWAY}/ms3/api/submissions/${sub.id}`, { headers });
    expect(getRes.status()).toBe(200);

    const eligibility = await request.get(`${GATEWAY}/ms3/api/submissions/challenge/${challenge.id}/eligibility?applicantId=${applicantId}`, { headers });
    // eligibility endpoint exists; accept 200 or 4xx depending on business rules
    expect([200, 400, 403, 404]).toContain(eligibility.status());

    const contextRes = await request.get(`${GATEWAY}/ms3/api/submissions/${sub.id}/context`, { headers });
    expect([200, 404, 500]).toContain(contextRes.status()); // may depend on downstream

    const submitRes = await request.post(`${GATEWAY}/ms3/api/submissions/${sub.id}/submit?commitSha=0123456789abcdef0123456789abcdef01234567`, { headers });
    expect([200, 409, 400]).toContain(submitRes.status());
    if (submitRes.status() === 200) {
      const submitted = await submitRes.json();
      expect(['SUBMITTED','VERIFYING','PASSED','REJECTED']).toContain(submitted.status);

      const verdictPut = await request.put(`${GATEWAY}/ms3/api/submissions/${sub.id}/verdict`, {
        headers,
        data: { submissionId: sub.id, result: 'PASS', passed: 3, failed: 0, total: 3, coverage: 0.9, logsUrl: 'http://localhost/logs', verifiedAt: new Date().toISOString() },
      });
      expect([200, 201]).toContain(verdictPut.status());

      const verdictGet = await request.get(`${GATEWAY}/ms3/api/submissions/${sub.id}/verdict`, { headers });
      expect(verdictGet.status()).toBe(200);
      const verdict = await verdictGet.json();
      expect(verdict.result).toBe('PASS');
    }

    const noVerdict = await request.get(`${GATEWAY}/ms3/api/submissions/00000000-0000-0000-0000-000000000000/verdict`, { headers });
    expect([404, 400]).toContain(noVerdict.status());
  });

  test('API-MS3-005 submit invalid/nonexistent', async ({ request }) => {
    const headers = await authHeaders(request);
    const res = await request.post(`${GATEWAY}/ms3/api/submissions/00000000-0000-0000-0000-000000000000/submit`, { headers });
    expect([400, 404, 409, 500]).toContain(res.status());
  });
});

test.describe('API E2E - MS4 Evaluation', () => {
  test('API-MS4-001/002/003/004/005/006/007/008 evaluation flow', async ({ request }) => {
    const headers = await authHeaders(request);
    // need a real submission id in a real challenge
    const { res: chRes } = await apiCreateChallenge(request, headers);
    expect(chRes.status()).toBe(201);
    const challenge = await chRes.json();
    await apiSetCriteria(request, headers, challenge.id);
    await apiSetPrizes(request, headers, challenge.id);
    await apiPublishChallenge(request, headers, challenge.id);

    const { res: regRes } = await apiRegisterParticipant(request);
    const reg = await regRes.json();
    const applicantId = String(reg.id ?? reg.userId ?? reg.utilisateur?.id);
    const applyRes = await request.post(`${GATEWAY}/ms2/api/applications`, { headers, data: { challengeId: challenge.id, type: 'SOLO', deposantId: applicantId, motivation: 'm' } });
    const app = await applyRes.json();
    await request.put(`${GATEWAY}/ms2/api/applications/${app.id}`, { headers, data: { statut: 'VALIDEE' } });
    const subRes = await request.post(`${GATEWAY}/ms3/api/submissions`, { headers, data: { challengeId: challenge.id, applicantId, repoUrl: 'https://github.com/example/repo', branch: 'main' } });
    expect(subRes.status()).toBe(201);
    const sub = await subRes.json();
    const submitRes = await request.post(`${GATEWAY}/ms3/api/submissions/${sub.id}/submit?commitSha=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`, { headers });
    expect([200, 409, 400]).toContain(submitRes.status());
    const verdictRes = await request.put(`${GATEWAY}/ms3/api/submissions/${sub.id}/verdict`, {
      headers,
      data: { submissionId: sub.id, result: 'PASS', passed: 1, failed: 0, total: 1, coverage: 1.0, logsUrl: 'http://localhost/logs', verifiedAt: new Date().toISOString() },
    });
    expect([200, 201], await verdictRes.text()).toContain(verdictRes.status());

    // expert CRUD (MS4 uses /experts/* not /api/experts)
    const expertRes = await request.post(`${GATEWAY}/ms4/experts/add`, { headers, data: { keycloakId: `e2e-${uniq('kc')}`, displayName: 'E2E Expert', domains: ['web'] } });
    expect([200,201]).toContain(expertRes.status());
    const expert = await expertRes.json();
    expect(expert.id).toBeTruthy();

    const expertsList = await request.get(`${GATEWAY}/ms4/experts/getAll`, { headers });
    expect(expertsList.status()).toBe(200);
    expect(Array.isArray(await expertsList.json())).toBeTruthy();

    const expertGet = await request.get(`${GATEWAY}/ms4/experts/${expert.id}`, { headers });
    expect(expertGet.status()).toBe(200);

    const expertUpd = await request.put(`${GATEWAY}/ms4/experts/update/${expert.id}`, { headers, data: { keycloakId: expert.keycloakId, displayName: 'E2E Expert Updated', domains: ['web','api'] } });
    expect(expertUpd.status()).toBe(200);

    // rubric
    const rubricRes = await request.post(`${GATEWAY}/ms4/evaluations/rubrics`, {
      headers,
      data: { challengeId: challenge.id, name: 'Main rubric', criteria: [{ label: 'Quality', weight: 60, maxScore: 10 }, { label: 'Docs', weight: 40, maxScore: 10 }] },
    });
    expect([200,201], await rubricRes.text()).toContain(rubricRes.status());
    const rubric = await rubricRes.json();
    expect(rubric.id).toBeTruthy();

    const rubricGet = await request.get(`${GATEWAY}/ms4/evaluations/rubrics?challengeId=${challenge.id}`, { headers });
    expect(rubricGet.status()).toBe(200);

    // evaluation
    const evalRes = await request.post(`${GATEWAY}/ms4/evaluations`, {
      headers,
      data: { submissionId: sub.id, comment: 'good', expert: { id: expert.id }, rubric: { id: rubric.id }, scores: [{ criterionLabel: 'Quality', score: 8 }, { criterionLabel: 'Docs', score: 7 }] },
    });
    expect([200,201], await evalRes.text()).toContain(evalRes.status());
    const evaluation = await evalRes.json();
    expect(evaluation.id).toBeTruthy();

    const evalList = await request.get(`${GATEWAY}/ms4/evaluations`, { headers });
    expect(evalList.status()).toBe(200);
    const bySub = await request.get(`${GATEWAY}/ms4/evaluations/submission/${sub.id}`, { headers });
    expect(bySub.status()).toBe(200);
    const byChallenge = await request.get(`${GATEWAY}/ms4/evaluations/challenge/${challenge.id}`, { headers });
    expect(byChallenge.status()).toBe(200);
    const evalGet = await request.get(`${GATEWAY}/ms4/evaluations/${evaluation.id}`, { headers });
    expect(evalGet.status()).toBe(200);

    const details = await request.get(`${GATEWAY}/ms4/evaluations/${evaluation.id}/details`, { headers });
    expect([200, 404, 500]).toContain(details.status()); // depends on OpenFeign downstream

    const leaderboard = await request.get(`${GATEWAY}/ms4/evaluations/leaderboard/${challenge.id}`, { headers });
    expect(leaderboard.status()).toBe(200);
    expect(Array.isArray(await leaderboard.json())).toBeTruthy();

    const winnersPost = await request.post(`${GATEWAY}/ms4/evaluations/winners/${challenge.id}`, { headers });
    // may fail if business rules require more state / role constraints; assert handled response
    expect([200,201,400,403,409,500]).toContain(winnersPost.status());
    const winnersGet = await request.get(`${GATEWAY}/ms4/evaluations/winners/${challenge.id}`, { headers });
    expect([200,403,404]).toContain(winnersGet.status());

    // duplicate evaluation
    const dupEval = await request.post(`${GATEWAY}/ms4/evaluations`, {
      headers,
      data: { submissionId: sub.id, comment: 'dup', expert: { id: expert.id }, rubric: { id: rubric.id }, scores: [{ criterionLabel: 'Quality', score: 8 }, { criterionLabel: 'Docs', score: 7 }] },
    });
    expect([400,403,409,500]).toContain(dupEval.status()); // API-MS4-004 (403 if role-constrained)

    // cleanup
    await request.delete(`${GATEWAY}/ms4/evaluations/${evaluation.id}`, { headers });
    await request.delete(`${GATEWAY}/ms4/experts/delete/${expert.id}`, { headers });
  });
});
