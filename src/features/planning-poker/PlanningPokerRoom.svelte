<script lang="ts">
  import type { Id } from '#convex/_generated/dataModel.js';
  import type { VotingScale } from '#convex/lib/planningPoker.js';
  import { PLANNING_POKER_PHASE } from '#convex/constants/planningPokerPhase.js';
  import FeedbackMessage from '#components/FeedbackMessage.svelte';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';
  import PlanningPokerParticipants from '#features/planning-poker/components/PlanningPokerParticipants.svelte';
  import PlanningPokerRound from '#features/planning-poker/components/PlanningPokerRound.svelte';
  import VotingScaleConfiguration from '#features/planning-poker/components/VotingScaleConfiguration.svelte';
  import VotingScaleDisplay from '#features/planning-poker/components/VotingScaleDisplay.svelte';
  import { usePlanningPokerRoomActions } from '#features/planning-poker/hooks/usePlanningPokerRoomActions.svelte.js';
  import { usePlanningPokerRoomData } from '#features/planning-poker/hooks/usePlanningPokerRoomData.svelte.js';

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

  const data = usePlanningPokerRoomData(() => roomId);
  const actions = usePlanningPokerRoomActions(
    () => roomId,
    () => data.round
  );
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
        disabled={actions.state.isCreatingInvitation}
        onclick={actions.generateInvitation}
        type="button"
      >
        {actions.state.isCreatingInvitation ? 'Generating…' : 'Generate invitation link'}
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
    roundIsActive={data.round?.phase === PLANNING_POKER_PHASE.ACTIVE}
    isUpdating={actions.state.isUpdating}
    onSaveScale={actions.saveScale}
  />

  <PlanningPokerParticipants
    participants={data.participants}
    isLoading={data.participantsQuery.isLoading}
    {role}
    voteStatus={data.voteStatus}
    onLeave={actions.leaveRoom}
    onRemove={actions.removeParticipant}
  />

  <PlanningPokerRound
    round={data.round}
    roundsLoading={data.roundsQuery.isLoading}
    roundLoading={data.roundQuery.isLoading}
    hasPreviousRound={data.currentRoundSummary !== null}
    {role}
    {closed}
    isUpdating={actions.state.isUpdating}
    onStartRound={actions.startRound}
    onCastVote={actions.castVote}
    onSkipVote={actions.skipVote}
    onWithdrawVote={actions.withdrawVote}
    onRevealRound={actions.revealRound}
    onResetRound={actions.resetRound}
    onSetFinalEstimate={actions.setFinalEstimate}
  />

  {#if role === ROOM_ROLE.OWNER && !closed}
    <div class="mt-8 flex flex-wrap gap-3 border-t border-stone-100 pt-5">
      <button
        class="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 disabled:opacity-60"
        disabled={actions.state.isUpdating || data.round?.phase === PLANNING_POKER_PHASE.ACTIVE}
        onclick={actions.closeRoom}
        type="button"
      >
        Close room
      </button>
      {#if data.round?.phase === PLANNING_POKER_PHASE.ACTIVE}
        <p class="self-center text-sm text-stone-500">
          Reveal or reset the active round before closing.
        </p>
      {/if}
      <button
        class="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        disabled={actions.state.isUpdating}
        onclick={actions.deleteRoom}
        type="button"
      >
        Delete room
      </button>
    </div>
  {/if}

  {#if actions.state.invitationUrl}
    <label class="mt-5 block space-y-1.5 text-sm font-semibold text-stone-700">
      <span>Invitation link</span>
      <input
        aria-label="Invitation link"
        class="w-full rounded-xl border border-stone-300 px-4 py-3 font-normal"
        readonly
        value={actions.state.invitationUrl}
      />
    </label>
  {/if}
  {#if actions.state.successMessage}
    <FeedbackMessage message={actions.state.successMessage} variant="success" appearance="inline" />
  {/if}
  {#if actions.state.errorMessage}
    <FeedbackMessage message={actions.state.errorMessage} variant="error" appearance="inline" />
  {/if}
</section>
