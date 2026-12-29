import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { SvelteURL } from 'svelte/reactivity';
import { useMutation } from 'convex-svelte';
import type { Id } from '#convex/_generated/dataModel.js';
import { api } from '#convex/_generated/api.js';
import { PLANNING_POKER_PHASE } from '#convex/constants/planningPokerPhase.js';
import type { VotingScaleInput } from '#convex/lib/planningPoker.js';
import type { FunctionReturnType } from 'convex/server';

type Round = FunctionReturnType<typeof api.planningPoker.getRound>;

export function usePlanningPokerRoomActions(
  getRoomId: () => Id<'rooms'>,
  getRound: () => Round | undefined
) {
  const createInvitation = useMutation(api.rooms.createInvitation);
  const removeParticipantMutation = useMutation(api.rooms.removeParticipant);
  const leaveRoomMutation = useMutation(api.rooms.leave);
  const closeRoomMutation = useMutation(api.rooms.close);
  const deleteRoomMutation = useMutation(api.rooms.deleteRoom);
  const setVotingScaleMutation = useMutation(api.planningPoker.setVotingScale);
  const startRoundMutation = useMutation(api.planningPoker.startRound);
  const resetRoundMutation = useMutation(api.planningPoker.resetRound);
  const castVoteMutation = useMutation(api.planningPoker.castVote);
  const skipVoteMutation = useMutation(api.planningPoker.skipVote);
  const withdrawVoteMutation = useMutation(api.planningPoker.withdrawVote);
  const revealRoundMutation = useMutation(api.planningPoker.revealRound);
  const setFinalEstimateMutation = useMutation(api.planningPoker.setFinalEstimate);

  const state = $state({
    invitationUrl: '',
    errorMessage: '',
    successMessage: '',
    isCreatingInvitation: false,
    isUpdating: false
  });

  async function generateInvitation() {
    state.errorMessage = '';
    state.successMessage = '';
    state.isCreatingInvitation = true;
    try {
      const invitationId = await createInvitation({ roomId: getRoomId() });
      const url = new SvelteURL(window.location.href);
      url.searchParams.set('invite', invitationId);
      state.invitationUrl = url.toString();
      try {
        await navigator.clipboard.writeText(state.invitationUrl);
        state.successMessage =
          'Fresh invitation link copied. Previously generated links are now invalid.';
      } catch {
        state.successMessage = 'Invitation link generated. Copy it from the field below.';
      }
    } catch (error) {
      state.errorMessage =
        error instanceof Error ? error.message : 'Could not generate an invitation.';
    } finally {
      state.isCreatingInvitation = false;
    }
  }

  async function saveScale(votingScale: VotingScaleInput) {
    state.errorMessage = '';
    state.successMessage = '';
    state.isUpdating = true;
    try {
      await setVotingScaleMutation({ roomId: getRoomId(), votingScale });
      state.successMessage = 'Voting scale updated.';
    } catch (error) {
      state.errorMessage =
        error instanceof Error ? error.message : 'Could not update the voting scale.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function startRound() {
    state.errorMessage = '';
    state.successMessage = '';
    state.isUpdating = true;
    try {
      await startRoundMutation({ roomId: getRoomId() });
    } catch (error) {
      state.errorMessage =
        error instanceof Error ? error.message : 'Could not start a voting round.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function castVote(cardIndex: number) {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    state.errorMessage = '';
    try {
      await castVoteMutation({ roundId: round.id, cardIndex });
      state.successMessage = 'Your vote is submitted and hidden until reveal.';
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not submit your vote.';
    }
  }

  async function skipVote() {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    state.errorMessage = '';
    try {
      await skipVoteMutation({ roundId: round.id });
      state.successMessage = 'Skip submitted. Your choice is hidden until reveal.';
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not submit Skip.';
    }
  }

  async function withdrawVote() {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    state.errorMessage = '';
    try {
      await withdrawVoteMutation({ roundId: round.id });
      state.successMessage = 'Your vote was withdrawn.';
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not withdraw your vote.';
    }
  }

  async function revealRound() {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    state.errorMessage = '';
    state.isUpdating = true;
    try {
      await revealRoundMutation({ roundId: round.id });
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not reveal the votes.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function resetRound() {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    state.errorMessage = '';
    state.isUpdating = true;
    try {
      await resetRoundMutation({ roundId: round.id });
      state.successMessage = 'Round reset. Submitted votes were discarded.';
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not reset the round.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function setFinalEstimate(cardIndex: number) {
    const round = getRound();
    if (!round || round.phase !== PLANNING_POKER_PHASE.REVEALED) return;
    state.errorMessage = '';
    state.isUpdating = true;
    try {
      await setFinalEstimateMutation({ roundId: round.id, cardIndex });
      state.successMessage = 'Final agreed estimate saved.';
    } catch (error) {
      state.errorMessage =
        error instanceof Error ? error.message : 'Could not save the final estimate.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function removeParticipant(userId: string) {
    state.errorMessage = '';
    state.successMessage = '';
    try {
      await removeParticipantMutation({ roomId: getRoomId(), userId });
      state.successMessage =
        'Participant removed. Generate a fresh invitation link for new guests.';
    } catch (error) {
      state.errorMessage =
        error instanceof Error ? error.message : 'Could not remove the participant.';
    }
  }

  async function leaveRoom() {
    state.errorMessage = '';
    try {
      await leaveRoomMutation({ roomId: getRoomId() });
      await goto(resolve('/'));
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not leave the room.';
    }
  }

  async function closeRoom() {
    state.errorMessage = '';
    state.isUpdating = true;
    try {
      await closeRoomMutation({ roomId: getRoomId() });
      state.successMessage = 'Room closed. Existing results remain available.';
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not close the room.';
    } finally {
      state.isUpdating = false;
    }
  }

  async function deleteRoom() {
    if (!window.confirm('Delete this room and all of its private data?')) return;
    state.errorMessage = '';
    state.isUpdating = true;
    try {
      await deleteRoomMutation({ roomId: getRoomId() });
      await goto(resolve('/'));
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'Could not delete the room.';
      state.isUpdating = false;
    }
  }

  return {
    state,
    generateInvitation,
    saveScale,
    startRound,
    castVote,
    skipVote,
    withdrawVote,
    revealRound,
    resetRound,
    setFinalEstimate,
    removeParticipant,
    leaveRoom,
    closeRoom,
    deleteRoom
  };
}
