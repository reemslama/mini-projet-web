import { test, expect } from './base';
import { FRONT, GATEWAY, apiCreateChallenge, apiPublishChallenge, apiRegisterParticipant, apiSetCriteria, apiSetPrizes, authHeaders, loginUI, uniq } from './helpers';

test.describe('UI - Auth & Guards', () => {
  test('UI-LANDING-001 landing page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('body')).toContainText(/Arène|Defis|Défis|hackathon/i);
  });

  test('UI-AUTH-001 auth page renders and social buttons show not-configured note', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('tab', { name: 'Se connecter' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Créer un compte' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuer avec GitHub' }).click();
    await expect(page.getByText(/pas encore configuré/i)).toBeVisible();
  });

  test('UI-GUARD-001 protected routes redirect to login', async ({ page }) => {
    await page.goto('/challenges');
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fchallenges/);
    await page.goto('/dev');
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fdev/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fadmin/);
  });

  test('UI-AUTH-002/004/005 valid login honors returnUrl/workspace', async ({ page }) => {
    await page.goto('/login?returnUrl=%2Fchallenges');
    await page.locator('#em').fill('test');
    await page.locator('#pw').fill('test');
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await page.waitForURL(/\/challenges/, { timeout: 20_000 });
    await expect(page).toHaveURL(/\/challenges/);
  });

  test('UI-AUTH-003 invalid login shows error', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#em').fill('test');
    await page.locator('#pw').fill('wrong-password');
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText(/Connexion impossible|correspond pas/i);
  });

  test('UI-AUTH-007 signup validation blocks missing fields', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('tab', { name: 'Créer un compte' }).click();
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expect(page.getByRole('alert')).toContainText(/Renseignez|mot de passe/i);
  });

  test('UI-AUTH-008/009 signup creates account then signs in; duplicate fails', async ({ page, request }) => {
    const suffix = uniq('ui').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
    const email = `${suffix}@example.test`;
    await page.goto('/login');
    await page.getByRole('tab', { name: 'Créer un compte' }).click();
    await page.locator('#prenom').fill('E2E');
    await page.locator('#nom').fill('Signup');
    await page.locator('#pseudo').fill(suffix);
    await page.locator('#em').fill(email);
    await page.locator('#pw').fill('Password123!');
    await page.getByRole('button', { name: 'Développeur' }).click();
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });
    // logged in now; sign out by clearing session via logout button if present
    // duplicate attempt via API
    const dup = await apiRegisterParticipant(request, { email, pseudo: suffix + 'x', role: 'DEVELOPER' });
    expect([400,409,500]).toContain(dup.status());
  });

  test('UI-GUARD-002/003 role guard blocks developer-only user from admin', async ({ page, request }) => {
    const { body } = await (async () => {
      const r = await apiRegisterParticipant(request, { role: 'DEVELOPER' });
      expect([200,201]).toContain(r.res.status());
      return r;
    })();
    await loginUI(page, body.email as string, body.password as string);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/forbidden/);
    await expect(page.locator('body')).toContainText(/Accès refusé|forbidden|interdit/i);
  });

  test('UI-AUTH-006 logout clears session', async ({ page }) => {
    await loginUI(page);
    // look for logout control
    const logout = page.getByRole('button', { name: /déconnect|logout|sign out/i });
    await expect(logout).toBeVisible();
    await logout.click();
    await page.goto('/dev');
    await expect(page).toHaveURL(/\/login/);
  });

  test('UI-ROUTE-404-001 unknown route shows not found', async ({ page }) => {
    await loginUI(page);
    await page.goto('/this-does-not-exist');
    await expect(page.locator('body')).toContainText(/introuvable|not found|404/i);
  });

  test('UI-ROUTE-500-001 server error page renders', async ({ page }) => {
    await page.goto('/500');
    await expect(page.locator('body')).toContainText(/erreur|error|serveur/i);
  });
});
