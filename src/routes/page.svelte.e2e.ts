import { expect, test } from '@playwright/test';

test('explains the room and guest polling flow', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Good decisions start with everyone.' })
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Jump in as a guest' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Room ID' })).toBeVisible();
});

test('signed-out visitor is redirected away from owner rooms', async ({ page }) => {
  await page.goto('/rooms');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Start a conversation' })).toHaveCount(0);
});

test('owner creates a poll and a guest vote updates results live', async ({ browser, page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('Poll Owner');
  await page.getByLabel('Email').fill(`owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByLabel('New room name')).toBeVisible();

  await page.getByLabel('New room name').fill('E2E lunch poll');
  await page.getByRole('button', { name: 'Create room' }).click();
  await expect(page.getByRole('heading', { name: 'E2E lunch poll' })).toBeVisible();
  await page.getByRole('link', { name: 'Your rooms' }).click();
  await expect(page.getByText('Polls', { exact: true })).toBeVisible();
  await expect(page.getByText('Open', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /E2E lunch poll/ }).click();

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
    await guestPage.goto('/rooms');
    await expect(guestPage).toHaveURL('/');
    await expect(guestPage.getByRole('heading', { name: 'Start a conversation' })).toHaveCount(0);
  } finally {
    await guestContext.close();
  }
});

test('owner creates a Planning Poker room and invited guest joins', async ({ browser, page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('Poker Owner');
  await page.getByLabel('Email').fill(`poker-owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('link', { name: 'Your rooms' }).click();
  await expect(page.getByRole('button', { name: 'Add room' })).toBeVisible();
  await page.getByRole('button', { name: 'Add room' }).click();
  await expect(page.getByRole('dialog', { name: 'Start a conversation' })).toBeVisible();

  await page.getByLabel('New room name').fill('E2E planning poker');
  await page.getByLabel('Room type').selectOption('planningPoker');
  await page.getByRole('button', { name: 'Create Planning Poker room' }).click();
  await expect(page.getByText('Room: E2E planning poker')).toBeVisible();
  await expect(page.getByText('Voting scale: Story Points')).toBeVisible();
  await page.getByRole('link', { name: 'Your rooms' }).click();
  const planningPokerRoom = page.getByRole('link', { name: /E2E planning poker/ });
  await expect(planningPokerRoom).toContainText('Planning Poker');
  await expect(planningPokerRoom).toContainText('Open');
  await planningPokerRoom.click();

  await page.getByRole('button', { name: 'Generate invitation link' }).click();
  const invitationUrl = await page.getByLabel('Invitation link').inputValue();

  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  try {
    await guestPage.goto(invitationUrl);
    await guestPage.getByLabel('Display name').fill('Poker Guest');
    await guestPage.getByRole('button', { name: 'Join as guest' }).click();
    await expect(guestPage.getByRole('heading', { name: 'Welcome, Poker Guest' })).toBeVisible();
    await expect(guestPage.getByRole('list', { name: 'Available voting cards' })).toContainText(
      '13'
    );
    await expect(guestPage.getByRole('heading', { name: 'Participants' })).toBeVisible();
    await expect(guestPage.getByText('Participant · In room')).toBeVisible();
    await expect(page.getByText('Waiting for the moderator')).toBeVisible();

    await page.getByRole('button', { name: 'Start round' }).click();
    await expect(page.getByText('0 of 2 participants have submitted.')).toBeVisible();
    await expect(guestPage.getByText('0 of 2 participants have submitted.')).toBeVisible();
    await page.getByRole('button', { name: '3', exact: true }).click();
    await expect(page.getByText('1 of 2 participants have submitted.')).toBeVisible();
    await guestPage.getByRole('button', { name: '8', exact: true }).click();
    await expect(page.getByText('2 of 2 participants have submitted.')).toBeVisible();
    await expect(guestPage.getByRole('list', { name: 'Revealed votes' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Reveal votes' }).click();
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Poker Owner');
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Poker Guest');
    await expect(guestPage.getByRole('list', { name: 'Revealed votes' })).toContainText('3');
    await expect(guestPage.getByRole('list', { name: 'Revealed votes' })).toContainText('8');

    await page.getByLabel('Final agreed estimate').selectOption('2');
    await page.getByRole('button', { name: 'Save final estimate' }).click();
    await expect(page.getByText('Final agreed estimate saved.')).toBeVisible();

    await page.getByRole('button', { name: 'Start another round' }).click();
    await expect(page.getByText('Voting is open')).toBeVisible();
    await page.getByRole('button', { name: 'Reset round' }).click();
    await expect(page.getByText('Round reset. Submitted votes were discarded.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start another round' })).toBeVisible();

    await page.getByRole('button', { name: 'Start another round' }).click();
    await expect(page.getByText('0 of 2 participants have submitted.')).toBeVisible();
    await expect(guestPage.getByText('0 of 2 participants have submitted.')).toBeVisible();
    await page.getByRole('button', { name: '3', exact: true }).click();
    await expect(page.getByText('1 of 2 participants have submitted.')).toBeVisible();
    await guestPage.getByRole('button', { name: 'Skip', exact: true }).click();
    await expect(guestPage.getByRole('button', { name: 'Skip', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.getByText('2 of 2 participants have submitted.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Reveal votes' }).click();
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Poker Guest');
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Skipped');
    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('3');
    await expect(page.getByText('1 estimates · 1 skipped.')).toBeVisible();
    await expect(
      page.getByText('Skipped submissions are excluded from estimate statistics.')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close room' }).click();
    await expect(page.getByText('This room is closed and read-only.')).toBeVisible();
    await page.getByRole('link', { name: 'Your rooms' }).click();
    await expect(page.getByText('Closed', { exact: true })).toBeVisible();
  } finally {
    await guestContext.close();
  }
});

test('removed Planning Poker guest loses live room access', async ({ browser, page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('Removal Owner');
  await page.getByLabel('Email').fill(`removal-owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('link', { name: 'Your rooms' }).click();
  await expect(page.getByRole('button', { name: 'Add room' })).toBeVisible();
  await page.getByRole('button', { name: 'Add room' }).click();
  await expect(page.getByRole('dialog', { name: 'Start a conversation' })).toBeVisible();

  await page.getByLabel('New room name').fill('Removal test room');
  await page.getByLabel('Room type').selectOption('planningPoker');
  await page.getByRole('button', { name: 'Create Planning Poker room' }).click();
  await expect(page.getByText('Room: Removal test room')).toBeVisible();
  await page.getByRole('button', { name: 'Generate invitation link' }).click();
  const invitationUrl = await page.getByLabel('Invitation link').inputValue();

  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  try {
    await guestPage.goto(invitationUrl);
    await guestPage.getByLabel('Display name').fill('Removed Guest');
    await guestPage.getByRole('button', { name: 'Join as guest' }).click();
    await expect(guestPage.getByRole('heading', { name: 'Welcome, Removed Guest' })).toBeVisible();

    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(
      page.getByText('Participant removed. Generate a fresh invitation link for new guests.')
    ).toBeVisible();
    await expect(guestPage.getByRole('heading', { name: 'Join this room' })).toBeVisible();
    await expect(guestPage.getByRole('heading', { name: 'Welcome, Removed Guest' })).toHaveCount(0);

    await guestPage.reload();
    await guestPage.getByRole('heading', { name: 'Join this room' }).waitFor();
    await expect(guestPage.getByRole('heading', { name: 'Join this room' })).toBeVisible();
  } finally {
    await guestContext.close();
  }
});
