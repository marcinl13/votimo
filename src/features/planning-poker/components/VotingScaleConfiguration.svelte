<script lang="ts">
  import { VOTING_SCALE_TYPE } from '#convex/constants/votingScale.js';
  import type { VotingScaleInput } from '#convex/lib/planningPoker.js';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';

  let {
    role,
    closed,
    votingScaleType,
    roundIsActive,
    isUpdating,
    onSaveScale
  }: {
    role: RoomRole;
    closed: boolean;
    votingScaleType?: VotingScaleInput['type'];
    roundIsActive: boolean;
    isUpdating: boolean;
    onSaveScale: (votingScale: VotingScaleInput) => void | Promise<void>;
  } = $props();

  let selectedScaleType = $derived<VotingScaleInput['type']>(
    votingScaleType ?? VOTING_SCALE_TYPE.STORY_POINTS
  );
  let cardLabels = $state(['', '']);
  let cardValues = $state(['', '']);

  function saveScale(event: SubmitEvent) {
    event.preventDefault();
    const updatedScale: VotingScaleInput =
      selectedScaleType === VOTING_SCALE_TYPE.CUSTOM
        ? {
            type: VOTING_SCALE_TYPE.CUSTOM,
            cards: cardLabels.map((label, index) => ({
              label,
              ...(cardValues[index].trim() ? { value: Number(cardValues[index]) } : {})
            }))
          }
        : { type: selectedScaleType };
    void onSaveScale(updatedScale);
  }
</script>

{#if role === ROOM_ROLE.OWNER && !closed}
  <details class="mt-6 rounded-2xl border border-stone-200 p-4">
    <summary class="cursor-pointer font-semibold text-stone-800">Configure voting scale</summary>
    <form class="mt-4 space-y-3" onsubmit={saveScale}>
      <label class="block space-y-1.5 text-sm font-medium text-stone-700" for="room-voting-scale">
        <span>Voting scale</span>
        <select
          id="room-voting-scale"
          bind:value={selectedScaleType}
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-3"
          disabled={roundIsActive || isUpdating}
        >
          <option value={VOTING_SCALE_TYPE.STORY_POINTS}>Story Points</option>
          <option value={VOTING_SCALE_TYPE.FIBONACCI}>Fibonacci</option>
          <option value={VOTING_SCALE_TYPE.T_SHIRT}>T-shirt Sizes</option>
          <option value={VOTING_SCALE_TYPE.POWERS_OF_2}>Powers of 2</option>
          <option value={VOTING_SCALE_TYPE.PRIORITY}>Priority</option>
          <option value={VOTING_SCALE_TYPE.EFFORT}>Effort</option>
          <option value={VOTING_SCALE_TYPE.LINEAR}>Linear</option>
          <option value={VOTING_SCALE_TYPE.CUSTOM}>Custom</option>
        </select>
      </label>

      {#if selectedScaleType === VOTING_SCALE_TYPE.CUSTOM}
        <fieldset class="space-y-3 rounded-xl border border-stone-200 p-3">
          <legend class="px-1 text-sm font-semibold">Custom cards</legend>
          {#each cardLabels, index (index)}
            <div class="grid gap-2 sm:grid-cols-[1fr_0.7fr_auto]">
              <label class="sr-only" for={`room-card-label-${index}`}>
                Card {index + 1} label
              </label>
              <input
                id={`room-card-label-${index}`}
                bind:value={cardLabels[index]}
                class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5"
                placeholder={`Card ${index + 1} label`}
                required
              />
              <label class="sr-only" for={`room-card-value-${index}`}>
                Card {index + 1} numeric value (optional)
              </label>
              <input
                id={`room-card-value-${index}`}
                bind:value={cardValues[index]}
                class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5"
                inputmode="decimal"
                placeholder="Numeric value (optional)"
                step="any"
                type="number"
              />
              {#if cardLabels.length > 2}
                <button
                  class="rounded-xl px-3 text-stone-500 hover:bg-stone-100"
                  aria-label={`Remove card ${index + 1}`}
                  onclick={() => {
                    cardLabels = cardLabels.filter((_, cardIndex) => cardIndex !== index);
                    cardValues = cardValues.filter((_, cardIndex) => cardIndex !== index);
                  }}
                  type="button"
                >
                  ×
                </button>
              {/if}
            </div>
          {/each}
          <button
            class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold"
            onclick={() => {
              cardLabels = [...cardLabels, ''];
              cardValues = [...cardValues, ''];
            }}
            type="button"
          >
            Add card
          </button>
        </fieldset>
      {/if}
      <button
        class="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        disabled={roundIsActive || isUpdating}
        type="submit"
      >
        Save scale
      </button>
      {#if roundIsActive}
        <p class="text-sm text-amber-800">The scale cannot change during an active round.</p>
      {/if}
    </form>
  </details>
{/if}
