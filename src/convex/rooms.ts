import { v } from 'convex/values';
import { authComponent } from './auth';
import { mutation, query } from './_generated/server';
import { requireIdentity, requireRoomMember } from './lib/authorization';

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const identity = await requireIdentity(ctx);
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user || user.isAnonymous) {
      throw new Error('Only registered users can create rooms.');
    }

    const normalizedName = name.trim();
    if (normalizedName.length < 1 || normalizedName.length > 80) {
      throw new Error('Room names must be between 1 and 80 characters.');
    }

    const now = Date.now();
    const roomId = await ctx.db.insert('rooms', {
      name: normalizedName,
      ownerId: identity.subject,
      createdAt: now
    });
    await ctx.db.insert('memberships', {
      roomId,
      userId: identity.subject,
      displayName: user.name,
      role: 'owner',
      joinedAt: now
    });
    return roomId;
  }
});

export const join = mutation({
  args: { roomId: v.id('rooms'), displayName: v.string() },
  handler: async (ctx, { roomId, displayName }) => {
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

    if (existing) {
      await ctx.db.patch(existing._id, { displayName: normalizedName });
    } else {
      await ctx.db.insert('memberships', {
        roomId,
        userId: identity.subject,
        displayName: normalizedName,
        role: room.ownerId === identity.subject ? 'owner' : 'participant',
        joinedAt: Date.now()
      });
    }
    return roomId;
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
          role: membership.role,
          joinedAt: membership.joinedAt
        };
      })
    ).then((rooms) => rooms.filter((room) => room !== null));
  }
});
