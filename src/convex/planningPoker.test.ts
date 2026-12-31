import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { modules } from '../tests/convex.setup';

async function createPlanningPokerRoom(t: ReturnType<typeof convexTest>) {
  return t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Sprint planning',
      ownerId: 'owner-1',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'storyPoints',
        cards: [1, 2, 3, 5, 8, 13].map((value) => ({ label: String(value), value }))
      }
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'owner-1',
      displayName: 'Owner',
      role: 'owner',
      joinedAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'moderator-1',
      displayName: 'Moderator',
      role: 'moderator',
      joinedAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'participant-1',
      displayName: 'Participant',
      role: 'participant',
      joinedAt: Date.now()
    });
    return roomId;
  });
}

test('only owners change scales and the active round keeps its scale snapshot', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });

  await expect(
    moderator.mutation(api.planningPoker.setVotingScale, {
      roomId,
      votingScale: { type: 'fibonacci' }
    })
  ).rejects.toThrow('Only the room owner');

  const roundId = await moderator.mutation(api.planningPoker.startRound, { roomId });
  const round = await t.run((ctx) => ctx.db.get(roundId));
  expect(round?.votingScale.cards.map((card) => card.value)).toEqual([1, 2, 3, 5, 8, 13]);

  await expect(
    owner.mutation(api.planningPoker.setVotingScale, {
      roomId,
      votingScale: { type: 'fibonacci' }
    })
  ).rejects.toThrow('cannot change during an active round');
  await expect(owner.mutation(api.planningPoker.startRound, { roomId })).rejects.toThrow(
    'already active'
  );
  await expect(participant.mutation(api.planningPoker.startRound, { roomId })).rejects.toThrow(
    'Only room owners and moderators'
  );

  await moderator.mutation(api.planningPoker.resetRound, { roundId });
  expect(await t.run((ctx) => ctx.db.get(roundId))).toBeNull();
  await owner.mutation(api.planningPoker.setVotingScale, {
    roomId,
    votingScale: { type: 'fibonacci' }
  });

  const nextRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  expect(
    await t.run((ctx) => ctx.db.get(nextRoundId).then((nextRound) => nextRound?.votingScale.type))
  ).toBe('fibonacci');
});

test('reset removes active round votes while starting a later round preserves revealed rounds', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  const voteId = await t.run((ctx) =>
    ctx.db.insert('planningPokerVotes', {
      roomId,
      roundId,
      userId: 'participant-1',
      displayName: 'Participant',
      cardIndex: 2,
      createdAt: Date.now()
    })
  );

  await owner.mutation(api.planningPoker.resetRound, { roundId });
  expect(await t.run((ctx) => ctx.db.get(voteId))).toBeNull();

  const revealedRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await t.run((ctx) =>
    ctx.db.patch(revealedRoundId, { phase: 'revealed', revealedAt: Date.now() })
  );
  const nextRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  const rounds = await owner.query(api.planningPoker.listRounds, { roomId });
  expect(rounds.map((round) => round.id)).toEqual([nextRoundId, revealedRoundId]);
});

