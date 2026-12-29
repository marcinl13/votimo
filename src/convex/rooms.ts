import { v } from 'convex/values';
import { authComponent } from './auth';
import { mutation, query } from './_generated/server';
import type { MutationCtx } from './_generated/server';
import type { Id } from './_generated/dataModel';
import { PLANNING_POKER_PHASE } from './constants/planningPokerPhase';
import { ROOM_KIND } from './constants/roomKind';
import { ROOM_ROLE } from './constants/roomRoles';
import {
  requireIdentity,
  requireRoomManager,
  requireRoomMember,
  requireRoomOwner
} from './lib/authorization';
import { resolveVotingScale, votingScaleInputValidator } from './lib/planningPoker';

async function removeActiveVotesForMember(ctx: MutationCtx, roomId: Id<'rooms'>, userId: string) {
  const activeRounds = await ctx.db
    .query('planningPokerRounds')
    .withIndex('by_room_phase', (q) =>
      q.eq('roomId', roomId).eq('phase', PLANNING_POKER_PHASE.ACTIVE)
    )
    .collect();
  for (const round of activeRounds) {
    const vote = await ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', round._id).eq('userId', userId))
      .unique();
    if (vote) await ctx.db.delete(vote._id);
  }
}

export const create = mutation({
  args: {
    name: v.string(),
    kind: v.optional(v.literal(ROOM_KIND.PLANNING_POKER)),
    votingScale: v.optional(votingScaleInputValidator)
  },
  handler: async (ctx, { name, kind, votingScale }) => {
    const identity = await requireIdentity(ctx);
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user || user.isAnonymous) {
      throw new Error('Only registered users can create rooms.');
    }

    if (kind === ROOM_KIND.PLANNING_POKER && !votingScale) {
      throw new Error('Choose a voting scale for a Planning Poker room.');
    }
    if (kind !== ROOM_KIND.PLANNING_POKER && votingScale) {
      throw new Error('A voting scale can only be set for a Planning Poker room.');
    }
    const resolvedVotingScale = votingScale ? resolveVotingScale(votingScale) : undefined;

    const normalizedName = name.trim();
    if (normalizedName.length < 1 || normalizedName.length > 80) {
      throw new Error('Room names must be between 1 and 80 characters.');
    }

    const now = Date.now();
    const roomId = await ctx.db.insert('rooms', {
      name: normalizedName,
      ownerId: identity.subject,
      createdAt: now,
      ...(kind === ROOM_KIND.PLANNING_POKER && resolvedVotingScale
        ? { kind, votingScale: resolvedVotingScale }
        : {})
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: identity.subject,
      displayName: user.name,
      role: ROOM_ROLE.OWNER,
      joinedAt: now
    });
    return roomId;
  }
});

export const join = mutation({
  args: {
    roomId: v.id('rooms'),
    displayName: v.string(),
    invitationId: v.optional(v.id('roomInvitations'))
  },
  handler: async (ctx, { roomId, displayName, invitationId }) => {
    const identity = await requireIdentity(ctx);
    const room = await ctx.db.get(roomId);
    if (!room) {
      throw new Error('Room not found.');
    }

    const normalizedName = displayName.trim();
    if (normalizedName.length < 1 || normalizedName.length > 32) {
      throw new Error('Display names must be between 1 and 32 characters.');
    }

    const existing = await ctx.db
      .query('memberships')
      .withIndex('by_room_user', (q) => q.eq('roomId', roomId).eq('userId', identity.subject))
      .unique();

    if (!existing && room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }

    if (!existing && room.kind === ROOM_KIND.PLANNING_POKER) {
      if (!invitationId) {
        throw new Error('A valid room invitation is required to join.');
      }
      const invitation = await ctx.db.get(invitationId);
      if (!invitation || invitation.roomId !== roomId || !invitation.active) {
        throw new Error('This room invitation is invalid or has been revoked.');
      }
    } else if (invitationId && room.kind !== ROOM_KIND.PLANNING_POKER) {
      throw new Error('This invitation is not valid for this room.');
    }

    if (existing) {
      await ctx.db.patch(existing._id, { displayName: normalizedName });
    } else {
      await ctx.db.insert('memberships', {
        roomId,
        userId: identity.subject,
        displayName: normalizedName,
        role: room.ownerId === identity.subject ? ROOM_ROLE.OWNER : ROOM_ROLE.PARTICIPANT,
        joinedAt: Date.now()
      });
    }
    return roomId;
  }
});

export const listParticipants = query({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    await requireRoomMember(ctx, roomId);
    const participants = await ctx.db
      .query('memberships')
      .withIndex('by_room_user', (q) => q.eq('roomId', roomId))
      .collect();
    return participants.map(({ userId, displayName, role, joinedAt }) => ({
      userId,
      displayName,
      role,
      joinedAt
    }));
  }
});

export const createInvitation = mutation({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    const { identity } = await requireRoomOwner(ctx, roomId);
    const room = await ctx.db.get(roomId);
    if (!room || room.kind !== ROOM_KIND.PLANNING_POKER) {
      throw new Error('Invitations are only available for Planning Poker rooms.');
    }
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }

    const currentInvitation = await ctx.db
      .query('roomInvitations')
      .withIndex('by_room_active', (q) => q.eq('roomId', roomId).eq('active', true))
      .unique();
    if (currentInvitation) {
      await ctx.db.patch(currentInvitation._id, { active: false });
    }
    return ctx.db.insert('roomInvitations', {
      roomId,
      createdBy: identity.subject,
      createdAt: Date.now(),
      active: true
    });
  }
});

