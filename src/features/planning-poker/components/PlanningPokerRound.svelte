<script lang="ts">
  import { PLANNING_POKER_PHASE } from '#convex/constants/planningPokerPhase.js';
  import type { FunctionReturnType } from 'convex/server';
  import type { api } from '#convex/_generated/api.js';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';

  type Round = FunctionReturnType<typeof api.planningPoker.getRound>;

  let {
    round,
    roundsLoading,
    roundLoading,
    hasPreviousRound,
    role,
    closed,
    isUpdating,
    onStartRound,
    onCastVote,
    onSkipVote,
    onWithdrawVote,
    onRevealRound,
    onResetRound,
    onSetFinalEstimate
  }: {
    round: Round | undefined;
    roundsLoading: boolean;
    roundLoading: boolean;
    hasPreviousRound: boolean;
    role: RoomRole;
    closed: boolean;
    isUpdating: boolean;
    onStartRound: () => void | Promise<void>;
    onCastVote: (cardIndex: number) => void | Promise<void>;
    onSkipVote: () => void | Promise<void>;
    onWithdrawVote: () => void | Promise<void>;
    onRevealRound: () => void | Promise<void>;
    onResetRound: () => void | Promise<void>;
    onSetFinalEstimate: (cardIndex: number) => void | Promise<void>;
  } = $props();

  let finalEstimateIndex = $state('');
  let canModerate = $derived(role === ROOM_ROLE.OWNER || role === ROOM_ROLE.MODERATOR);

  $effect(() => {
    if (round?.phase === PLANNING_POKER_PHASE.REVEALED) {
      finalEstimateIndex =
        round.finalEstimateIndex === null ? '' : String(round.finalEstimateIndex);
    }
  });
</script>

<section class="mt-8 border-t border-stone-100 pt-6" aria-labelledby="round-heading">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <p class="text-sm font-semibold text-teal-700">Estimation</p>
      <h3 id="round-heading" class="text-xl font-bold">Voting round</h3>
    </div>
    {#if canModerate && !closed && round?.phase !== PLANNING_POKER_PHASE.ACTIVE}
      <button
        class="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        disabled={isUpdating}
        onclick={onStartRound}
        type="button"
      >
        {hasPreviousRound ? 'Start another round' : 'Start round'}
      </button>
    {/if}
  </div>

  {#if roundsLoading || (round && roundLoading)}
    <p class="mt-4 text-sm text-stone-500">Loading round…</p>
  {:else if !round}
    <div class="mt-4 rounded-2xl border border-dashed border-stone-300 p-6 text-center">
      <p class="font-semibold text-stone-800">Waiting for the moderator</p>
      <p class="mt-1 text-sm text-stone-600">A round will appear here when it starts.</p>
    </div>
  {:else if round.phase === PLANNING_POKER_PHASE.ACTIVE}
    <div class="mt-4 rounded-2xl bg-teal-50 p-4" role="status">
      <p class="font-semibold text-teal-900">Voting is open</p>
      <p class="mt-1 text-sm text-teal-800">
        {round.submittedCount} of {round.participantCount ?? round.participants.length} participants have
        submitted.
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
          onclick={() => onCastVote(index)}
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
        onclick={onSkipVote}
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
          onclick={onWithdrawVote}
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
          onclick={onRevealRound}
          type="button"
        >
          Reveal votes
        </button>
        <button
          class="rounded-xl border border-stone-300 px-4 py-2.5 font-semibold text-stone-700 disabled:opacity-60"
          disabled={isUpdating}
          onclick={onResetRound}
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
        <p class="mt-1 text-sm text-amber-800">Not set. Results do not choose it automatically.</p>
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
            onclick={() => onSetFinalEstimate(Number(finalEstimateIndex))}
            type="button"
          >
            Save final estimate
          </button>
        </div>
      {/if}
    </section>
  {/if}
</section>
