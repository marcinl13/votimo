import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { VOTING_SCALE_TYPE, type VotingScaleType } from '../../convex/constants/votingScale.ts';

export { VOTING_SCALE_TYPE };

const scaleNameByType: Record<VotingScaleType, string> = {
  [VOTING_SCALE_TYPE.STORY_POINTS]: 'Story Points',
  [VOTING_SCALE_TYPE.T_SHIRT]: 'T-shirt Sizes',
  [VOTING_SCALE_TYPE.FIBONACCI]: 'Fibonacci',
  [VOTING_SCALE_TYPE.POWERS_OF_2]: 'Powers of 2',
  [VOTING_SCALE_TYPE.PRIORITY]: 'Priority',
  [VOTING_SCALE_TYPE.EFFORT]: 'Effort',
  [VOTING_SCALE_TYPE.LINEAR]: 'Linear',
  [VOTING_SCALE_TYPE.CUSTOM]: 'Custom'
};

export async function createPlanningPokerRoom(
  page: Page,
  roomName: string,
  votingScale: VotingScaleType = VOTING_SCALE_TYPE.STORY_POINTS
): Promise<string> {
  await page.getByRole('link', { name: 'Your rooms' }).click();

  await page.getByRole('button', { name: 'Add room' }).click();

  await expect(page.getByRole('dialog', { name: 'Start a conversation' })).toBeVisible();

  await page.getByLabel('New room name').fill(roomName);
  await page.getByLabel('Room type').selectOption('planningPoker');
  await page.getByLabel('Voting scale').selectOption(votingScale);

  if (votingScale === VOTING_SCALE_TYPE.CUSTOM) {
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

  await expect(page.getByText(`Voting scale: ${scaleNameByType[votingScale]}`)).toBeVisible();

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
  guestVote: string,
  expectedCards?: readonly string[],
  numericResults = false
): Promise<void> {
  const { context: guestContext, page: guestPage } = await joinPlanningPokerGuest(
    browser,
    invitationUrl
  );

  try {
    if (expectedCards) {
      const cardList = page.getByRole('list', { name: 'Available voting cards' });
      const guestCardList = guestPage.getByRole('list', { name: 'Available voting cards' });
      await expect(cardList.locator('li')).toHaveText([...expectedCards]);
      await expect(guestCardList.locator('li')).toHaveText([...expectedCards]);
    }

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

    if (numericResults) {
      await expect(page.getByText('Average', { exact: true })).toBeVisible();
      await expect(page.getByText('Median', { exact: true })).toBeVisible();
    } else if (expectedCards) {
      await expect(page.getByText('Average', { exact: true })).toHaveCount(0);
      await expect(page.getByText('Median', { exact: true })).toHaveCount(0);
    }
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
  votingScale: VotingScaleType
): Promise<void> {
  const scaleConfiguration = page
    .locator('details')
    .filter({ hasText: 'Configure voting scale' });
    
  const isOpen = await scaleConfiguration.evaluate((element) =>
    (element as HTMLDetailsElement).open
  );

  if (!isOpen) await scaleConfiguration.locator('summary').click();

  await page.getByLabel('Voting scale').selectOption(votingScale);

  if (votingScale === VOTING_SCALE_TYPE.CUSTOM) {
    await page.getByLabel('Card 1 label').fill('Small');
    await page.getByLabel('Card 1 numeric value (optional)').fill('1');
    await page.getByLabel('Card 2 label').fill('Large');
    await page.getByLabel('Card 2 numeric value (optional)').fill('8');
  }

  await page.getByRole('button', { name: 'Save scale' }).click();
  await expect(page.getByText('Voting scale updated.')).toBeVisible();
  await expect(page.getByText(`Voting scale: ${scaleNameByType[votingScale]}`)).toBeVisible();
}
