import { expect, test } from '@playwright/test';
import { ownerTest } from '../tests/fixtures';
import {
  changeVotingScale,
  createPlanningPokerRoom,
  joinPlanningPokerGuest,
  VOTING_SCALE_TYPE,
  verifyLiveGuestVoting
} from '../tests/helpers/planning-poker';
import { createPollRoom, verifyLiveGuestPollVote } from '../tests/helpers/poll';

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

ownerTest(
  'owner creates a poll and a guest vote updates results live',
  async ({ browser, ownerPage: page }) => {
    await createPollRoom(page, 'E2E lunch poll');
    const { context: guestContext, page: guestPage } = await verifyLiveGuestPollVote(
      browser,
      page,
      'Where should we eat?',
      'Pasta',
      'Tacos'
    );
    try {
      await guestPage.goto('/rooms');
      await expect(guestPage).toHaveURL('/');
      await expect(guestPage.getByRole('heading', { name: 'Start a conversation' })).toHaveCount(0);
    } finally {
      await guestContext.close();
    }
  }
);

ownerTest(
  'owner creates a Planning Poker room and invited guest joins',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(page, 'E2E planning poker');
    const { context: guestContext, page: guestPage } = await joinPlanningPokerGuest(
      browser,
      invitationUrl
    );
    try {
      await expect(page.getByText('Room: E2E planning poker')).toBeVisible();
      await expect(page.getByText('Poker Guest', { exact: true })).toBeVisible();
      await expect(guestPage.getByText('Room: E2E planning poker')).toBeVisible();
      await expect(guestPage.getByRole('list', { name: 'Available voting cards' })).toContainText(
        '13'
      );
      await expect(guestPage.getByRole('heading', { name: 'Participants' })).toBeVisible();
      await expect(
        guestPage
          .getByRole('listitem')
          .filter({ hasText: 'Poker Guest' })
          .getByText('Vote status · In room')
      ).toBeVisible();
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
  }
);

ownerTest(
  'removed Planning Poker guest loses live room access',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(page, 'Removal test room');
    const { context: guestContext, page: guestPage } = await joinPlanningPokerGuest(
      browser,
      invitationUrl,
      'Removed Guest'
    );
    try {
      await page.getByRole('button', { name: 'Remove', exact: true }).click();
      await expect(
        page.getByText('Participant removed. Generate a fresh invitation link for new guests.')
      ).toBeVisible();
      await expect(guestPage.getByRole('heading', { name: 'Join this room' })).toBeVisible();
      await expect(guestPage.getByRole('heading', { name: 'Welcome, Removed Guest' })).toHaveCount(
        0
      );

      await guestPage.reload();
      await guestPage.getByRole('heading', { name: 'Join this room' }).waitFor();
      await expect(guestPage.getByRole('heading', { name: 'Join this room' })).toBeVisible();
    } finally {
      await guestContext.close();
    }
  }
);

ownerTest(
  'Story Points voting scale updates results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Story Points room',
      VOTING_SCALE_TYPE.STORY_POINTS
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, '3', '8');
  }
);

ownerTest(
  'T-shirt Sizes voting scale updates results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E T-shirt room',
      VOTING_SCALE_TYPE.T_SHIRT
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, 'S', 'XL');
  }
);

ownerTest(
  'Fibonacci voting scale updates results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Fibonacci room',
      VOTING_SCALE_TYPE.FIBONACCI
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, '2', '8');
  }
);

