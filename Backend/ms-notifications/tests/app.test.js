const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');

function startTestServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('GET /api/notifications/challenges/:id/digest aggregates MS1 and MS2', async () => {
  const mockHttp = {
    async get(url) {
      if (url.includes('/api/challenges/c1/applications')) {
        return { data: [{ id: 'a1', statut: 'ACCEPTED' }, { id: 'a2', statut: 'PENDING' }] };
      }
      if (url.includes('/api/challenges/c1')) {
        return {
          data: {
            id: 'c1',
            title: 'Défi IA',
            status: 'PUBLISHED',
            deadline: new Date(Date.now() + 24 * 3600000).toISOString(),
            prizes: [{ rank: 1, amount: 1500, currency: 'EUR' }]
          }
        };
      }
      throw new Error('Unexpected URL ' + url);
    }
  };

  const { server, baseUrl } = await startTestServer(createApp({ httpClient: mockHttp }));
  try {
    const res = await fetch(`${baseUrl}/api/notifications/challenges/c1/digest`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.title, 'Défi IA');
    assert.equal(body.totalPrizePool, 1500);
    assert.equal(body.applicantCount, 2);
    assert.equal(body.acceptedCount, 1);
    assert.equal(body.urgencyLevel, 'CRITICAL');
  } finally {
    server.close();
  }
});

test('GET /api/notifications/developers/:id/dashboard aggregates MS2 and MS6', async () => {
  const mockHttp = {
    async get(url) {
      if (url.includes('/api/users/d1')) {
        return { data: { id: 'd1', prenom: 'Chaima', nom: 'Dahdouh', pseudo: 'cdahdouh', githubUsername: 'chaima' } };
      }
      if (url.includes('/api/developers/d1/reputation')) {
        return { data: { score: 300, challengesWon: 2, submissionsPassed: 5, badges: [{ code: 'FIRST_WIN' }] } };
      }
      throw new Error('Unexpected URL ' + url);
    }
  };

  const { server, baseUrl } = await startTestServer(createApp({ httpClient: mockHttp }));
  try {
    const res = await fetch(`${baseUrl}/api/notifications/developers/d1/dashboard`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.fullName, 'Chaima Dahdouh');
    assert.equal(body.reputationTier, 'EXPERT');
    assert.equal(body.challengesWon, 2);
  } finally {
    server.close();
  }
});

test('POST /api/notifications/challenges/:id/remind-deadline publishes to RabbitMQ', async () => {
  const published = [];
  const mockHttp = {
    async get() {
      return { data: { id: 'c1', title: 'Défi Cloud', status: 'PUBLISHED', deadline: '2026-12-20T12:00:00' } };
    }
  };
  const mockPublisher = async (queue, payload) => {
    published.push({ queue, payload });
    return true;
  };

  const { server, baseUrl } = await startTestServer(createApp({ httpClient: mockHttp, rabbitPublisher: mockPublisher }));
  try {
    const res = await fetch(`${baseUrl}/api/notifications/challenges/c1/remind-deadline`, { method: 'POST' });
    assert.equal(res.status, 202);
    const body = await res.json();
    assert.equal(body.status, 'PUBLISHED_TO_RABBITMQ');
    assert.equal(published.length, 1);
    assert.equal(published[0].queue, 'challengeDeadlineQueue');
  } finally {
    server.close();
  }
});
