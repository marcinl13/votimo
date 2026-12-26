import { convexTest } from 'convex-test';
import { expect, test, vi } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { modules } from '../tests/convex.setup';

const mockSafeGetAuthUser = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ name: 'Owner', isAnonymous: false }))
);

vi.mock('./auth', () => ({
  authComponent: {
    safeGetAuthUser: mockSafeGetAuthUser
  }
}));

test('legacy room creation remains a poll room', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.withIdentity({ subject: 'owner-1' }).mutation(api.rooms.create, {
    name: 'Team room'
  });
  const room = await t.run((ctx) => ctx.db.get(roomId));

  expect(room).toMatchObject({ name: 'Team room', ownerId: 'owner-1' });
  expect(room).not.toHaveProperty('kind');
  expect(room).not.toHaveProperty('votingScale');
});

test('Planning Poker room creation stores the selected built-in scale', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.withIdentity({ subject: 'owner-1' }).mutation(api.rooms.create, {
    name: 'Sprint planning',
    kind: 'planningPoker',
    votingScale: { type: 'fibonacci' }
  });
  const room = await t.run((ctx) => ctx.db.get(roomId));

  expect(room?.kind).toBe('planningPoker');
  expect(room?.votingScale?.cards.map((card) => card.value)).toEqual([
    0, 1, 2, 3, 5, 8, 13, 21, 34, 55
  ]);
});

test('Planning Poker creation rejects invalid custom scales', async () => {
  const t = convexTest(schema, modules);
  await expect(
    t.withIdentity({ subject: 'owner-1' }).mutation(api.rooms.create, {
      name: 'Sprint planning',
      kind: 'planningPoker',
      votingScale: { type: 'custom', cards: [{ label: 'S' }, { label: ' s ' }] }
    })
  ).rejects.toThrow('Custom card labels must be unique.');
});

test('room invitations establish membership and removal revokes prior links', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.run(async (ctx) => {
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
    return roomId;
  });
  const owner = t.withIdentity({ subject: 'owner-1' });
  const oldInvitationId = await owner.mutation(api.rooms.createInvitation, { roomId });
  const outsider = t.withIdentity({ subject: 'outsider' });

  await expect(outsider.query(api.rooms.listParticipants, { roomId })).rejects.toThrow(
    'not a member'
  );
  await expect(
    outsider.mutation(api.rooms.removeParticipant, { roomId, userId: 'owner-1' })
  ).rejects.toThrow('not a member');
  await expect(outsider.mutation(api.rooms.createInvitation, { roomId })).rejects.toThrow(
    'not a member'
  );
  await expect(
    outsider.mutation(api.rooms.join, {
      roomId,
      displayName: 'Guest'
    })
  ).rejects.toThrow('invitation is required');

  await t.withIdentity({ subject: 'guest-1' }).mutation(api.rooms.join, {
    roomId,
    displayName: 'Guest',
    invitationId: oldInvitationId
  });
  await owner.mutation(api.rooms.removeParticipant, { roomId, userId: 'guest-1' });
  await expect(
    t.withIdentity({ subject: 'guest-1' }).query(api.rooms.get, { roomId })
  ).rejects.toThrow('not a member');

  await expect(
    t.withIdentity({ subject: 'guest-1' }).mutation(api.rooms.join, {
      roomId,
      displayName: 'Guest',
      invitationId: oldInvitationId
    })
  ).rejects.toThrow('invalid or has been revoked');

  const newInvitationId = await owner.mutation(api.rooms.createInvitation, { roomId });
  await t.withIdentity({ subject: 'guest-1' }).mutation(api.rooms.join, {
    roomId,
    displayName: 'Guest',
    invitationId: newInvitationId
  });
  expect(
    await t.withIdentity({ subject: 'owner-1' }).query(api.rooms.listParticipants, { roomId })
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ userId: 'owner-1', role: 'owner' }),
      expect.objectContaining({ userId: 'guest-1', role: 'participant' })
    ])
  );
});

