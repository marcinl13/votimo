<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useMutation } from 'convex-svelte';
  import { api } from '#convex/_generated/api.js';
  import { VOTING_SCALE_TYPE } from '#convex/constants/votingScale.js';
  import type { VotingScaleInput } from '#convex/lib/planningPoker.js';
  import { ROOM_KIND, type RoomKind } from '#convex/constants/roomKind.js';

  let { presentation = 'inline' }: { presentation?: 'inline' | 'modal' } = $props();
  let dialog = $state<HTMLDialogElement>();

  const createRoom = useMutation(api.rooms.create);

  let createName = $state('');
  let roomKind = $state<RoomKind>(ROOM_KIND.POLL);
  let votingScaleType = $state<VotingScaleInput['type']>(VOTING_SCALE_TYPE.STORY_POINTS);
  let customCards = $state([
    { label: '', value: '' },
    { label: '', value: '' }
  ]);
  let isSubmitting = $state(false);
  let errorMessage = $state('');

  async function createNewRoom(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
    isSubmitting = true;
    try {
      const id =
        roomKind === ROOM_KIND.PLANNING_POKER
          ? await createRoom({
              name: createName,
              kind: ROOM_KIND.PLANNING_POKER,
              votingScale:
                votingScaleType === VOTING_SCALE_TYPE.CUSTOM
                  ? {
                      type: VOTING_SCALE_TYPE.CUSTOM,
                      cards: customCards.map(({ label, value }) => ({
                        label,
                        ...(String(value).trim() ? { value: Number(value) } : {})
                      }))
                    }
                  : { type: votingScaleType }
            })
          : await createRoom({ name: createName });
      await goto(resolve('/rooms/[roomId]', { roomId: id }));
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not create the room.';
    } finally {
      isSubmitting = false;
    }
  }
</script>

{#snippet roomForm()}
  {#if errorMessage}
    <p
      class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      role="alert"
    >
      {errorMessage}
    </p>
  {/if}
  <form class="space-y-3" onsubmit={createNewRoom}>
    <label class="sr-only" for="room-name">New room name</label>
    <input
      id="room-name"
      bind:value={createName}
      class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      maxlength="80"
      placeholder="e.g. Friday team lunch"
      required
    />
    <label class="block space-y-1.5 text-sm font-semibold text-stone-700" for="room-kind">
      <span>Room type</span>
      <select
        id="room-kind"
        bind:value={roomKind}
        class="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      >
        <option value="poll">Live polls</option>
        <option value={ROOM_KIND.PLANNING_POKER}>Planning Poker</option>
      </select>
    </label>
    {#if roomKind === ROOM_KIND.PLANNING_POKER}
      <label class="block space-y-1.5 text-sm font-semibold text-stone-700" for="voting-scale">
        <span>Voting scale</span>
        <select
          id="voting-scale"
          bind:value={votingScaleType}
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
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
      {#if votingScaleType === VOTING_SCALE_TYPE.CUSTOM}
        <fieldset class="space-y-3 rounded-2xl border border-stone-200 p-4">
          <legend class="px-1 text-sm font-semibold text-stone-700">Custom cards</legend>
          {#each customCards as card, index (index)}
            <div class="grid gap-2 sm:grid-cols-[1fr_0.7fr_auto]">
              <label class="sr-only" for={`custom-card-label-${index}`}>
                Card {index + 1} label
              </label>
              <input
                id={`custom-card-label-${index}`}
                bind:value={card.label}
                class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                maxlength="60"
                placeholder={`Card ${index + 1} label`}
                required
              />
              <label class="sr-only" for={`custom-card-value-${index}`}>
                Card {index + 1} numeric value (optional)
              </label>
              <input
                id={`custom-card-value-${index}`}
                bind:value={card.value}
                class="min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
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
            class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50"
            onclick={() => (customCards = [...customCards, { label: '', value: '' }])}
            type="button"
          >
            Add card
          </button>
        </fieldset>
      {/if}
    {/if}
    <button
      class="rounded-xl bg-teal-700 px-5 py-3 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
      disabled={isSubmitting}
      type="submit"
    >
      {isSubmitting
        ? 'Creating…'
        : roomKind === ROOM_KIND.PLANNING_POKER
          ? 'Create Planning Poker room'
          : 'Create room'}
    </button>
  </form>
{/snippet}

{#if presentation === 'modal'}
  <button
    class="rounded-xl bg-teal-700 px-5 py-3 font-bold text-white transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
    aria-haspopup="dialog"
    aria-controls="room-creation-dialog"
    onclick={() => dialog?.showModal()}
    type="button"
  >
    Add room
  </button>
  <dialog
    bind:this={dialog}
    id="room-creation-dialog"
    aria-labelledby="room-creation-title"
    class="m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl border-0 bg-transparent p-0 shadow-2xl backdrop:bg-stone-950/50"
  >
    <section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <div class="mb-6 flex items-start justify-between gap-4">
        <div>
          <p class="text-sm font-semibold text-teal-700">Your rooms</p>
          <h2 id="room-creation-title" class="mt-1 text-2xl font-bold">Start a conversation</h2>
        </div>
        <button
          class="rounded-xl px-3 py-1 text-xl leading-none text-stone-500 hover:bg-stone-100"
          aria-label="Close dialog"
          onclick={() => dialog?.close()}
          type="button"
        >
          ×
        </button>
      </div>
      {@render roomForm()}
    </section>
  </dialog>
{:else}
  <section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
    <div class="mb-6">
      <p class="text-sm font-semibold text-teal-700">Your rooms</p>
      <h2 class="mt-1 text-2xl font-bold">Start a conversation</h2>
    </div>
    {@render roomForm()}
  </section>
{/if}
