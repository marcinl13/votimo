import { expect, test as base, type Page } from '@playwright/test';

type Fixtures = {
  ownerPage: Page;
};

export const ownerTest = base.extend<Fixtures>({
  ownerPage: async ({ page }, use, testInfo) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'New here? Create an account' }).click();
    await page.getByLabel('Your name').fill('Poker Owner');
    await page
      .getByLabel('Email')
      .fill(`e2e-owner-${Date.now()}-${testInfo.workerIndex}@example.com`);
    await page.getByLabel('Password').fill('local-test-password');

    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByLabel('New room name')).toBeVisible();

    await use(page);
  }
});