test('vote selection can be changed or withdrawn before reveal and is private to others', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 0 });
  await moderator.mutation(api.planningPoker.castVote, { roundId, cardIndex: 1 });
  const ownerRound = await owner.query(api.planningPoker.getRound, { roundId });
  expect(ownerRound).toMatchObject({
    phase: 'active',
    submittedCount: 2,
    myCardIndex: null,
    votes: null
  });
  expect(ownerRound.participants.find((member) => member.userId === 'participant-1')).toMatchObject(
    {
      hasVoted: true
    }
  );
  expect(
    ownerRound.participants.find((member) => member.userId === 'participant-1')
  ).not.toHaveProperty('cardIndex');
  expect((await participant.query(api.planningPoker.getRound, { roundId })).myCardIndex).toBe(0);
  const moderatorRound = await moderator.query(api.planningPoker.getRound, { roundId });
  expect(moderatorRound).toMatchObject({ votes: null, myCardIndex: 1 });
  expect(
    moderatorRound.participants.find((member) => member.userId === 'participant-1')
  ).not.toHaveProperty('cardIndex');

  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 5 });
  expect(
    await t.run((ctx) =>
      ctx.db
        .query('planningPokerVotes')
        .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', 'participant-1'))
        .collect()
    )
  ).toHaveLength(1);

  await participant.mutation(api.planningPoker.withdrawVote, { roundId });
  expect((await owner.query(api.planningPoker.getRound, { roundId })).submittedCount).toBe(1);
  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 4 });
  await moderator.mutation(api.planningPoker.revealRound, { roundId });

  const revealedByOwner = await owner.query(api.planningPoker.getRound, { roundId });
  const revealedByParticipant = await participant.query(api.planningPoker.getRound, { roundId });
  expect(revealedByOwner.phase).toBe('revealed');
  expect(revealedByOwner.votes).toEqual(revealedByParticipant.votes);
  expect(revealedByOwner.votes).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        userId: 'participant-1',
        displayName: 'Participant',
        cardIndex: 4
      }),
      expect.objectContaining({ userId: 'moderator-1', displayName: 'Moderator', cardIndex: 1 })
    ])
  );
  await expect(
    participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 2 })
  ).rejects.toThrow('no longer open');
  await expect(participant.mutation(api.planningPoker.withdrawVote, { roundId })).rejects.toThrow(
    'no longer open'
  );
});

test('participants can submit Skip in an active round but not after reveal', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const outsider = t.withIdentity({ subject: 'outsider' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 2 });
  await participant.mutation(api.planningPoker.skipVote, { roundId });

  const storedVotes = await t.run((ctx) =>
    ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', 'participant-1'))
      .collect()
  );
  expect(storedVotes).toHaveLength(1);
  expect(storedVotes[0]).toMatchObject({ skipped: true });
  expect(storedVotes[0].cardIndex).toBeUndefined();
  expect(
    await t.run((ctx) =>
      ctx.db
        .query('planningPokerVotes')
        .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', 'outsider'))
        .collect()
    )
  ).toHaveLength(0);
  expect(await owner.query(api.planningPoker.getRound, { roundId })).toMatchObject({
    phase: 'active',
    submittedCount: 1,
    votes: null
  });
  const ownerView = await owner.query(api.planningPoker.getRound, { roundId });
  expect(ownerView.mySkip).toBe(false);
  expect(
    ownerView.participants.find((member) => member.userId === 'participant-1')
  ).not.toHaveProperty('skipped');
  expect(await participant.query(api.planningPoker.getRound, { roundId })).toMatchObject({
    myCardIndex: null,
    mySkip: true,
    votes: null
  });
  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 4 });
  const changedBackToCard = await t.run((ctx) =>
    ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', 'participant-1'))
      .unique()
  );
  expect(changedBackToCard).toMatchObject({ cardIndex: 4, skipped: false });
  await participant.mutation(api.planningPoker.skipVote, { roundId });
  await participant.mutation(api.planningPoker.withdrawVote, { roundId });
  expect((await owner.query(api.planningPoker.getRound, { roundId })).submittedCount).toBe(0);
  await participant.mutation(api.planningPoker.skipVote, { roundId });
  expect((await owner.query(api.planningPoker.getRound, { roundId })).submittedCount).toBe(1);
  await expect(outsider.mutation(api.planningPoker.skipVote, { roundId })).rejects.toThrow(
    'not a member'
  );

  await owner.mutation(api.planningPoker.revealRound, { roundId });
  await expect(participant.mutation(api.planningPoker.skipVote, { roundId })).rejects.toThrow(
    'no longer open'
  );
});

