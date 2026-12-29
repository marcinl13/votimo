import { v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { mutation, query } from './_generated/server';
import type { MutationCtx, QueryCtx } from './_generated/server';
import { PLANNING_POKER_PHASE } from './constants/planningPokerPhase';
import { ROOM_KIND } from './constants/roomKind';
import { requireRoomManager, requireRoomMember, requireRoomOwner } from './lib/authorization';
import {
  resolveVotingScale,
  votingScaleInputValidator,
  type VotingScale
} from './lib/planningPoker';

type AuthenticatedCtx = MutationCtx | QueryCtx;

async function getPlanningPokerRoom(ctx: AuthenticatedCtx, roomId: Id<'rooms'>) {
  const room = await ctx.db.get(roomId);
  if (!room || room.kind !== ROOM_KIND.PLANNING_POKER) {
    throw new Error('Planning Poker room not found.');
  }
  return room;
}

function summarizeVotes(
  votingScale: VotingScale,
  votes: { cardIndex?: number; skipped?: boolean }[]
) {
  const cardVotes = votes.filter(
    (vote): vote is { cardIndex: number } => !vote.skipped && vote.cardIndex !== undefined
  );
  const skippedCount = votes.filter((vote) => vote.skipped).length;
  const hasNumericValues = votingScale.cards.every((card) => card.value !== undefined);
  const distribution = votingScale.cards.map((card, cardIndex) => ({
    card,
    count: cardVotes.filter((vote) => vote.cardIndex === cardIndex).length
  }));
  const orderedVotes = [...cardVotes].sort((left, right) => {
    if (hasNumericValues) {
      return (
        (votingScale.cards[left.cardIndex].value ?? 0) -
        (votingScale.cards[right.cardIndex].value ?? 0)
      );
    }
    return left.cardIndex - right.cardIndex;
  });
  const numericValues = cardVotes
    .map((vote) => votingScale.cards[vote.cardIndex].value)
    .filter((value): value is number => value !== undefined);
  const sortedNumericValues = [...numericValues].sort((left, right) => left - right);
  const midpoint = Math.floor(sortedNumericValues.length / 2);
  const lowestVote = orderedVotes[0];
  const highestVote = orderedVotes[orderedVotes.length - 1];
  const median =
    sortedNumericValues.length === 0
      ? null
      : sortedNumericValues.length % 2 === 1
        ? sortedNumericValues[midpoint]
        : sortedNumericValues[midpoint - 1] / 2 + sortedNumericValues[midpoint] / 2;

  return {
    distribution,
    voterCount: cardVotes.length,
    skippedCount,
    lowest: lowestVote ? votingScale.cards[lowestVote.cardIndex] : null,
    highest: highestVote ? votingScale.cards[highestVote.cardIndex] : null,
    average:
      hasNumericValues && numericValues.length > 0
        ? numericValues.reduce((total, value) => total + value / numericValues.length, 0)
        : null,
    median: hasNumericValues ? median : null
  };
}

export const setVotingScale = mutation({
  args: {
    roomId: v.id('rooms'),
    votingScale: votingScaleInputValidator
  },
  handler: async (ctx, { roomId, votingScale }) => {
    await requireRoomOwner(ctx, roomId);
    const room = await getPlanningPokerRoom(ctx, roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }

    const activeRound = await ctx.db
      .query('planningPokerRounds')
      .withIndex('by_room_phase', (q) =>
        q.eq('roomId', roomId).eq('phase', PLANNING_POKER_PHASE.ACTIVE)
      )
      .unique();
    if (activeRound) {
      throw new Error('The voting scale cannot change during an active round.');
    }

    await ctx.db.patch(roomId, { votingScale: resolveVotingScale(votingScale) });
  }
});

export const startRound = mutation({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    const { identity } = await requireRoomManager(ctx, roomId);
    const room = await getPlanningPokerRoom(ctx, roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (!room.votingScale) {
      throw new Error('Configure a voting scale before starting a round.');
    }

    const activeRound = await ctx.db
      .query('planningPokerRounds')
      .withIndex('by_room_phase', (q) =>
        q.eq('roomId', roomId).eq('phase', PLANNING_POKER_PHASE.ACTIVE)
      )
      .unique();
    if (activeRound) {
      throw new Error('A voting round is already active.');
    }

    return ctx.db.insert('planningPokerRounds', {
      roomId,
      phase: PLANNING_POKER_PHASE.ACTIVE,
      votingScale: room.votingScale,
      createdBy: identity.subject,
      createdAt: Date.now()
    });
  }
});

export const resetRound = mutation({
  args: { roundId: v.id('planningPokerRounds') },
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    await requireRoomManager(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.ACTIVE) {
      throw new Error('Only an active round can be reset.');
    }

    const votes = await ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round', (q) => q.eq('roundId', roundId))
      .collect();
    for (const vote of votes) await ctx.db.delete(vote._id);
    await ctx.db.delete(roundId);
  }
});

export const castVote = mutation({
  args: {
    roundId: v.id('planningPokerRounds'),
    cardIndex: v.number()
  },
  handler: async (ctx, { roundId, cardIndex }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    const { identity, membership } = await requireRoomMember(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.ACTIVE) {
      throw new Error('Voting is no longer open.');
    }
    if (
      !Number.isInteger(cardIndex) ||
      cardIndex < 0 ||
      cardIndex >= round.votingScale.cards.length
    ) {
      throw new Error('Choose a valid voting card.');
    }

    const existing = await ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', identity.subject))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        cardIndex,
        skipped: false,
        displayName: membership.displayName,
        createdAt: Date.now()
      });
    } else {
      await ctx.db.insert('planningPokerVotes', {
        roomId: round.roomId,
        roundId,
        userId: identity.subject,
        displayName: membership.displayName,
        cardIndex,
        skipped: false,
        createdAt: Date.now()
      });
    }
  }
});

