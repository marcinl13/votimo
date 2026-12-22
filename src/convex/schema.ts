import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  rooms: defineTable({
    name: v.string(),
    ownerId: v.string(),
    createdAt: v.number()
  }).index('by_owner', ['ownerId']),
  memberships: defineTable({
    roomId: v.id('rooms'),
    userId: v.string(),
    displayName: v.string(),
    role: v.union(v.literal('owner'), v.literal('moderator'), v.literal('participant')),
    joinedAt: v.number()
  })
    .index('by_room_user', ['roomId', 'userId'])
    .index('by_user', ['userId']),
  polls: defineTable({
    roomId: v.id('rooms'),
    question: v.string(),
    options: v.array(v.string()),
    status: v.union(v.literal('open'), v.literal('closed')),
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