export const leave = mutation({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    const { membership } = await requireRoomMember(ctx, roomId);
    if (membership.role === ROOM_ROLE.OWNER) {
      throw new Error('The room owner cannot leave the room.');
    }
    await removeActiveVotesForMember(ctx, roomId, membership.userId);
    await ctx.db.delete(membership._id);
  }
});

export const removeParticipant = mutation({
  args: { roomId: v.id('rooms'), userId: v.string() },
  handler: async (ctx, { roomId, userId }) => {
    await requireRoomManager(ctx, roomId);
    const membership = await ctx.db
      .query('memberships')
      .withIndex('by_room_user', (q) => q.eq('roomId', roomId).eq('userId', userId))
      .unique();
    if (!membership || membership.role === ROOM_ROLE.OWNER) {
      throw new Error('That participant cannot be removed.');
    }
    await removeActiveVotesForMember(ctx, roomId, userId);
    await ctx.db.delete(membership._id);

    const activeInvitation = await ctx.db
      .query('roomInvitations')
      .withIndex('by_room_active', (q) => q.eq('roomId', roomId).eq('active', true))
      .unique();
    if (activeInvitation) {
      await ctx.db.patch(activeInvitation._id, { active: false });
    }
  }
});

export const close = mutation({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    await requireRoomOwner(ctx, roomId);
    const room = await ctx.db.get(roomId);
    if (!room || room.kind !== ROOM_KIND.PLANNING_POKER) {
      throw new Error('Only Planning Poker rooms can be closed here.');
    }
    if (room.closedAt !== undefined) return;

    await ctx.db.patch(roomId, { closedAt: Date.now() });
    const activeInvitation = await ctx.db
      .query('roomInvitations')
      .withIndex('by_room_active', (q) => q.eq('roomId', roomId).eq('active', true))
      .unique();
    if (activeInvitation) {
      await ctx.db.patch(activeInvitation._id, { active: false });
    }
  }
});

export const deleteRoom = mutation({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    await requireRoomOwner(ctx, roomId);
    const room = await ctx.db.get(roomId);
    if (!room || room.kind !== ROOM_KIND.PLANNING_POKER) {
      throw new Error('Only Planning Poker rooms can be deleted here.');
    }

    const memberships = await ctx.db
      .query('memberships')
      .withIndex('by_room_user', (q) => q.eq('roomId', roomId))
      .collect();
    const invitations = await ctx.db
      .query('roomInvitations')
      .withIndex('by_room_active', (q) => q.eq('roomId', roomId))
      .collect();
    const polls = await ctx.db
      .query('polls')
      .withIndex('by_room_created', (q) => q.eq('roomId', roomId))
      .collect();
    const rounds = await ctx.db
      .query('planningPokerRounds')
      .withIndex('by_room_created', (q) => q.eq('roomId', roomId))
      .collect();

    for (const poll of polls) {
      const [votes, tallies] = await Promise.all([
        ctx.db
          .query('votes')
          .withIndex('by_poll_user', (q) => q.eq('pollId', poll._id))
          .collect(),
        ctx.db
          .query('tallies')
          .withIndex('by_poll_option', (q) => q.eq('pollId', poll._id))
          .collect()
      ]);
      for (const vote of votes) await ctx.db.delete(vote._id);
      for (const tally of tallies) await ctx.db.delete(tally._id);
      await ctx.db.delete(poll._id);
    }
    for (const round of rounds) {
      const votes = await ctx.db
        .query('planningPokerVotes')
        .withIndex('by_round', (q) => q.eq('roundId', round._id))
        .collect();
      for (const vote of votes) await ctx.db.delete(vote._id);
      await ctx.db.delete(round._id);
    }
    for (const membership of memberships) await ctx.db.delete(membership._id);
    for (const invitation of invitations) await ctx.db.delete(invitation._id);
    await ctx.db.delete(roomId);
  }
});

export const get = query({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    const { membership } = await requireRoomMember(ctx, roomId);
    const room = await ctx.db.get(roomId);
    if (!room) {
      throw new Error('Room not found.');
    }
    return {
      id: room._id,
      name: room.name,
      kind: room.kind ?? ROOM_KIND.POLL,
      votingScale: room.votingScale,
      closed: room.closedAt !== undefined,
      role: membership.role,
      displayName: membership.displayName
    };
  }
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const memberships = await ctx.db
      .query('memberships')
      .withIndex('by_user', (q) => q.eq('userId', identity.subject))
      .order('desc')
      .take(50);

    return Promise.all(
      memberships.map(async (membership) => {
        const room = await ctx.db.get(membership.roomId);
        if (!room) return null;
        return {
          id: room._id,
          name: room.name,
          kind: room.kind ?? ROOM_KIND.POLL,
          closed: room.closedAt !== undefined,
          role: membership.role,
          joinedAt: membership.joinedAt
        };
      })
    ).then((rooms) => rooms.filter((room) => room !== null));
  }
});