test('invalid cards and non-member vote access are rejected', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const outsider = t.withIdentity({ subject: 'outsider' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  await expect(
    t.withIdentity({ subject: 'participant-1' }).mutation(api.planningPoker.castVote, {
      roundId,
      cardIndex: 99
    })
  ).rejects.toThrow('valid voting card');
  await expect(outsider.query(api.planningPoker.getRound, { roundId })).rejects.toThrow(
    'not a member'
  );
  await expect(
    outsider.mutation(api.planningPoker.castVote, { roundId, cardIndex: 0 })
  ).rejects.toThrow('not a member');
  await expect(
    t
      .withIdentity({ subject: 'participant-1' })
      .mutation(api.planningPoker.revealRound, { roundId })
  ).rejects.toThrow('Only room owners and moderators');
});

test('removing a member discards their sealed vote from an active round', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 3 });

  await owner.mutation(api.rooms.removeParticipant, { roomId, userId: 'participant-1' });

  const progress = await owner.query(api.planningPoker.getRound, { roundId });
  expect(progress.submittedCount).toBe(0);
  expect(progress.participantCount).toBe(2);
  await expect(participant.query(api.planningPoker.getRound, { roundId })).rejects.toThrow(
    'not a member'
  );
  await expect(
    participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 1 })
  ).rejects.toThrow('not a member');
  await expect(participant.mutation(api.planningPoker.withdrawVote, { roundId })).rejects.toThrow(
    'not a member'
  );
});

test('revealed numeric results and moderator estimate remain separate', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  await owner.mutation(api.planningPoker.castVote, { roundId, cardIndex: 0 });
  await moderator.mutation(api.planningPoker.castVote, { roundId, cardIndex: 2 });
  await participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 5 });
  await moderator.mutation(api.planningPoker.revealRound, { roundId });

  const revealed = await participant.query(api.planningPoker.getRound, { roundId });
  if (revealed.phase !== 'revealed') throw new Error('Expected revealed round results.');
  expect(revealed.results).toMatchObject({
    voterCount: 3,
    distribution: [
      { count: 1 },
      { count: 0 },
      { count: 1 },
      { count: 0 },
      { count: 0 },
      { count: 1 }
    ],
    lowest: { label: '1', value: 1 },
    highest: { label: '13', value: 13 },
    median: 3
  });
  expect(revealed.results.average).toBeCloseTo(17 / 3);
  expect(revealed.finalEstimate).toBeNull();

  await expect(
    participant.mutation(api.planningPoker.setFinalEstimate, { roundId, cardIndex: 3 })
  ).rejects.toThrow('Only room owners and moderators');
  await moderator.mutation(api.planningPoker.setFinalEstimate, { roundId, cardIndex: 3 });
  const withEstimate = await owner.query(api.planningPoker.getRound, { roundId });
  if (withEstimate.phase !== 'revealed') throw new Error('Expected revealed round results.');
  expect(withEstimate.finalEstimate).toEqual({
    cardIndex: 3,
    card: { label: '5', value: 5 }
  });
  expect(withEstimate.results.average).toBeCloseTo(17 / 3);

  const evenRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await owner.mutation(api.planningPoker.castVote, { roundId: evenRoundId, cardIndex: 0 });
  await moderator.mutation(api.planningPoker.castVote, { roundId: evenRoundId, cardIndex: 2 });
  await owner.mutation(api.planningPoker.revealRound, { roundId: evenRoundId });
  const evenResults = await owner.query(api.planningPoker.getRound, { roundId: evenRoundId });
  if (evenResults.phase !== 'revealed') throw new Error('Expected revealed round results.');
  expect(evenResults.results.average).toBe(2);
  expect(evenResults.results.median).toBe(2);
});

