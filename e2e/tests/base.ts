import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      (window as any).__ARENE_CONFIG__ = {
        keycloak: { url: 'http://127.0.0.1:8180', realm: 'arene', clientId: 'arene-frontend' },
      };
    });
    await use(page);
  },
});

export { expect };
