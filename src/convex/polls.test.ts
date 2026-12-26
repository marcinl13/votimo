import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { modules } from '../tests/convex.setup';

test('a participant can vote once and only aggregate results are exposed', async () => {
  const t = convexTest(schema, modules);
  const { roomId, pollId } = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Lunch',
      ownerId: 'owner-1',
      createdAt: Date.now()
    });
    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: 'Where should we eat?',
      options: ['Pasta', 'Tacos'],
      status: 'open',
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'guest-1',
      displayName: 'Guest',
      role: 'participant',
      joinedAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId, optionIndex: 0, count: 0 });
    await ctx.db.insert('tallies', { pollId, optionIndex: 1, count: 0 });
    return { roomId, pollId };
  });

  const guest = t.withIdentity({ subject: 'guest-1' });
  await guest.mutation(api.polls.vote, { pollId, optionIndex: 1 });
  await expect(guest.mutation(api.polls.vote, { pollId, optionIndex: 0 })).rejects.toThrow(
    'already voted'
  );

  const [poll] = await guest.query(api.polls.listForRoom, { roomId });
  expect(poll).toMatchObject({ hasVoted: true, results: [0, 1] });
  expect(poll).not.toHaveProperty('votes');
  expect(poll).not.toHaveProperty('createdBy');
});

test('non-members cannot read room data or vote', async () => {
  const t = convexTest(schema, modules);
  const { roomId, pollId } = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Planning',
      ownerId: 'owner-1',
      createdAt: Date.now()
    });
    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: 'Choose a date',
      options: ['Monday', 'Tuesday'],
      status: 'open',
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId, optionIndex: 0, count: 0 });
    await ctx.db.insert('tallies', { pollId, optionIndex: 1, count: 0 });
    return { roomId, pollId };
  });

  const outsider = t.withIdentity({ subject: 'outsider' });
  await expect(outsider.query(api.rooms.get, { roomId })).rejects.toThrow('not a member');
  await expect(outsider.query(api.polls.listForRoom, { roomId })).rejects.toThrow('not a member');
  await expect(outsider.mutation(api.polls.vote, { pollId, optionIndex: 0 })).rejects.toThrow(
    'not a member'
  );
});

test('participants cannot create polls and invalid poll options are rejected', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Retrospective',
      ownerId: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'participant-1',
      displayName: 'Participant',
      role: 'participant',
      joinedAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'owner-1',
      displayName: 'Owner',
      role: 'owner',
      joinedAt: Date.now()
    });
    return roomId;
  });

  await expect(
    t.withIdentity({ subject: 'participant-1' }).mutation(api.polls.create, {
      roomId,
      question: 'Can I manage this?',
      options: ['Yes', 'No']
    })
  ).rejects.toThrow('Only room owners and moderators');

  await expect(
    t.withIdentity({ subject: 'owner-1' }).mutation(api.polls.create, {
      roomId,
      question: 'Duplicate options',
      options: ['Yes', ' yes ']
    })
  ).rejects.toThrow('options must be unique');
});

test('removed participants cannot read or vote in a poll room', async () => {
  const t = convexTest(schema, modules);
  const { roomId, pollId } = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Removal test',
      ownerId: 'owner-1',
      createdAt: Date.now()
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
      userId: 'participant-1',
      displayName: 'Participant',
      role: 'participant',
      joinedAt: Date.now()
    });
    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: 'Removed member?',
      options: ['Yes', 'No'],
      status: 'open',
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId, optionIndex: 0, count: 0 });
    await ctx.db.insert('tallies', { pollId, optionIndex: 1, count: 0 });
    return { roomId, pollId };
  });

  await t
    .withIdentity({ subject: 'owner-1' })
    .mutation(api.rooms.removeParticipant, { roomId, userId: 'participant-1' });

  const participant = t.withIdentity({ subject: 'participant-1' });
  await expect(participant.query(api.rooms.get, { roomId })).rejects.toThrow('not a member');
  await expect(participant.query(api.polls.listForRoom, { roomId })).rejects.toThrow(
    'not a member'
  );
  await expect(participant.mutation(api.polls.vote, { pollId, optionIndex: 0 })).rejects.toThrow(
    'not a member'
  );
});

test('closed polls reject votes and cross-room poll IDs reject non-members', async () => {
  const t = convexTest(schema, modules);
  const { pollA } = await t.run(async (ctx) => {
    const roomA = await ctx.db.insert('rooms', {
      name: 'Room A',
      ownerId: 'owner-a',
      createdAt: Date.now()
    });
    const roomB = await ctx.db.insert('rooms', {
      name: 'Room B',
      ownerId: 'owner-b',
      createdAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId: roomA,
      userId: 'owner-a',
      displayName: 'Owner A',
      role: 'owner',
      joinedAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId: roomB,
      userId: 'member-b',
      displayName: 'Member B',
      role: 'participant',
      joinedAt: Date.now()
    });
    const pollA = await ctx.db.insert('polls', {
      roomId: roomA,
      question: 'Cross-room test',
      options: ['A', 'B'],
      status: 'open',
      createdBy: 'owner-a',
      createdAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId: pollA, optionIndex: 0, count: 0 });
    await ctx.db.insert('tallies', { pollId: pollA, optionIndex: 1, count: 0 });
    return { pollA };
  });

  await expect(
    t
      .withIdentity({ subject: 'member-b' })
      .mutation(api.polls.vote, { pollId: pollA, optionIndex: 0 })
  ).rejects.toThrow('not a member');

  await t.withIdentity({ subject: 'owner-a' }).mutation(api.polls.close, { pollId: pollA });
  await expect(
    t
      .withIdentity({ subject: 'owner-a' })
      .mutation(api.polls.vote, { pollId: pollA, optionIndex: 0 })
  ).rejects.toThrow('closed');
});

test('concurrent duplicate poll votes produce one vote and one tally increment', async () => {
  const t = convexTest(schema, modules);
  const { pollId } = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Concurrency',
      ownerId: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'participant-1',
      displayName: 'Participant',
      role: 'participant',
      joinedAt: Date.now()
    });
    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: 'Concurrent choice',
      options: ['A', 'B'],
      status: 'open',
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId, optionIndex: 0, count: 0 });
    await ctx.db.insert('tallies', { pollId, optionIndex: 1, count: 0 });
    return { roomId, pollId };
  });

  const participant = t.withIdentity({ subject: 'participant-1' });
  const outcomes = await Promise.allSettled([
    participant.mutation(api.polls.vote, { pollId, optionIndex: 0 }),
    participant.mutation(api.polls.vote, { pollId, optionIndex: 1 })
  ]);
  expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.filter((outcome) => outcome.status === 'rejected')).toHaveLength(1);

  const votes = await t.run((ctx) =>
    ctx.db
      .query('votes')
      .withIndex('by_poll_user', (q) => q.eq('pollId', pollId).eq('userId', 'participant-1'))
      .collect()
  );
  expect(votes).toHaveLength(1);

  const tally = await t.run((ctx) =>
    ctx.db
      .query('tallies')
      .withIndex('by_poll_option', (q) =>
        q.eq('pollId', pollId).eq('optionIndex', votes[0].optionIndex)
      )
      .unique()
  );
  expect(tally?.count).toBe(1);
});