export const skipVote = mutation({
  args: { roundId: v.id('planningPokerRounds') },
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    const { identity, membership } = await requireRoomMember(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.ACTIVE) {
      throw new Error('Voting is no longer open.');
    }

    const existing = await ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', identity.subject))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        cardIndex: undefined,
        skipped: true,
        displayName: membership.displayName,
        createdAt: Date.now()
      });
    } else {
      await ctx.db.insert('planningPokerVotes', {
        roomId: round.roomId,
        roundId,
        userId: identity.subject,
        displayName: membership.displayName,
        skipped: true,
        createdAt: Date.now()
      });
    }
  }
});

export const withdrawVote = mutation({
  args: { roundId: v.id('planningPokerRounds') },
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    const { identity } = await requireRoomMember(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.ACTIVE) {
      throw new Error('Voting is no longer open.');
    }

    const vote = await ctx.db
      .query('planningPokerVotes')
      .withIndex('by_round_user', (q) => q.eq('roundId', roundId).eq('userId', identity.subject))
      .unique();
    if (vote) await ctx.db.delete(vote._id);
  }
});

export const revealRound = mutation({
  args: { roundId: v.id('planningPokerRounds') },
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    await requireRoomManager(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.ACTIVE) {
      throw new Error('This round has already been revealed.');
    }

    await ctx.db.patch(roundId, {
      phase: PLANNING_POKER_PHASE.REVEALED,
      revealedAt: Date.now()
    });
  }
});

export const setFinalEstimate = mutation({
  args: {
    roundId: v.id('planningPokerRounds'),
    cardIndex: v.number()
  },
  handler: async (ctx, { roundId, cardIndex }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    await requireRoomManager(ctx, round.roomId);
    const room = await getPlanningPokerRoom(ctx, round.roomId);
    if (room.closedAt !== undefined) {
      throw new Error('This room is closed.');
    }
    if (round.phase !== PLANNING_POKER_PHASE.REVEALED) {
      throw new Error('The final estimate can only be set after reveal.');
    }
    if (
      !Number.isInteger(cardIndex) ||
      cardIndex < 0 ||
      cardIndex >= round.votingScale.cards.length
    ) {
      throw new Error('Choose a valid final estimate.');
    }

    await ctx.db.patch(roundId, { finalEstimateIndex: cardIndex });
  }
});

export const getRound = query({
  args: { roundId: v.id('planningPokerRounds') },
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get(roundId);
    if (!round) {
      throw new Error('Voting round not found.');
    }
    const { identity } = await requireRoomMember(ctx, round.roomId);
    const [room, members, votes] = await Promise.all([
      getPlanningPokerRoom(ctx, round.roomId),
      ctx.db
        .query('memberships')
        .withIndex('by_room_user', (q) => q.eq('roomId', round.roomId))
        .collect(),
      ctx.db
        .query('planningPokerVotes')
        .withIndex('by_round', (q) => q.eq('roundId', roundId))
        .collect()
    ]);

    const votesByUser = new Map(votes.map((vote) => [vote.userId, vote]));
    const participants = members.map((member) => ({
      userId: member.userId,
      displayName: member.displayName,
      role: member.role,
      hasVoted: votesByUser.has(member.userId)
    }));
    const ownVote = votesByUser.get(identity.subject);
    const result = {
      id: round._id,
      phase: round.phase,
      votingScale: round.votingScale,
      createdAt: round.createdAt,
      revealedAt: round.revealedAt,
      closed: room.closedAt !== undefined,
      participants,
      submittedCount: votes.length,
      participantCount: members.length,
      myCardIndex: ownVote?.cardIndex ?? null,
      mySkip: ownVote?.skipped ?? false,
      finalEstimateIndex: round.finalEstimateIndex ?? null
    };

    if (round.phase === PLANNING_POKER_PHASE.ACTIVE) {
      return {
        ...result,
        phase: PLANNING_POKER_PHASE.ACTIVE,
        votes: null,
        results: null,
        finalEstimate: null
      };
    }

    const revealedVotes = votes.map((vote) => {
      if (vote.skipped) {
        return {
          userId: vote.userId,
          displayName: vote.displayName,
          skipped: true as const
        };
      }
      if (vote.cardIndex === undefined) {
        throw new Error('A submitted vote must include a card or Skip.');
      }
      return {
        userId: vote.userId,
        displayName: vote.displayName,
        cardIndex: vote.cardIndex,
        card: round.votingScale.cards[vote.cardIndex]
      };
    });
    return {
      ...result,
      phase: PLANNING_POKER_PHASE.REVEALED,
      votes: revealedVotes,
      results: summarizeVotes(round.votingScale, votes),
      finalEstimate:
        round.finalEstimateIndex === undefined
          ? null
          : {
              cardIndex: round.finalEstimateIndex,
              card: round.votingScale.cards[round.finalEstimateIndex]
            }
    };
  }
});

export const listRounds = query({
  args: { roomId: v.id('rooms') },
  handler: async (ctx, { roomId }) => {
    await requireRoomMember(ctx, roomId);
    const rounds = await ctx.db
      .query('planningPokerRounds')
      .withIndex('by_room_created', (q) => q.eq('roomId', roomId))
      .order('desc')
      .take(50);
    return rounds.map((round) => ({
      id: round._id,
      phase: round.phase,
      votingScale: round.votingScale,
      createdAt: round.createdAt,
      revealedAt: round.revealedAt,
      finalEstimateIndex: round.finalEstimateIndex ?? null
    }));
  }
});
