import { useQuery } from 'convex-svelte';
import type { Id } from '#convex/_generated/dataModel.js';
import { api } from '#convex/_generated/api.js';
import { PLANNING_POKER_PHASE } from '#convex/constants/planningPokerPhase.js';

export function usePlanningPokerRoomData(getRoomId: () => Id<'rooms'>) {
  const participantsQuery = useQuery(api.rooms.listParticipants, () => ({ roomId: getRoomId() }));
  const roundsQuery = useQuery(api.planningPoker.listRounds, () => ({ roomId: getRoomId() }));
  const participants = $derived(participantsQuery.data ?? []);
  const rounds = $derived(roundsQuery.data ?? []);
  const currentRoundSummary = $derived(
    rounds.find((round) => round.phase === PLANNING_POKER_PHASE.ACTIVE) ?? rounds[0] ?? null
  );
  const roundQuery = useQuery(api.planningPoker.getRound, () =>
    currentRoundSummary ? { roundId: currentRoundSummary.id } : 'skip'
  );
  const round = $derived(roundQuery.data);

  function voteStatus(userId: string) {
    if (!round) return 'In room';
    const member = round.participants.find((candidate) => candidate.userId === userId);
    if (!member) return 'No longer in room';
    if (round.phase === PLANNING_POKER_PHASE.REVEALED) {
      return member.hasVoted ? 'Voted' : 'Did not vote';
    }
    return member.hasVoted ? 'Vote submitted' : 'Thinking';
  }

  return {
    participantsQuery,
    roundsQuery,
    roundQuery,
    get participants() {
      return participants;
    },
    get rounds() {
      return rounds;
    },
    get currentRoundSummary() {
      return currentRoundSummary;
    },
    get round() {
      return round;
    },
    voteStatus
  };
}
