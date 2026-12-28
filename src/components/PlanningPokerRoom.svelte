<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useMutation, useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import type { VotingScale } from '#convex/lib/planningPoker.js';
  import { api } from '#convex/_generated/api.js';
  import { canManageRoom, roleName, type RoomRole } from '#lib/room-roles.js';

  type ScaleType = 'storyPoints' | 'fibonacci' | 'tShirt' | 'custom';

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
    rounds.find((round) => round.phase === 'active') ?? rounds[0] ?? null
  );
  const roundQuery = useQuery(api.planningPoker.getRound, () =>
    currentRoundSummary ? { roundId: currentRoundSummary.id } : 'skip'
  );
  const round = $derived(roundQuery.data);
  const canModerate = $derived(canManageRoom(role));

  let invitationUrl = $state('');
  let errorMessage = $state('');
  let successMessage = $state('');
  let isCreatingInvitation = $state(false);
  let isUpdating = $state(false);
  let selectedScaleType = $derived<ScaleType>(votingScale?.type ?? 'storyPoints');
  let customCards = $state([
    { label: '', value: '' },
    { label: '', value: '' }
  ]);
  let finalEstimateIndex = $state('');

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

  async function saveScale(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
    successMessage = '';
    isUpdating = true;
    try {
      await setVotingScaleMutation({
        roomId,
        votingScale:
          selectedScaleType === 'custom'
            ? {
                type: 'custom',
                cards: customCards.map(({ label, value }) => ({
                  label,
                  ...(String(value).trim() ? { value: Number(value) } : {})
                }))
              }
            : { type: selectedScaleType }
      });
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
    if (!round || round.phase !== 'active') return;
    errorMessage = '';
    try {
      await castVoteMutation({ roundId: round.id, cardIndex });
      successMessage = 'Your vote is submitted and hidden until reveal.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not submit your vote.';
    }
  }

  async function skipVote() {
    if (!round || round.phase !== 'active') return;
    errorMessage = '';
    try {
      await skipVoteMutation({ roundId: round.id });
      successMessage = 'Skip submitted. Your choice is hidden until reveal.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not submit Skip.';
    }
  }

  async function withdrawVote() {
    if (!round || round.phase !== 'active') return;
    errorMessage = '';
    try {
      await withdrawVoteMutation({ roundId: round.id });
      successMessage = 'Your vote was withdrawn.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not withdraw your vote.';
    }
  }

  async function revealRound() {
    if (!round || round.phase !== 'active') return;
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
    if (!round || round.phase !== 'active') return;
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

  async function setFinalEstimate() {
    if (!round || round.phase !== 'revealed' || finalEstimateIndex === '') return;
    errorMessage = '';
    isUpdating = true;
    try {
      await setFinalEstimateMutation({
        roundId: round.id,
        cardIndex: Number(finalEstimateIndex)
      });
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
    if (round.phase === 'revealed') return member.hasVoted ? 'Voted' : 'Did not vote';
    return member.hasVoted ? 'Vote submitted' : 'Thinking';
  }

  $effect(() => {
    if (round?.phase === 'revealed') {
      finalEstimateIndex =
        round.finalEstimateIndex === null ? '' : String(round.finalEstimateIndex);
    }
  });
</script>

<section class="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <div class="flex flex-wrap items-start justify-between gap-5">
    <div>
      <p class="text-sm font-semibold text-teal-700">Planning Poker room · {role}</p>
      <h2 class="mt-1 text-xl font-bold">Welcome, {displayName}</h2>
      <p class="mt-2 text-sm text-stone-600">Room: {roomName}</p>
    </div>
    {#if role === 'owner' && !closed}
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

  {#if votingScale}
    <div class="mt-6">
      <p class="text-sm font-semibold text-stone-700">
        Voting scale: {votingScale.type === 'tShirt'
          ? 'T-shirt Sizes'
          : votingScale.type === 'storyPoints'
            ? 'Story Points'
            : votingScale.type === 'fibonacci'
              ? 'Fibonacci'
              : 'Custom'}
      </p>
      <ul class="mt-3 flex flex-wrap gap-2" aria-label="Available voting cards">
        {#each votingScale.cards as card (card.label)}
          <li class="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-bold">
            {card.label}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if role === 'owner' && !closed}
    <details class="mt-6 rounded-2xl border border-stone-200 p-4">
      <summary class="cursor-pointer font-semibold text-stone-800">Configure voting scale</summary>
      <form class="mt-4 space-y-3" onsubmit={saveScale}>
        <label class="block space-y-1.5 text-sm font-medium text-stone-700" for="room-voting-scale">
          <span>Voting scale</span>
          <select
            id="room-voting-scale"
            bind:value={selectedScaleType}
            class="w-full rounded-xl border border-stone-300 bg-white px-4 py-3"
            disabled={round?.phase === 'active' || isUpdating}
          >
            <option value="storyPoints">Story Points</option>
            <option value="fibonacci">Fibonacci</option>
            <option value="tShirt">T-shirt Sizes</option>
            <option value="custom">Custom</option>
          </select>
        </label>
        {#if selectedScaleType === 'custom'}
          <fieldset class="space-y-3 rounded-xl border border-stone-200 p-3">
            <legend class="px-1 text-sm font-semibold">Custom cards</legend>
            {#each customCards as card, index (index)}
              <div class="grid gap-2 sm:grid-cols-[1fr_0.7fr_auto]">
                <label class="sr-only" for={`room-card-label-${index}`}>
                  Card {index + 1} label
                </label>
                <input
                  id={`room-card-label-${index}`}
                  bind:value={card.label}
                  class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5"
                  placeholder={`Card ${index + 1} label`}
                  required
                />
                <label class="sr-only" for={`room-card-value-${index}`}>
                  Card {index + 1} numeric value (optional)
                </label>
                <input
                  id={`room-card-value-${index}`}
                  bind:value={card.value}
                  class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5"
                  inputmode="decimal"
                  placeholder="Numeric value (optional)"
                  step="any"
                  type="number"
                />
                {#if customCards.length > 2}
                  <button
                    class="rounded-xl px-3 text-stone-500 hover:bg-stone-100"
                    aria-label={`Remove card ${index + 1}`}
                    onclick={() =>
                      (customCards = customCards.filter((_, cardIndex) => cardIndex !== index))}
                    type="button"
                  >
                    ×
                  </button>
                {/if}
              </div>
            {/each}
            <button
              class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold"
              onclick={() => (customCards = [...customCards, { label: '', value: '' }])}
              type="button"
            >
              Add card
            </button>
          </fieldset>
        {/if}
        <button
          class="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          disabled={round?.phase === 'active' || isUpdating}
          type="submit"
        >
          Save scale
        </button>
        {#if round?.phase === 'active'}
          <p class="text-sm text-amber-800">The scale cannot change during an active round.</p>
        {/if}
      </form>
    </details>
  {/if}

  <section class="mt-8" aria-labelledby="participants-heading">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-teal-700">Room members</p>
        <h3 id="participants-heading" class="text-xl font-bold">Participants</h3>
      </div>
      {#if role !== 'owner'}
        <button
          class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          onclick={leaveRoom}
          type="button"
        >
          Leave room
        </button>
      {/if}
    </div>
    {#if participantsQuery.isLoading}
      <p class="mt-3 text-sm text-stone-500">Loading participants…</p>
    {:else if participants.length === 0}
      <p class="mt-3 text-sm text-stone-500">No participants are available.</p>
    {:else}
      <ul class="mt-3 divide-y divide-stone-100">
        {#each participants as member (member.userId)}
          <li class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p class="font-semibold text-stone-800">
                {member.displayName}
                {#if member.role === 'owner'}
                  <span class="ml-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">
                    Room owner
                  </span>
                {/if}
              </p>
              <p class="text-sm text-stone-500">
                {roleName(member.role)} · {voteStatus(member.userId)}
              </p>
            </div>
            {#if canModerate && member.role !== 'owner' && (role === 'owner' || member.role === 'participant')}
              <button
                class="text-sm font-semibold text-stone-500 hover:text-red-700"
                onclick={() => removeParticipant(member.userId)}
                type="button"
              >
                Remove
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="mt-8 border-t border-stone-100 pt-6" aria-labelledby="round-heading">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-teal-700">Estimation</p>
        <h3 id="round-heading" class="text-xl font-bold">Voting round</h3>
      </div>
      {#if canModerate && !closed && currentRoundSummary?.phase !== 'active'}
        <button
          class="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          disabled={isUpdating}
          onclick={startRound}
          type="button"
        >
          {currentRoundSummary ? 'Start another round' : 'Start round'}
        </button>
      {/if}
    </div>

    {#if roundsQuery.isLoading || (currentRoundSummary && roundQuery.isLoading)}
      <p class="mt-4 text-sm text-stone-500">Loading round…</p>
    {:else if !round}
      <div class="mt-4 rounded-2xl border border-dashed border-stone-300 p-6 text-center">
        <p class="font-semibold text-stone-800">Waiting for the moderator</p>
        <p class="mt-1 text-sm text-stone-600">A round will appear here when it starts.</p>
      </div>
    {:else if round.phase === 'active'}
      <div class="mt-4 rounded-2xl bg-teal-50 p-4" role="status">
        <p class="font-semibold text-teal-900">Voting is open</p>
        <p class="mt-1 text-sm text-teal-800">
          {round.submittedCount} of {round.participantCount ?? round.participants.length} participants
          have submitted.
        </p>
      </div>
      <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {#each round.votingScale.cards as card, index (index)}
          <button
            class="min-h-20 rounded-2xl border-2 px-4 py-4 text-xl font-black transition {round.myCardIndex ===
            index
              ? 'border-teal-700 bg-teal-100 text-teal-950 shadow-sm'
              : 'border-stone-200 bg-white text-stone-800 hover:border-teal-500 hover:bg-teal-50'}"
            aria-pressed={round.myCardIndex === index}
            disabled={closed}
            onclick={() => castVote(index)}
            type="button"
          >
            {card.label}
          </button>
        {/each}

        <button
          class="min-h-20 rounded-2xl border-2 px-4 py-4 text-xl font-black transition {round.mySkip
            ? 'border-amber-600 bg-amber-50 text-amber-950'
            : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500 hover:bg-amber-50'}"
          aria-pressed={round.mySkip}
          disabled={closed}
          onclick={skipVote}
          type="button"
        >
          Skip
        </button>
      </div>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-stone-600">
          {round.mySkip
            ? 'Skip submitted. Your choice is hidden until reveal.'
            : round.myCardIndex === null
              ? 'Choose a card or Skip. Your selection stays hidden until reveal.'
              : 'Your vote is submitted and hidden until reveal.'}
        </p>
        {#if round.myCardIndex !== null || round.mySkip}
          <button
            class="text-sm font-semibold text-stone-600 hover:text-red-700"
            onclick={withdrawVote}
            type="button"
          >
            Withdraw vote
          </button>
        {/if}
      </div>
      {#if canModerate && !closed}
        <div class="mt-5 flex flex-wrap gap-3 border-t border-stone-100 pt-4">
          <button
            class="rounded-xl bg-teal-700 px-4 py-2.5 font-bold text-white disabled:opacity-60"
            disabled={isUpdating}
            onclick={revealRound}
            type="button"
          >
            Reveal votes
          </button>
          <button
            class="rounded-xl border border-stone-300 px-4 py-2.5 font-semibold text-stone-700 disabled:opacity-60"
            disabled={isUpdating}
            onclick={resetRound}
            type="button"
          >
            Reset round
          </button>
        </div>
      {/if}
    {:else}
      <div class="mt-4 rounded-2xl bg-teal-50 p-4" role="status">
        <p class="font-semibold text-teal-900">Votes revealed</p>
        <p class="mt-1 text-sm text-teal-800">
          {round.results.voterCount} estimates · {round.results.skippedCount} skipped.
        </p>
        {#if round.results.skippedCount > 0}
          <p class="mt-1 text-sm text-teal-800">
            Skipped submissions are excluded from estimate statistics.
          </p>
        {/if}
      </div>
      <ul
        class="mt-4 divide-y divide-stone-100 rounded-2xl border border-stone-200 px-4"
        aria-label="Revealed votes"
      >
        {#each round.votes as revealedVote (revealedVote.userId)}
          <li class="flex items-center justify-between gap-4 py-3">
            <span class="font-medium text-stone-800">{revealedVote.displayName}</span>
            {#if revealedVote.skipped}
              <span class="rounded-lg bg-amber-50 px-3 py-1 font-bold text-amber-900">Skipped</span>
            {:else if revealedVote.card}
              <span class="rounded-lg bg-teal-50 px-3 py-1 font-bold text-teal-900">
                {revealedVote.card.label}
              </span>
            {:else}
              <span class="rounded-lg bg-red-50 px-3 py-1 font-bold text-red-900" role="alert">
                Invalid vote result
              </span>
            {/if}
          </li>
        {/each}
      </ul>
      <div class="mt-4">
        <h4 class="font-semibold text-stone-800">Vote distribution</h4>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2">
          {#each round.results.distribution as item (item.card.label)}
            <li class="flex justify-between rounded-xl bg-stone-50 px-3 py-2 text-sm">
              <span>{item.card.label}</span>
              <span class="font-semibold">{item.count}</span>
            </li>
          {/each}
        </ul>
      </div>
      <dl
        class="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-stone-200 p-4 text-sm sm:grid-cols-4"
      >
        <div>
          <dt class="text-stone-500">Lowest</dt>
          <dd class="font-semibold">{round.results.lowest?.label ?? '—'}</dd>
        </div>
        <div>
          <dt class="text-stone-500">Highest</dt>
          <dd class="font-semibold">{round.results.highest?.label ?? '—'}</dd>
        </div>
        {#if round.results.average !== null}
          <div>
            <dt class="text-stone-500">Average</dt>
            <dd class="font-semibold">{round.results.average.toFixed(2)}</dd>
          </div>
          <div>
            <dt class="text-stone-500">Median</dt>
            <dd class="font-semibold">{round.results.median?.toFixed(2) ?? '—'}</dd>
          </div>
        {/if}
      </dl>
      <section class="mt-5 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
        <p class="text-sm font-semibold text-amber-900">Final agreed estimate</p>
        {#if round.finalEstimate}
          <p class="mt-1 text-2xl font-black text-amber-950">{round.finalEstimate.card.label}</p>
        {:else}
          <p class="mt-1 text-sm text-amber-800">
            Not set. Results do not choose it automatically.
          </p>
        {/if}
        {#if canModerate && !closed}
          <div class="mt-3 flex flex-wrap gap-2">
            <label class="sr-only" for="final-estimate">Final agreed estimate</label>
            <select
              id="final-estimate"
              bind:value={finalEstimateIndex}
              class="min-w-40 rounded-xl border border-amber-300 bg-white px-3 py-2"
            >
              <option value="">Choose a card</option>
              {#each round.votingScale.cards as card, index (index)}
                <option value={String(index)}>{card.label}</option>
              {/each}
            </select>
            <button
              class="rounded-xl bg-amber-700 px-4 py-2 font-bold text-white disabled:opacity-60"
              disabled={isUpdating || finalEstimateIndex === ''}
              onclick={setFinalEstimate}
              type="button"
            >
              Save final estimate
            </button>
          </div>
        {/if}
      </section>
    {/if}
  </section>

  {#if role === 'owner' && !closed}
    <div class="mt-8 flex flex-wrap gap-3 border-t border-stone-100 pt-5">
      <button
        class="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 disabled:opacity-60"
        disabled={isUpdating || round?.phase === 'active'}
        onclick={closeRoom}
        type="button"
      >
        Close room
      </button>
      {#if round?.phase === 'active'}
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
    <p class="mt-3 text-sm text-teal-800" role="status">{successMessage}</p>
  {/if}
  {#if errorMessage}
    <p class="mt-3 text-sm text-red-800" role="alert">{errorMessage}</p>
  {/if}
</section>
