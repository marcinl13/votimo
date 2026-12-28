import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

export async function createPollRoom(page: Page, roomName: string): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('Poll Owner');
  await page.getByLabel('Email').fill(`owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByLabel('New room name')).toBeVisible();
  await page.getByLabel('New room name').fill(roomName);
  await page.getByRole('button', { name: 'Create room' }).click();
  await expect(page.getByRole('heading', { name: roomName })).toBeVisible();
  await page.getByRole('link', { name: 'Your rooms' }).click();
  await expect(page.getByText('Polls', { exact: true })).toBeVisible();
  await expect(page.getByText('Open', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: new RegExp(roomName) }).click();
}

export async function verifyLiveGuestPollVote(
  browser: Browser,
  page: Page,
  question: string,
  firstOption: string,
  secondOption: string
): Promise<{ context: BrowserContext; page: Page }> {
  await page.getByLabel('Poll question').fill(question);
  await page.getByLabel('Option 1').fill(firstOption);
  await page.getByLabel('Option 2').fill(secondOption);
  await page.getByRole('button', { name: 'Open poll' }).click();
  await expect(page.getByRole('heading', { name: question })).toBeVisible();

  const context = await browser.newContext();
  const guestPage = await context.newPage();
  await guestPage.goto(page.url());
  await guestPage.getByLabel('Display name').fill('Guest voter');
  await guestPage.getByRole('button', { name: 'Join as guest' }).click();
  await expect(guestPage.getByText('Welcome, Guest voter. Cast one vote per poll.')).toBeVisible();
  await guestPage.getByRole('button', { name: `Vote for ${firstOption}` }).click();
  await expect(guestPage.getByText('Your vote is in.')).toBeVisible();
  await expect(guestPage.getByRole('button', { name: `Vote for ${secondOption}` })).toHaveCount(0);
  await expect(page.getByText('1 · 100%')).toBeVisible();

  return { context, page: guestPage };
}