test('only the owner can close or delete a Planning Poker room', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Sprint planning',
      ownerId: 'owner-1',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'fibonacci',
        cards: [
          { label: '0', value: 0 },
          { label: '1', value: 1 }
        ]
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
    return roomId;
  });
  const moderator = t.withIdentity({ subject: 'moderator-1' });
  await expect(moderator.mutation(api.rooms.close, { roomId })).rejects.toThrow(
    'Only the room owner'
  );
  await expect(moderator.mutation(api.rooms.deleteRoom, { roomId })).rejects.toThrow(
    'Only the room owner'
  );

  const owner = t.withIdentity({ subject: 'owner-1' });
  const invitationId = await owner.mutation(api.rooms.createInvitation, { roomId });
  await owner.mutation(api.rooms.close, { roomId });
  await expect(moderator.mutation(api.rooms.createInvitation, { roomId })).rejects.toThrow(
    'Only the room owner'
  );
  expect(await moderator.query(api.rooms.get, { roomId })).toMatchObject({ closed: true });
  await expect(
    t.withIdentity({ subject: 'guest-1' }).mutation(api.rooms.join, {
      roomId,
      displayName: 'Guest',
      invitationId
    })
  ).rejects.toThrow('closed');

  await owner.mutation(api.rooms.deleteRoom, { roomId });
  expect(await t.run((ctx) => ctx.db.get(roomId))).toBeNull();
});

test('room members can leave, while owners cannot leave their room', async () => {
  const t = convexTest(schema, modules);
  const roomId = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Sprint planning',
      ownerId: 'owner-1',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'fibonacci',
        cards: [
          { label: '0', value: 0 },
          { label: '1', value: 1 }
        ]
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
      userId: 'guest-1',
      displayName: 'Guest',
      role: 'participant',
      joinedAt: Date.now()
    });
    return roomId;
  });

  await expect(
    t.withIdentity({ subject: 'owner-1' }).mutation(api.rooms.leave, { roomId })
  ).rejects.toThrow('owner cannot leave');
  await t.withIdentity({ subject: 'guest-1' }).mutation(api.rooms.leave, { roomId });
  await expect(
    t.withIdentity({ subject: 'guest-1' }).query(api.rooms.get, { roomId })
  ).rejects.toThrow('not a member');
});

test('deleting a Planning Poker room removes its memberships, invitations, and child data', async () => {
  const t = convexTest(schema, modules);
  const { roomId, invitationId, pollId, roundId } = await t.run(async (ctx) => {
    const roomId = await ctx.db.insert('rooms', {
      name: 'Sprint planning',
      ownerId: 'owner-1',
      createdAt: Date.now(),
      kind: 'planningPoker',
      votingScale: {
        type: 'fibonacci',
        cards: [
          { label: '0', value: 0 },
          { label: '1', value: 1 }
        ]
      }
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: 'owner-1',
      displayName: 'Owner',
      role: 'owner',
      joinedAt: Date.now()
    });
    const invitationId = await ctx.db.insert('roomInvitations', {
      roomId,
      createdBy: 'owner-1',
      createdAt: Date.now(),
      active: true
    });
    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: 'Legacy data',
      options: ['A', 'B'],
      status: 'closed',
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('votes', {
      pollId,
      roomId,
      userId: 'guest-1',
      optionIndex: 0,
      createdAt: Date.now()
    });
    await ctx.db.insert('tallies', { pollId, optionIndex: 0, count: 1 });
    const roundId = await ctx.db.insert('planningPokerRounds', {
      roomId,
      phase: 'active',
      votingScale: {
        type: 'fibonacci',
        cards: [
          { label: '0', value: 0 },
          { label: '1', value: 1 }
        ]
      },
      createdBy: 'owner-1',
      createdAt: Date.now()
    });
    await ctx.db.insert('planningPokerVotes', {
      roomId,
      roundId,
      userId: 'guest-1',
      displayName: 'Guest',
      cardIndex: 0,
      createdAt: Date.now()
    });
    return { roomId, invitationId, pollId, roundId };
  });

  await t.withIdentity({ subject: 'owner-1' }).mutation(api.rooms.deleteRoom, { roomId });
  expect(await t.run((ctx) => ctx.db.get(roomId))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(invitationId))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(pollId))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(roundId))).toBeNull();
});

test('Anonymous users cannot create rooms', async () => {
  const t = convexTest(schema, modules);

  mockSafeGetAuthUser.mockImplementationOnce(() =>
    Promise.resolve({ name: 'Anonymous', isAnonymous: true })
  );

  await expect(
    t.withIdentity({ subject: 'anonymous-1' }).mutation(api.rooms.create, {
      name: 'Unauthorized room'
    })
  ).rejects.toThrow('Only registered users can create rooms.');

  expect(await t.run((ctx) => ctx.db.query('rooms').collect())).toHaveLength(0);
});