test('non-numeric and empty rounds report applicable statistics only', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  await owner.mutation(api.planningPoker.setVotingScale, {
    roomId,
    votingScale: { type: 'tShirt' }
  });

  const tshirtRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await owner.mutation(api.planningPoker.castVote, { roundId: tshirtRoundId, cardIndex: 3 });
  await moderator.mutation(api.planningPoker.castVote, { roundId: tshirtRoundId, cardIndex: 1 });
  await owner.mutation(api.planningPoker.revealRound, { roundId: tshirtRoundId });
  const tshirtResults = (await owner.query(api.planningPoker.getRound, { roundId: tshirtRoundId }))
    .results;
  expect(tshirtResults).toMatchObject({
    voterCount: 2,
    lowest: { label: 'S' },
    highest: { label: 'L' },
    average: null,
    median: null
  });

  const emptyRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await owner.mutation(api.planningPoker.revealRound, { roundId: emptyRoundId });
  expect(
    (await owner.query(api.planningPoker.getRound, { roundId: emptyRoundId })).results
  ).toMatchObject({
    voterCount: 0,
    lowest: null,
    highest: null,
    average: null,
    median: null
  });
});

test('revealed Skip is visible but excluded from numeric and non-numeric estimates', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const numericRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  await owner.mutation(api.planningPoker.castVote, { roundId: numericRoundId, cardIndex: 0 });
  await moderator.mutation(api.planningPoker.skipVote, { roundId: numericRoundId });
  await participant.mutation(api.planningPoker.castVote, { roundId: numericRoundId, cardIndex: 5 });
  await owner.mutation(api.planningPoker.revealRound, { roundId: numericRoundId });

  const numericRound = await participant.query(api.planningPoker.getRound, {
    roundId: numericRoundId
  });
  if (numericRound.phase !== 'revealed') throw new Error('Expected revealed round results.');
  expect(numericRound.votes).toEqual(
    expect.arrayContaining([expect.objectContaining({ displayName: 'Moderator', skipped: true })])
  );
  const skippedVote = numericRound.votes.find((vote) => vote.displayName === 'Moderator');
  expect(skippedVote).not.toHaveProperty('cardIndex');
  expect(skippedVote).not.toHaveProperty('card');
  expect(numericRound.results).toMatchObject({
    voterCount: 2,
    skippedCount: 1,
    distribution: [
      { count: 1 },
      { count: 0 },
      { count: 0 },
      { count: 0 },
      { count: 0 },
      { count: 1 }
    ],
    lowest: { label: '1', value: 1 },
    highest: { label: '13', value: 13 },
    average: 7,
    median: 7
  });

  await owner.mutation(api.planningPoker.setVotingScale, {
    roomId,
    votingScale: { type: 'tShirt' }
  });
  const nonNumericRoundId = await owner.mutation(api.planningPoker.startRound, { roomId });
  await owner.mutation(api.planningPoker.castVote, { roundId: nonNumericRoundId, cardIndex: 0 });
  await moderator.mutation(api.planningPoker.skipVote, { roundId: nonNumericRoundId });
  await participant.mutation(api.planningPoker.castVote, {
    roundId: nonNumericRoundId,
    cardIndex: 5
  });
  await owner.mutation(api.planningPoker.revealRound, { roundId: nonNumericRoundId });

  const nonNumericRound = await participant.query(api.planningPoker.getRound, {
    roundId: nonNumericRoundId
  });
  if (nonNumericRound.phase !== 'revealed') throw new Error('Expected revealed round results.');
  expect(nonNumericRound.results).toMatchObject({
    voterCount: 2,
    skippedCount: 1,
    distribution: [
      { count: 1 },
      { count: 0 },
      { count: 0 },
      { count: 0 },
      { count: 0 },
      { count: 1 }
    ],
    lowest: { label: 'XS' },
    highest: { label: 'XXL' },
    average: null,
    median: null
  });
});

test('non-members cannot configure or start a Planning Poker round', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const outsider = t.withIdentity({ subject: 'outsider' });

  await expect(
    outsider.mutation(api.planningPoker.setVotingScale, {
      roomId,
      votingScale: { type: 'tShirt' }
    })
  ).rejects.toThrow('not a member');
  await expect(outsider.mutation(api.planningPoker.startRound, { roomId })).rejects.toThrow(
    'not a member'
  );
});

