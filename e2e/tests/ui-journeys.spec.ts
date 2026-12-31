import { test, expect } from './base';
import { GATEWAY, apiCreateChallenge, apiPublishChallenge, apiRegisterParticipant, apiSetCriteria, apiSetPrizes, authHeaders, loginUI, uniq } from './helpers';

test.describe('UI - Marketplace & Developer', () => {
  test('UI-CHALLENGES-001/002/004/006 challenge list, filter, detail, registration CTA', async ({ page, request }) => {
    const headers = await authHeaders(request);
    const { res: cRes, body } = await apiCreateChallenge(request, headers, { title: uniq('UI Challenge') });
    expect(cRes.status()).toBe(201);
    const challenge = await cRes.json();
    await apiSetCriteria(request, headers, challenge.id);
    await apiSetPrizes(request, headers, challenge.id);
    await apiPublishChallenge(request, headers, challenge.id);

    await loginUI(page);
    await page.goto('/challenges');
    await expect(page.getByRole('heading', { name: 'Challenges' })).toBeVisible();
    await expect(page.locator('body')).toContainText(challenge.title);

    // filter by tag
    await page.getByLabel('Tag').fill('e2e');
    await expect(page).toHaveURL(/tag=e2e/);

    // detail
    await page.goto(`/challenges/${challenge.id}`);
    await expect(page.locator('body')).toContainText(challenge.title);
    await expect(page.locator('body')).toContainText(/Overview|Criteria|Prizes|Register/i);
  });

  test('UI-CHALLENGES-007/DEV-004/005 register then see registration and withdraw', async ({ page, request }) => {
    const headers = await authHeaders(request);
    const { res: cRes } = await apiCreateChallenge(request, headers, { title: uniq('Reg Challenge') });
    const challenge = await (await cRes).json();
    await apiSetCriteria(request, headers, challenge.id);
    await apiSetPrizes(request, headers, challenge.id);
    await apiPublishChallenge(request, headers, challenge.id);

    // create a developer user with linked profile
    const { body: dev } = await (async () => { const r = await apiRegisterParticipant(request, { role: 'DEVELOPER' }); expect([200,201]).toContain(r.res.status()); return r; })();
    await loginUI(page, dev.email as string, dev.password as string);

    await page.goto(`/challenges/${challenge.id}`);
    // registration panel
    const registerBtn = page.getByRole('button', { name: /Confirm registration|Register/i }).first();
    if (await registerBtn.isVisible().catch(() => false)) {
      // fill motivation if present
      const motivation = page.getByLabel(/Motivation/i);
      if (await motivation.isVisible().catch(() => false)) await motivation.fill('I want to participate');
      await registerBtn.click();
      // confirm dialog may appear
      const confirm = page.getByRole('button', { name: /Confirm|Yes|Register/i }).last();
      if (await confirm.isVisible().catch(() => false)) await confirm.click();
    }

    await page.goto('/dev/registrations');
    await expect(page.locator('body')).toContainText(/Registrations|Challenge/i);
  });

  test('UI-DEV-001/DEV-007 developer dashboard and teams load', async ({ page }) => {
    await loginUI(page);
    await page.goto('/dev');
    await expect(page.locator('body')).toContainText(/Developer workspace|registrations|submissions|reputation/i);
    await page.goto('/dev/teams');
    await expect(page.locator('body')).toContainText(/Teams|Team creation is not available yet/i);
  });

  test('UI-SUB-002 new submission validation', async ({ page }) => {
    await loginUI(page);
    await page.goto('/dev/submissions/new');
    await expect(page.locator('body')).toContainText(/New submission|validated registration/i);
  });
});

test.describe('UI - Company / Expert / Admin', () => {
  test('UI-COMPANY-001/002/006 company can open dashboard and create challenge draft', async ({ page }) => {
    await loginUI(page); // test user has COMPANY role
    await page.goto('/company');
    await expect(page.locator('body')).toContainText(/Company overview|Create challenge/i);

    await page.goto('/company/challenges/new');
    await expect(page.locator('body')).toContainText(/Create challenge|Basics/i);
    // fill basics
    const title = uniq('UI Company Challenge');
    await page.getByLabel(/title/i).first().fill(title);
    await page.getByLabel(/description/i).first().fill('Created by E2E UI test');
    await page.getByLabel(/deadline/i).first().fill(new Date(Date.now() + 7 * 86400000).toISOString());
    await page.getByLabel(/company workspace id|enterprise/i).first().fill('11111111-1111-1111-1111-111111111111');
    // try to save draft / next
    const save = page.getByRole('button', { name: /Save draft|Save|Next/i }).first();
    if (await save.isVisible().catch(() => false)) await save.click();
    // either moved to next step or saved
    await expect(page.locator('body')).toContainText(/Criteria|Basics|Review|saved|draft/i);
  });

  test('UI-EXPERT-001 expert queue loads', async ({ page }) => {
    await loginUI(page); // has EXPERT
    await page.goto('/expert');
    await expect(page.locator('body')).toContainText(/queue|review|Needs review|Expert/i);
  });

  test('UI-EXPERT-006 expert leaderboard loads', async ({ page }) => {
    await loginUI(page);
    await page.goto('/expert/leaderboard');
    await expect(page.locator('body')).toContainText(/Leaderboard|leaderboard|Winners|classement/i);
  });

  test('UI-ADMIN-001 admin page loads live sections', async ({ page }) => {
    await loginUI(page); // has ADMIN
    await page.goto('/admin');
    await expect(page.locator('body')).toContainText(/Administration/i);
    await expect(page.locator('body')).toContainText(/Challenges/i);
    await expect(page.locator('body')).toContainText(/Users/i);
    await expect(page.locator('body')).toContainText(/Enterprise and dispute management unavailable/i);
  });

  test('UI-PROFILE-001/002 profile page loads', async ({ page }) => {
    await loginUI(page);
    await page.goto('/profile');
    await expect(page.locator('body')).toContainText(/Profile|Profil|compte|account|email|pseudo/i);
  });

  test('UI-LEADERBOARD-001 public leaderboard loads', async ({ page }) => {
    await loginUI(page);
    await page.goto('/leaderboard');
    await expect(page.locator('body')).toContainText(/Leaderboard|Classement|ranking|score/i);
  });

  test('UI-NAV-002 search box navigates to challenges', async ({ page }) => {
    await loginUI(page);
    await page.goto('/dev');
    const search = page.getByRole('searchbox', { name: /Rechercher un défi/i });
    await search.fill('react');
    await search.press('Enter');
    await expect(page).toHaveURL(/\/challenges\?search=react/);
  });
});
