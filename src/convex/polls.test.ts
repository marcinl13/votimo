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
