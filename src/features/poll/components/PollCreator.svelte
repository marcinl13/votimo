<script lang="ts">
  import { useMutation } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';

  let {
    roomId,
    onError,
    onSuccess
  }: {
    roomId: Id<'rooms'>;
    onError: (message: string) => void;
    onSuccess: (message: string) => void;
  } = $props();

  const createPoll = useMutation(api.polls.create);
  let question = $state('');
  let options = $state(['', '']);
  let isSubmitting = $state(false);

  async function makePoll(event: SubmitEvent) {
    event.preventDefault();
    onError('');
    onSuccess('');
    isSubmitting = true;
    try {
      await createPoll({ roomId, question, options });
      question = '';
      options = ['', ''];
      onSuccess('Poll created. Everyone in the room can vote now.');
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not create the poll.');
    } finally {
      isSubmitting = false;
    }
  }
</script>

<section class="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <p class="text-sm font-semibold text-teal-700">Room owner tools</p>
  <h2 class="mt-1 text-xl font-bold">Ask the group</h2>
  <form class="mt-5 space-y-3" onsubmit={makePoll}>
    <label class="sr-only" for="poll-question">Poll question</label>
    <input
      id="poll-question"
      bind:value={question}
      class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      maxlength="240"
      placeholder="What should we decide?"
      required
    />
    {#each options as option, index (index)}
      <div class="flex gap-2">
        <label class="sr-only" for={`option-${index}`}>Option {index + 1}</label>
        <input
          id={`option-${index}`}
          bind:value={options[index]}
          class="min-w-0 flex-1 rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          maxlength="100"
          placeholder={`Option ${index + 1}`}
          required
        />
        {#if options.length > 2}
          <button
            class="rounded-xl px-3 text-stone-500 hover:bg-stone-100"
            onclick={() => (options = options.filter((_, optionIndex) => optionIndex !== index))}
            type="button"
            aria-label={`Remove option ${index + 1}: ${option || 'empty option'}`}
          >
            ×
          </button>
        {/if}
      </div>
    {/each}
    <div class="flex flex-wrap gap-3 pt-1">
      {#if options.length < 10}
        <button
          class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50"
          onclick={() => (options = [...options, ''])}
          type="button"
        >
          Add option
        </button>
      {/if}
      <button
        class="rounded-xl bg-teal-700 px-5 py-2.5 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        Open poll
      </button>
    </div>
  </form>
</section>
