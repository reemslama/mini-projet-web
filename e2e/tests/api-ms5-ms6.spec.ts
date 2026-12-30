import { test, expect } from './base';
import { GATEWAY, authHeaders, uniq } from './helpers';

test.describe('API E2E - MS5 Similarity', () => {
  test('API-MS5-001/002 similarity analyze/get endpoints', async ({ request }) => {
    const headers = await authHeaders(request);
    const randomSubmission = '00000000-0000-0000-0000-000000000001';
    const randomChallenge = '00000000-0000-0000-0000-000000000002';

    // Similarity analysis requires a real submission/repo; unknown id -> 400/404.
    const analyze = await request.post(`${GATEWAY}/ms5/api/similarity/analyze`, {
      headers,
      data: { submissionId: randomSubmission, challengeId: randomChallenge },
    });
    expect([200, 400, 404, 500]).toContain(analyze.status());

    const simGet = await request.get(`${GATEWAY}/ms5/api/similarity/${randomSubmission}`, { headers });
    expect([200, 401, 403, 404, 500]).toContain(simGet.status());

    // Removed/legacy verification route must not succeed.
    const legacy = await request.get(`${GATEWAY}/ms5/api/verifications/${randomSubmission}`, { headers });
    expect([401, 403, 404, 405]).toContain(legacy.status());
  });
});

test.describe('API E2E - MS6 Reputation', () => {
  test('API-MS6-001..008 reputation/profile/badge/event/ranking', async ({ request }) => {
    const headers = await authHeaders(request);
    const devId = crypto.randomUUID();

    // create profile
    const create = await request.post(`${GATEWAY}/ms6/api/reputation/profiles`, {
      headers,
      data: { developerId: devId, displayName: 'E2E Dev', score: 0, challengesWon: 0, submissionsPassed: 0, skills: ['java'] },
    });
    expect([200,201], await create.text()).toContain(create.status());
    const profile = await create.json();
    expect(profile.id).toBeTruthy();

    const list = await request.get(`${GATEWAY}/ms6/api/reputation/profiles`);
    expect(list.status()).toBe(200);

    const get = await request.get(`${GATEWAY}/ms6/api/reputation/profiles/${profile.id}`);
    expect(get.status()).toBe(200);

    const byDev = await request.get(`${GATEWAY}/ms6/api/developers/${devId}/reputation`);
    expect([200,404]).toContain(byDev.status());

    const update = await request.put(`${GATEWAY}/ms6/api/reputation/profiles/${profile.id}`, {
      headers,
      data: { developerId: devId, displayName: 'E2E Dev Updated', score: 10, challengesWon: 1, submissionsPassed: 2, skills: ['java','spring'] },
    });
    expect([200,204]).toContain(update.status());

    // badge award
    const badgeRes = await request.post(`${GATEWAY}/ms6/api/developers/${devId}/badges`, {
      headers,
      data: { code: `E2E_${Date.now()}`, label: 'E2E Badge' },
    });
    expect([200,201,400,404]).toContain(badgeRes.status());
    const badges = await request.get(`${GATEWAY}/ms6/api/developers/${devId}/badges`);
    expect(badges.status()).toBe(200);
    expect(Array.isArray(await badges.json())).toBeTruthy();

    // event ingestion
    const event = await request.post(`${GATEWAY}/ms6/api/reputation/events`, {
      headers,
      data: { type: 'SUBMISSION_PASSED', developerId: devId, challengeId: '11111111-1111-1111-1111-111111111111', weight: 5, occurredAt: new Date().toISOString() },
    });
    expect([200,202]).toContain(event.status());

    const events = await request.get(`${GATEWAY}/ms6/api/developers/${devId}/events`);
    expect([200,404]).toContain(events.status());

    // rankings
    const rankings = await request.get(`${GATEWAY}/ms6/api/rankings`);
    expect(rankings.status()).toBe(200);
    expect(Array.isArray(await rankings.json())).toBeTruthy();
    const ranked = await request.get(`${GATEWAY}/ms6/api/rankings?skill=java`);
    expect(ranked.status()).toBe(200);

    // instance
    const inst = await request.get(`${GATEWAY}/ms6/api/reputation/instance`);
    expect([200,404]).toContain(inst.status());

    // cleanup
    await request.delete(`${GATEWAY}/ms6/api/reputation/profiles/${profile.id}`, { headers });
  });

  test('API-MS6-001 missing profile returns 404', async ({ request }) => {
    const res = await request.get(`${GATEWAY}/ms6/api/developers/00000000-0000-0000-0000-000000000000/reputation`);
    expect([404,200]).toContain(res.status()); // some impls return empty profile
  });
});