ownerTest(
  'Powers of 2 voting scale updates numeric results live for six different voters',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Powers of 2 room',
      VOTING_SCALE_TYPE.POWERS_OF_2
    );
    const expectedCards = ['1', '2', '4', '8', '16', '32'];
    const guests: Awaited<ReturnType<typeof joinPlanningPokerGuest>>[] = [];

    try {
      for (let index = 1; index <= 5; index += 1) {
        guests.push(await joinPlanningPokerGuest(browser, invitationUrl, `Poker Guest ${index}`));
      }

      await expect(
        page.getByRole('list', { name: 'Available voting cards' }).locator('li')
      ).toHaveText(expectedCards);
      for (const guest of guests) {
        await expect(
          guest.page.getByRole('list', { name: 'Available voting cards' }).locator('li')
        ).toHaveText(expectedCards);
      }

      await page.getByRole('button', { name: 'Start round' }).click();
      await expect(page.getByText('0 of 6 participants have submitted.')).toBeVisible();

      await page.getByRole('button', { name: '1', exact: true }).click();
      await expect(page.getByText('1 of 6 participants have submitted.')).toBeVisible();

      for (const [index, guest] of guests.entries()) {
        const vote = expectedCards[index + 1];
        await guest.page.getByRole('button', { name: vote, exact: true }).click();
        await expect(
          page.getByText(`${index + 2} of 6 participants have submitted.`)
        ).toBeVisible();
      }

      for (const guest of guests) {
        await expect(guest.page.getByRole('list', { name: 'Revealed votes' })).toHaveCount(0);
      }

      await page.getByRole('button', { name: 'Reveal votes' }).click();
      const revealedVotes = page.getByRole('list', { name: 'Revealed votes' });
      await expect(revealedVotes).toContainText('Poker Owner');
      for (let index = 0; index < guests.length; index += 1) {
        await expect(revealedVotes).toContainText(`Poker Guest ${index + 1}`);
        await expect(revealedVotes).toContainText(expectedCards[index + 1]);
      }

      await expect(page.getByText('Average', { exact: true })).toBeVisible();
      await expect(page.getByText('Median', { exact: true })).toBeVisible();
      for (const guest of guests) {
        await expect(guest.page.getByRole('list', { name: 'Revealed votes' })).toContainText(
          'Poker Owner'
        );
      }
    } finally {
      await Promise.all(guests.map(({ context }) => context.close()));
    }
  }
);

ownerTest(
  'Priority voting scale updates non-numeric results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Priority room',
      VOTING_SCALE_TYPE.PRIORITY
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, 'P0', 'P4', [
      'P0',
      'P1',
      'P2',
      'P3',
      'P4'
    ]);
  }
);

ownerTest(
  'Effort voting scale updates non-numeric results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Effort room',
      VOTING_SCALE_TYPE.EFFORT
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, 'Trivial', 'Very hard', [
      'Trivial',
      'Easy',
      'Moderate',
      'Hard',
      'Very hard'
    ]);
  }
);

ownerTest(
  'Linear voting scale updates numeric results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Linear room',
      VOTING_SCALE_TYPE.LINEAR
    );
    await verifyLiveGuestVoting(
      browser,
      page,
      invitationUrl,
      '1',
      '10',
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      true
    );
  }
);

ownerTest(
  'Custom voting scale updates results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E Custom room',
      VOTING_SCALE_TYPE.CUSTOM
    );
    await verifyLiveGuestVoting(browser, page, invitationUrl, 'Small', 'Large');
  }
);

ownerTest(
  'changing the voting scale updates results live for a guest vote',
  async ({ browser, ownerPage: page }) => {
    const invitationUrl = await createPlanningPokerRoom(
      page,
      'E2E changed scale room',
      VOTING_SCALE_TYPE.STORY_POINTS
    );
    await changeVotingScale(page, VOTING_SCALE_TYPE.FIBONACCI);
    await verifyLiveGuestVoting(browser, page, invitationUrl, '2', '8');
  }
);

ownerTest('owner can configure each new built-in voting scale', async ({ ownerPage: page }) => {
  await createPlanningPokerRoom(page, 'E2E configure scale room', VOTING_SCALE_TYPE.STORY_POINTS);

  const scales = [
    { type: VOTING_SCALE_TYPE.POWERS_OF_2, cards: ['1', '2', '4', '8', '16', '32'] },
    { type: VOTING_SCALE_TYPE.PRIORITY, cards: ['P0', 'P1', 'P2', 'P3', 'P4'] },
    { type: VOTING_SCALE_TYPE.EFFORT, cards: ['Trivial', 'Easy', 'Moderate', 'Hard', 'Very hard'] },
    { type: VOTING_SCALE_TYPE.LINEAR, cards: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] }
  ] as const;

  for (const { type, cards } of scales) {
    await changeVotingScale(page, type);
    await expect(
      page.getByRole('list', { name: 'Available voting cards' }).locator('li')
    ).toHaveText([...cards]);
  }
});
