import { expect, test } from '@playwright/test';

test('explains the room and guest polling flow', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Good decisions start with everyone.' })
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Jump in as a guest' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Room ID' })).toBeVisible();
});

test('owner creates a poll and a guest vote updates results live', async ({ browser, page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('Poll Owner');
  await page.getByLabel('Email').fill(`owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();

  await page.getByLabel('New room name').fill('E2E lunch poll');
  await page.getByRole('button', { name: 'Create room' }).click();
  await expect(page.getByRole('heading', { name: 'E2E lunch poll' })).toBeVisible();

  await page.getByLabel('Poll question').fill('Where should we eat?');
  await page.getByLabel('Option 1').fill('Pasta');
  await page.getByLabel('Option 2').fill('Tacos');
  await page.getByRole('button', { name: 'Open poll' }).click();
  await expect(page.getByRole('heading', { name: 'Where should we eat?' })).toBeVisible();

  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  try {
    await guestPage.goto(page.url());
    await guestPage.getByLabel('Display name').fill('Guest voter');
    await guestPage.getByRole('button', { name: 'Join as guest' }).click();
    await expect(
      guestPage.getByText('Welcome, Guest voter. Cast one vote per poll.')
    ).toBeVisible();
    await guestPage.getByRole('button', { name: 'Vote for Pasta' }).click();
    await expect(guestPage.getByText('Your vote is in.')).toBeVisible();
    await expect(guestPage.getByRole('button', { name: 'Vote for Tacos' })).toHaveCount(0);
    await expect(page.getByText('1 · 100%')).toBeVisible();
  } finally {
    await guestContext.close();
  }
});
