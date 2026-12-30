import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const FRONT = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:14200';
export const GATEWAY = process.env.E2E_GATEWAY_URL ?? 'http://127.0.0.1:18080';
export const KEYCLOAK = process.env.E2E_KEYCLOAK_URL ?? 'http://127.0.0.1:8180';
export const REALM = process.env.E2E_REALM ?? 'arene';
export const CLIENT_ID = process.env.E2E_CLIENT_ID ?? 'arene-frontend';

export const TEST_USER = { email: 'test', password: 'test' }; // has DEVELOPER,ADMIN,EXPERT,COMPANY

export function uniq(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export async function getToken(request: APIRequestContext, username = TEST_USER.email, password = TEST_USER.password) {
  const res = await request.post(`${KEYCLOAK}/realms/${REALM}/protocol/openid-connect/token`, {
    form: {
      grant_type: 'password',
      client_id: CLIENT_ID,
      username,
      password,
      scope: 'openid',
    },
  });
  expect(res.ok(), `token request failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const body = await res.json();
  return body.access_token as string;
}

export async function authHeaders(request: APIRequestContext, username?: string, password?: string) {
  const token = await getToken(request, username, password);
  return { Authorization: `Bearer ${token}` };
}

export async function loginUI(page: Page, email = TEST_USER.email, password = TEST_USER.password) {
  await page.goto('/login');
  await page.getByRole('tab', { name: 'Se connecter' }).click();
  await page.locator('#em').fill(email);
  await page.locator('#pw').fill(password);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  // wait for redirect away from /login
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
}

export async function registerUI(page: Page, data: {
  prenom: string; nom: string; pseudo: string; email: string; password: string; role: 'DEVELOPER'|'COMPANY';
}) {
  await page.goto('/login');
  await page.getByRole('tab', { name: 'Créer un compte' }).click();
  await page.locator('#prenom').fill(data.prenom);
  await page.locator('#nom').fill(data.nom);
  await page.locator('#pseudo').fill(data.pseudo);
  await page.locator('#em').fill(data.email);
  await page.locator('#pw').fill(data.password);
  await page.getByRole('button', { name: data.role === 'COMPANY' ? 'Entreprise' : 'Développeur' }).click();
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
}

export async function apiCreateChallenge(request: APIRequestContext, headers: Record<string,string>, over: Record<string, unknown> = {}) {
  const body = {
    title: uniq('E2E Challenge'),
    description: 'E2E challenge description',
    enterpriseId: '11111111-1111-1111-1111-111111111111',
    deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
    tags: ['e2e', 'test'],
    ...over,
  };
  const res = await request.post(`${GATEWAY}/ms1/api/challenges`, { headers, data: body });
  return { res, body };
}

export async function apiPublishChallenge(request: APIRequestContext, headers: Record<string,string>, id: string) {
  return request.post(`${GATEWAY}/ms1/api/challenges/${id}/publish`, { headers });
}

export async function apiSetCriteria(request: APIRequestContext, headers: Record<string,string>, id: string) {
  return request.put(`${GATEWAY}/ms1/api/challenges/${id}/acceptance-criteria`, {
    headers,
    data: [{ id: 'c1', description: 'Works', weight: 1, testCommand: 'echo ok' }],
  });
}

export async function apiSetPrizes(request: APIRequestContext, headers: Record<string,string>, id: string) {
  return request.put(`${GATEWAY}/ms1/api/challenges/${id}/prizes`, {
    headers,
    data: [
      { rank: 1, amount: 1000, currency: 'EUR' },
      { rank: 2, amount: 500, currency: 'EUR' },
      { rank: 3, amount: 250, currency: 'EUR' },
    ],
  });
}

export async function apiRegisterParticipant(request: APIRequestContext, over: Record<string, unknown> = {}) {
  const suffix = uniq('user').replace(/[^a-zA-Z0-9]/g, '').slice(0, 18);
  const body = {
    prenom: 'E2E',
    nom: 'User',
    email: `${suffix}@example.test`,
    pseudo: suffix,
    password: 'Password123!',
    role: 'DEVELOPER',
    ...over,
  };
  const res = await request.post(`${GATEWAY}/ms2/api/auth/register`, { data: body });
  return { res, body };
}

export async function uiLoginAsNewDeveloper(page: Page, request: APIRequestContext) {
  const { res, body } = await apiRegisterParticipant(request, { role: 'DEVELOPER' });
  expect(res.ok(), `register failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  await loginUI(page, body.email as string, body.password as string);
  return body;
}