test('built-in scales and custom cards retain their configured values and order', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const scales = [
    { type: 'storyPoints' as const, expected: ['1', '2', '3', '5', '8', '13'] },
    {
      type: 'fibonacci' as const,
      expected: ['0', '1', '2', '3', '5', '8', '13', '21', '34', '55']
    },
    { type: 'tShirt' as const, expected: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
    {
      type: 'powersOf2' as const,
      expected: ['1', '2', '4', '8', '16', '32'],
      values: [1, 2, 4, 8, 16, 32]
    },
    {
      type: 'priority' as const,
      expected: ['P0', 'P1', 'P2', 'P3', 'P4'],
      values: [undefined, undefined, undefined, undefined, undefined]
    },
    {
      type: 'effort' as const,
      expected: ['Trivial', 'Easy', 'Moderate', 'Hard', 'Very hard'],
      values: [undefined, undefined, undefined, undefined, undefined]
    },
    {
      type: 'linear' as const,
      expected: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    }
  ];

  for (const { type, expected, values } of scales) {
    await owner.mutation(api.planningPoker.setVotingScale, {
      roomId,
      votingScale: { type }
    });
    const room = await t.run((ctx) => ctx.db.get(roomId));
    expect(room?.votingScale?.cards.map((card) => card.label)).toEqual(expected);
    if (values) {
      expect(room?.votingScale?.cards.map((card) => card.value)).toEqual(values);
    }
  }

  await owner.mutation(api.planningPoker.setVotingScale, {
    roomId,
    votingScale: {
      type: 'custom',
      cards: [
        { label: '  Small  ', value: 1 },
        { label: 'Large', value: 5 }
      ]
    }
  });
  const customRoom = await t.run((ctx) => ctx.db.get(roomId));
  expect(customRoom?.votingScale).toEqual({
    type: 'custom',
    cards: [
      { label: 'Small', value: 1 },
      { label: 'Large', value: 5 }
    ]
  });
});

test('concurrent Planning Poker submissions preserve one vote per participant', async () => {
  const t = convexTest(schema, modules);
  const roomId = await createPlanningPokerRoom(t);
  const owner = t.withIdentity({ subject: 'owner-1' });
  const participant = t.withIdentity({ subject: 'participant-1' });
  const roundId = await owner.mutation(api.planningPoker.startRound, { roomId });

  const outcomes = await Promise.allSettled([
    participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 0 }),
    participant.mutation(api.planningPoker.castVote, { roundId, cardIndex: 4 })
  ]);
  expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(2);

  const votes = await t.run((ctx) =>
    ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', 'participant-1'))
      .collect()
  );
  expect(votes).toHaveLength(1);
});

test('cross-room round IDs reject identities that are not room members', async () => {
  const t = convexTest(schema, modules);
  const roomA = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Room A',
      ownerId: 'owner-a',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'storyPoints',
        cards: [1, 2, 3].map((value) => ({ label: String(value), value }))
      }
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'owner-a',
      displayName: 'Owner A',
      role: 'owner',
      joinedAt: Date.now()
    });
    return roomId;
  });
  const roomB = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Room B',
      ownerId: 'owner-b',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'storyPoints',
        cards: [1, 2, 3].map((value) => ({ label: String(value), value }))
      }
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'owner-b',
      displayName: 'Owner B',
      role: 'owner',
      joinedAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'member-b',
      displayName: 'Member B',
      role: 'participant',
      joinedAt: Date.now()
    });
    return roomId;
  });

  const roundId = await t
    .withIdentity({ subject: 'owner-a' })
    .mutation(api.planningPoker.startRound, { roomId: roomA });
  await expect(
    t
      .withIdentity({ subject: 'member-b' })
      .mutation(api.planningPoker.castVote, { roundId, cardIndex: 1 })
  ).rejects.toThrow('not a member');
  await expect(
    t.withIdentity({ subject: 'member-b' }).query(api.planningPoker.getRound, { roundId })
  ).rejects.toThrow('not a member');
  expect(roomB).toBeDefined();
});
