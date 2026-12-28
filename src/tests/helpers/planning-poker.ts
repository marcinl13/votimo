import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

export async function createPlanningPokerRoom(
  page: Page,
  roomName: string,
  votingScale: 'Story Points' | 'T-shirt Sizes' | 'Fibonacci' | 'Custom' = 'Story Points'
): Promise<string> {
  await page.goto('/');

  await page
    .getByRole('button', {
      name: 'New here? Create an account'
    })
    .click();

  await page.getByLabel('Your name').fill('Poker Owner');
  await page.getByLabel('Email').fill(`owner-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('local-test-password');

  await page
    .getByRole('button', {
      name: 'Create account',
      exact: true
    })
    .click();

  await page.getByRole('link', { name: 'Your rooms' }).click();

  await page.getByRole('button', { name: 'Add room' }).click();

  await expect(page.getByRole('dialog', { name: 'Start a conversation' })).toBeVisible();

  await page.getByLabel('New room name').fill(roomName);
  await page.getByLabel('Room type').selectOption('planningPoker');
  await page
    .getByLabel('Voting scale')
    .selectOption(
      votingScale === 'Story Points'
        ? 'storyPoints'
        : votingScale === 'T-shirt Sizes'
          ? 'tShirt'
          : votingScale.toLowerCase()
    );

  if (votingScale === 'Custom') {
    await page.getByLabel('Card 1 label').fill('Small');
    await page.getByLabel('Card 1 numeric value (optional)').fill('1');
    await page.getByLabel('Card 2 label').fill('Large');
    await page.getByLabel('Card 2 numeric value (optional)').fill('8');
  }

  await page
    .getByRole('button', {
      name: 'Create Planning Poker room'
    })
    .click();

  await expect(page.getByText(`Room: ${roomName}`)).toBeVisible();

  await expect(page.getByText(`Voting scale: ${votingScale}`)).toBeVisible();

  await page
    .getByRole('button', {
      name: 'Generate invitation link'
    })
    .click();

  return page.getByLabel('Invitation link').inputValue();
}

export async function verifyLiveGuestVoting(
  browser: Browser,
  page: Page,
  invitationUrl: string,
  ownerVote: string,
  guestVote: string
): Promise<void> {
  const { context: guestContext, page: guestPage } = await joinPlanningPokerGuest(
    browser,
    invitationUrl
  );

  try {
    await page.getByRole('button', { name: 'Start round' }).click();

    await expect(page.getByText('0 of 2 participants have submitted.')).toBeVisible();

    await page
      .getByRole('button', {
        name: ownerVote,
        exact: true
      })
      .click();

    await expect(page.getByText('1 of 2 participants have submitted.')).toBeVisible();

    await guestPage
      .getByRole('button', {
        name: guestVote,
        exact: true
      })
      .click();

    // Owner sees the guest submission without refreshing.
    await expect(page.getByText('2 of 2 participants have submitted.')).toBeVisible();

    await page.getByRole('button', { name: 'Reveal votes' }).click();

    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Poker Owner');

    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText('Poker Guest');

    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText(ownerVote);

    await expect(page.getByRole('list', { name: 'Revealed votes' })).toContainText(guestVote);
  } finally {
    await guestContext.close();
  }
}

export async function joinPlanningPokerGuest(
  browser: Browser,
  invitationUrl: string,
  displayName = 'Poker Guest'
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(invitationUrl);
  await page.getByLabel('Display name').fill(displayName);
  await page.getByRole('button', { name: 'Join as guest' }).click();
  await expect(page.getByRole('heading', { name: `Welcome, ${displayName}` })).toBeVisible();

  return { context, page };
}

export async function changeVotingScale(
  page: Page,
  votingScale: 'Story Points' | 'T-shirt Sizes' | 'Fibonacci' | 'Custom'
): Promise<void> {
  await page.getByText('Configure voting scale').click();
  await page
    .getByLabel('Voting scale')
    .selectOption(
      votingScale === 'Story Points'
        ? 'storyPoints'
        : votingScale === 'T-shirt Sizes'
          ? 'tShirt'
          : votingScale.toLowerCase()
    );

  if (votingScale === 'Custom') {
    await page.getByLabel('Card 1 label').fill('Small');
    await page.getByLabel('Card 1 numeric value (optional)').fill('1');
    await page.getByLabel('Card 2 label').fill('Large');
    await page.getByLabel('Card 2 numeric value (optional)').fill('8');
  }

  await page.getByRole('button', { name: 'Save scale' }).click();
  await expect(page.getByText('Voting scale updated.')).toBeVisible();
  await expect(page.getByText(`Voting scale: ${votingScale}`)).toBeVisible();
}
