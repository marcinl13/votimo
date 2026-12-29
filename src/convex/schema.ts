import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { PLANNING_POKER_PHASE } from './constants/planningPokerPhase';
import { POLL_STATUS } from './constants/pollStatus';
import { ROOM_KIND } from './constants/roomKind';
import { ROOM_ROLE } from './constants/roomRoles';
import { votingScaleValidator } from './lib/planningPoker';

export default defineSchema({
  rooms: defineTable({
    name: v.string(),
    ownerId: v.string(),
    createdAt: v.number(),
    kind: v.optional(v.literal(ROOM_KIND.PLANNING_POKER)),
    votingScale: v.optional(votingScaleValidator),
    closedAt: v.optional(v.number())
  }).index('by_owner', ['ownerId']),
  memberships: defineTable({
    roomId: v.id('rooms'),
    userId: v.string(),
    displayName: v.string(),
    role: v.union(
      v.literal(ROOM_ROLE.OWNER),
      v.literal(ROOM_ROLE.MODERATOR),
      v.literal(ROOM_ROLE.PARTICIPANT)
    ),
    joinedAt: v.number()
  })
    .index('by_room_user', ['roomId', 'userId'])
    .index('by_user', ['userId']),
  roomInvitations: defineTable({
    roomId: v.id('rooms'),
    createdBy: v.string(),
    createdAt: v.number(),
    active: v.boolean()
  }).index('by_room_active', ['roomId', 'active']),
  planningPokerRounds: defineTable({
    roomId: v.id('rooms'),
    phase: v.union(
      v.literal(PLANNING_POKER_PHASE.ACTIVE),
      v.literal(PLANNING_POKER_PHASE.REVEALED)
    ),
    votingScale: votingScaleValidator,
    createdBy: v.string(),
    createdAt: v.number(),
    revealedAt: v.optional(v.number()),
    finalEstimateIndex: v.optional(v.number())
  })
    .index('by_room_phase', ['roomId', 'phase'])
    .index('by_room_created', ['roomId', 'createdAt']),
  planningPokerVotes: defineTable({
    roomId: v.id('rooms'),
    roundId: v.id('planningPokerRounds'),
    userId: v.string(),
    displayName: v.string(),
    cardIndex: v.optional(v.number()),
    skipped: v.optional(v.boolean()),
    createdAt: v.number()
  })
    .index('by_round_user', ['roundId', 'userId'])
    .index('by_round', ['roundId']),
  polls: defineTable({
    roomId: v.id('rooms'),
    question: v.string(),
    options: v.array(v.string()),
    status: v.union(v.literal(POLL_STATUS.OPEN), v.literal(POLL_STATUS.CLOSED)),
    createdBy: v.string(),
    createdAt: v.number(),
    closedAt: v.optional(v.number())
  }).index('by_room_created', ['roomId', 'createdAt']),
  votes: defineTable({
    pollId: v.id('polls'),
    roomId: v.id('rooms'),
    userId: v.string(),
    optionIndex: v.number(),
    createdAt: v.number()
  })
    .index('by_poll_user', ['pollId', 'userId'])
    .index('by_poll_option', ['pollId', 'optionIndex']),
  tallies: defineTable({
    pollId: v.id('polls'),
    optionIndex: v.number(),
    count: v.number()
  }).index('by_poll_option', ['pollId', 'optionIndex'])
});
