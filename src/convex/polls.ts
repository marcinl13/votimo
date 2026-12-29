import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { POLL_STATUS } from './constants/pollStatus';
import { requireRoomManager, requireRoomMember } from './lib/authorization';

export const create = mutation({
  args: {
    roomId: v.id('rooms'),
    question: v.string(),
    options: v.array(v.string())
  },
  handler: async (ctx, { roomId, question, options }) => {
    const { identity } = await requireRoomManager(ctx, roomId);
    const normalizedQuestion = question.trim();
    const normalizedOptions = options.map((option) => option.trim());
    if (normalizedQuestion.length < 1 || normalizedQuestion.length > 240) {
      throw new Error('Poll questions must be between 1 and 240 characters.');
    }
    if (
      normalizedOptions.length < 2 ||
      normalizedOptions.length > 10 ||
      normalizedOptions.some((option) => option.length < 1 || option.length > 100)
    ) {
      throw new Error('Polls need 2 to 10 options, each between 1 and 100 characters.');
    }
    if (
      new Set(normalizedOptions.map((option) => option.toLowerCase())).size !==
      normalizedOptions.length
    ) {
      throw new Error('Poll options must be unique.');
    }

    const pollId = await ctx.db.insert('polls', {
      roomId,
      question: normalizedQuestion,
      options: normalizedOptions,
      status: POLL_STATUS.OPEN,
      createdBy: identity.subject,
      createdAt: Date.now()
    });
    await Promise.all(
      normalizedOptions.map((_, optionIndex) =>
        ctx.db.insert('tallies', { pollId, optionIndex, count: 0 })
      )
    );
    return pollId;
  }
});

export const listForRoom = query({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    const { identity } = await requireRoomMember(ctx, roomId);
    const polls = await ctx.db
      .query('polls')
      .withIndex('by_room_created', (q) => q.eq('roomId', roomId))
      .order('desc')
      .take(50);

    return Promise.all(
      polls.map(async (poll) => {
        const [tallies, vote] = await Promise.all([
          Promise.all(
            poll.options.map((_, optionIndex) =>
              ctx.db
                .query('tallies')
                .withIndex('by_poll_option', (q) =>
                  q.eq('pollId', poll._id).eq('optionIndex', optionIndex)
                )
                .unique()
            )
          ),
          ctx.db
            .query('votes')
            .withIndex('by_poll_user', (q) =>
              q.eq('pollId', poll._id).eq('userId', identity.subject)
            )
            .unique()
        ]);
        return {
          id: poll._id,
          question: poll.question,
          options: poll.options,
          status: poll.status,
          createdAt: poll.createdAt,
          hasVoted: vote !== null,
          results: tallies.map((tally) => tally?.count ?? 0)
        };
      })
    );
  }
});

export const vote = mutation({
  args: { pollId: v.id('polls'), optionIndex: v.number() },
  handler: async (ctx, { pollId, optionIndex }) => {
    const poll = await ctx.db.get(pollId);
    if (!poll) {
      throw new Error('Poll not found.');
    }
    const { identity } = await requireRoomMember(ctx, poll.roomId);
    if (poll.status !== POLL_STATUS.OPEN) {
      throw new Error('This poll is closed.');
    }
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) {
      throw new Error('Choose a valid poll option.');
    }

    const existing = await ctx.db
      .query('votes')
      .withIndex('by_poll_user', (q) => q.eq('pollId', pollId).eq('userId', identity.subject))
      .unique();
    if (existing) {
      throw new Error('You have already voted in this poll.');
    }

    await ctx.db.insert('votes', {
      pollId,
      roomId: poll.roomId,
      userId: identity.subject,
      optionIndex,
      createdAt: Date.now()
    });

    const tally = await ctx.db
      .query('tallies')
      .withIndex('by_poll_option', (q) => q.eq('pollId', pollId).eq('optionIndex', optionIndex))
      .unique();
    if (!tally) {
      throw new Error('Poll results are unavailable.');
    }
    await ctx.db.patch(tally._id, { count: tally.count + 1 });
  }
});

export const close = mutation({
  args: { pollId: v.id('polls') },
  handler: async (ctx, { pollId }) => {
    const poll = await ctx.db.get(pollId);
    if (!poll) {
      throw new Error('Poll not found.');
    }
    await requireRoomManager(ctx, poll.roomId);
    if (poll.status === POLL_STATUS.OPEN) {
      await ctx.db.patch(pollId, { status: POLL_STATUS.CLOSED, closedAt: Date.now() });
    }
  }
});
