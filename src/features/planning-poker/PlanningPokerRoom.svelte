<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useMutation, useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import type { VotingScale, VotingScaleInput } from '#convex/lib/planningPoker.js';
  import { PLANNING_POKER_PHASE } from '#convex/constants/planningPokerPhase.js';
  import { api } from '#convex/_generated/api.js';
  import FeedbackMessage from '#components/FeedbackMessage.svelte';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';
  import PlanningPokerParticipants from '#features/planning-poker/components/PlanningPokerParticipants.svelte';
  import PlanningPokerRound from '#features/planning-poker/components/PlanningPokerRound.svelte';
  import VotingScaleConfiguration from '#features/planning-poker/components/VotingScaleConfiguration.svelte';
  import VotingScaleDisplay from '#features/planning-poker/components/VotingScaleDisplay.svelte';

  let {
    roomId,
    roomName,
    displayName,
    role,
    votingScale,
    closed
  }: {
    roomId: Id<'rooms'>;
    roomName: string;
    displayName: string;
    role: RoomRole;
    votingScale?: VotingScale;
    closed: boolean;
  } = $props();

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
  const participantsQuery = useQuery(api.rooms.listParticipants, () => ({ roomId }));
  const roundsQuery = useQuery(api.planningPoker.listRounds, () => ({ roomId }));

  const participants = $derived(participantsQuery.data ?? []);
  const rounds = $derived(roundsQuery.data ?? []);
  const currentRoundSummary = $derived(
    rounds.find((round) => round.phase === PLANNING_POKER_PHASE.ACTIVE) ?? rounds[0] ?? null
  );
  const roundQuery = useQuery(api.planningPoker.getRound, () =>
    currentRoundSummary ? { roundId: currentRoundSummary.id } : 'skip'
  );
  const round = $derived(roundQuery.data);

  let invitationUrl = $state('');
  let errorMessage = $state('');
  let successMessage = $state('');
  let isCreatingInvitation = $state(false);
  let isUpdating = $state(false);

  async function generateInvitation() {
    errorMessage = '';
    successMessage = '';
    isCreatingInvitation = true;
    try {
      const invitationId = await createInvitation({ roomId });
      const url = new URL(window.location.href);
      url.searchParams.set('invite', invitationId);
      invitationUrl = url.toString();
      try {
        await navigator.clipboard.writeText(invitationUrl);
        successMessage =
          'Fresh invitation link copied. Previously generated links are now invalid.';
      } catch {
        successMessage = 'Invitation link generated. Copy it from the field below.';
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not generate an invitation.';
    } finally {
      isCreatingInvitation = false;
    }
  }

  async function saveScale(votingScale: VotingScaleInput) {
    errorMessage = '';
    successMessage = '';
    isUpdating = true;
    try {
      await setVotingScaleMutation({ roomId, votingScale });
      successMessage = 'Voting scale updated.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not update the voting scale.';
    } finally {
      isUpdating = false;
    }
  }

  async function startRound() {
    errorMessage = '';
    successMessage = '';
    isUpdating = true;
    try {
      await startRoundMutation({ roomId });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not start a voting round.';
    } finally {
      isUpdating = false;
    }
  }

  async function castVote(cardIndex: number) {
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    errorMessage = '';
    try {
      await castVoteMutation({ roundId: round.id, cardIndex });
      successMessage = 'Your vote is submitted and hidden until reveal.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not submit your vote.';
    }
  }

  async function skipVote() {
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    errorMessage = '';
    try {
      await skipVoteMutation({ roundId: round.id });
      successMessage = 'Skip submitted. Your choice is hidden until reveal.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not submit Skip.';
    }
  }

  async function withdrawVote() {
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    errorMessage = '';
    try {
      await withdrawVoteMutation({ roundId: round.id });
      successMessage = 'Your vote was withdrawn.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not withdraw your vote.';
    }
  }

  async function revealRound() {
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    errorMessage = '';
    isUpdating = true;
    try {
      await revealRoundMutation({ roundId: round.id });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not reveal the votes.';
    } finally {
      isUpdating = false;
    }
  }

  async function resetRound() {
    if (!round || round.phase !== PLANNING_POKER_PHASE.ACTIVE) return;
    errorMessage = '';
    isUpdating = true;
    try {
      await resetRoundMutation({ roundId: round.id });
      successMessage = 'Round reset. Submitted votes were discarded.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not reset the round.';
    } finally {
      isUpdating = false;
    }
  }

  async function setFinalEstimate(cardIndex: number) {
    if (!round || round.phase !== PLANNING_POKER_PHASE.REVEALED) return;
    errorMessage = '';
    isUpdating = true;
    try {
      await setFinalEstimateMutation({ roundId: round.id, cardIndex });
      successMessage = 'Final agreed estimate saved.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not save the final estimate.';
    } finally {
      isUpdating = false;
    }
  }

  async function removeParticipant(userId: string) {
    errorMessage = '';
    successMessage = '';
    try {
      await removeParticipantMutation({ roomId, userId });
      successMessage = 'Participant removed. Generate a fresh invitation link for new guests.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not remove the participant.';
    }
  }

  async function leaveRoom() {
    errorMessage = '';
    try {
      await leaveRoomMutation({ roomId });
      await goto(resolve('/'));
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not leave the room.';
    }
  }

  async function closeRoom() {
    errorMessage = '';
    isUpdating = true;
    try {
      await closeRoomMutation({ roomId });
      successMessage = 'Room closed. Existing results remain available.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not close the room.';
    } finally {
      isUpdating = false;
    }
  }

  async function deleteRoom() {
    if (!window.confirm('Delete this room and all of its private data?')) return;
    errorMessage = '';
    isUpdating = true;
    try {
      await deleteRoomMutation({ roomId });
      await goto(resolve('/'));
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not delete the room.';
      isUpdating = false;
    }
  }

  function voteStatus(userId: string) {
    if (!round) return 'In room';
    const member = round.participants.find((candidate) => candidate.userId === userId);
    if (!member) return 'No longer in room';
    if (round.phase === PLANNING_POKER_PHASE.REVEALED) {
      return member.hasVoted ? 'Voted' : 'Did not vote';
    }
    return member.hasVoted ? 'Vote submitted' : 'Thinking';
  }
</script>

<section class="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <div class="flex flex-wrap items-start justify-between gap-5">
    <div>
      <p class="text-sm font-semibold text-teal-700">Planning Poker room · {role}</p>
      <h2 class="mt-1 text-xl font-bold">Welcome, {displayName}</h2>
      <p class="mt-2 text-sm text-stone-600">Room: {roomName}</p>
    </div>

    {#if role === ROOM_ROLE.OWNER && !closed}
      <button
        class="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
        disabled={isCreatingInvitation}
        onclick={generateInvitation}
        type="button"
      >
        {isCreatingInvitation ? 'Generating…' : 'Generate invitation link'}
      </button>
    {/if}
  </div>

  {#if closed}
    <p class="mt-5 rounded-xl bg-stone-100 px-4 py-3 text-sm text-stone-700" role="status">
      This room is closed and read-only.
    </p>
  {/if}

  <VotingScaleDisplay {votingScale} />
  <VotingScaleConfiguration
    {role}
    {closed}
    votingScaleType={votingScale?.type}
    roundIsActive={round?.phase === PLANNING_POKER_PHASE.ACTIVE}
    {isUpdating}
    onSaveScale={saveScale}
  />

  <PlanningPokerParticipants
    {participants}
    isLoading={participantsQuery.isLoading}
    {role}
    {voteStatus}
    onLeave={leaveRoom}
    onRemove={removeParticipant}
  />

  <PlanningPokerRound
    {round}
    roundsLoading={roundsQuery.isLoading}
    roundLoading={roundQuery.isLoading}
    hasPreviousRound={currentRoundSummary !== null}
    {role}
    {closed}
    {isUpdating}
    onStartRound={startRound}
    onCastVote={castVote}
    onSkipVote={skipVote}
    onWithdrawVote={withdrawVote}
    onRevealRound={revealRound}
    onResetRound={resetRound}
    onSetFinalEstimate={setFinalEstimate}
  />

  {#if role === ROOM_ROLE.OWNER && !closed}
    <div class="mt-8 flex flex-wrap gap-3 border-t border-stone-100 pt-5">
      <button
        class="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 disabled:opacity-60"
        disabled={isUpdating || round?.phase === PLANNING_POKER_PHASE.ACTIVE}
        onclick={closeRoom}
        type="button"
      >
        Close room
      </button>
      {#if round?.phase === PLANNING_POKER_PHASE.ACTIVE}
        <p class="self-center text-sm text-stone-500">
          Reveal or reset the active round before closing.
        </p>
      {/if}
      <button
        class="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        disabled={isUpdating}
        onclick={deleteRoom}
        type="button"
      >
        Delete room
      </button>
    </div>
  {/if}

  {#if invitationUrl}
    <label class="mt-5 block space-y-1.5 text-sm font-semibold text-stone-700">
      <span>Invitation link</span>
      <input
        aria-label="Invitation link"
        class="w-full rounded-xl border border-stone-300 px-4 py-3 font-normal"
        readonly
        value={invitationUrl}
      />
    </label>
  {/if}
  {#if successMessage}
    <FeedbackMessage message={successMessage} variant="success" appearance="inline" />
  {/if}
  {#if errorMessage}
    <FeedbackMessage message={errorMessage} variant="error" appearance="inline" />
  {/if}
</section>
