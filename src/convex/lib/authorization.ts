import type { Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { ROOM_ROLE } from '../constants/roomRoles';

type AuthenticatedCtx = QueryCtx | MutationCtx;

export async function requireIdentity(ctx: AuthenticatedCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('You must be signed in.');
  }
  return identity;
}

export async function requireRoomMember(ctx: AuthenticatedCtx, roomId: Id<'rooms'>) {
  const identity = await requireIdentity(ctx);
  const membership = await ctx.db
    .query('memberships')
    .withIndex('by_room_user', (q) => q.eq('roomId', roomId).eq('userId', identity.subject))
    .unique();

  if (!membership) {
    throw new Error('You are not a member of this room.');
  }

  return { identity, membership };
}

export async function requireRoomManager(ctx: AuthenticatedCtx, roomId: Id<'rooms'>) {
  const result = await requireRoomMember(ctx, roomId);
  if (result.membership.role === ROOM_ROLE.PARTICIPANT) {
    throw new Error('Only room owners and moderators can manage polls.');
  }
  return result;
}

export async function requireRoomOwner(ctx: AuthenticatedCtx, roomId: Id<'rooms'>) {
  const result = await requireRoomMember(ctx, roomId);
  if (result.membership.role !== ROOM_ROLE.OWNER) {
    throw new Error('Only the room owner can perform this operation.');
  }
  return result;
}
