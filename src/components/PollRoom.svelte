<script lang="ts">
  import { useMutation, useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import { canManageRoom, type RoomRole } from '#lib/room-roles.js';
  import { getPollOptionPercentage } from '#lib/poll-utils.js';

  let {
    roomId,
    roomName,
    displayName,
    role,
    onError,
    onSuccess
  }: {
    roomId: Id<'rooms'>;
    roomName: string;
    displayName: string;
    role: RoomRole;
    onError: (message: string) => void;
    onSuccess: (message: string) => void;
  } = $props();

  const pollsQuery = useQuery(api.polls.listForRoom, () => ({ roomId }));
  const createPoll = useMutation(api.polls.create);
  const vote = useMutation(api.polls.vote);
  const closePoll = useMutation(api.polls.close);

  let question = $state('');
  let options = $state(['', '']);
  let isSubmitting = $state(false);

  const polls = $derived(pollsQuery.data ?? []);
  const percentages = $derived(
    polls.map((poll) =>
      poll.options.map((_, index) => getPollOptionPercentage(poll.results, index))
    )
  );
  const canManage = $derived(canManageRoom(role));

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

  async function castVote(pollId: Id<'polls'>, optionIndex: number) {
    onError('');
    try {
      await vote({ pollId, optionIndex });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not submit your vote.');
    }
  }

  async function endPoll(pollId: Id<'polls'>) {
    onError('');
    try {
      await closePoll({ pollId });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not close the poll.');
    }
  }

  async function copyRoomLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      onSuccess('Room link copied.');
    } catch {
      onError('Could not copy the link. Copy it from your browser address bar.');
    }
  }
</script>

<section class="rounded-3xl bg-teal-900 p-7 text-white sm:p-10">
  <div class="flex flex-wrap items-start justify-between gap-5">
    <div>
      <p class="text-sm font-semibold text-teal-200">Shared room · {role}</p>
      <h1 class="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{roomName}</h1>
      <p class="mt-3 text-teal-100">Welcome, {displayName}. Cast one vote per poll.</p>
    </div>
    <button
      class="rounded-xl border border-teal-500 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
      onclick={copyRoomLink}
      type="button"
    >
      Copy room link
    </button>
  </div>
</section>

{#if canManage}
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
{/if}

<section class="mt-9">
  <div class="mb-4 flex items-end justify-between">
    <div>
      <p class="text-sm font-semibold text-teal-700">Room activity</p>
      <h2 class="text-2xl font-bold">Live polls</h2>
    </div>
  </div>
  {#if polls.length === 0}
    <div
      class="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600"
    >
      No polls yet. {canManage
        ? 'Create one to get started.'
        : 'The room owner can start one anytime.'}
    </div>
  {:else}
    <div class="space-y-4">
      {#each polls as poll, pollIndex (poll.id)}
        <article class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <h3 class="text-xl font-bold">{poll.question}</h3>
            <span
              class="rounded-full px-3 py-1 text-xs font-bold {poll.status === 'open'
                ? 'bg-teal-50 text-teal-800'
                : 'bg-stone-100 text-stone-600'}"
            >
              {poll.status}
            </span>
          </div>
          <div class="mt-5 space-y-3">
            {#each poll.options as option, index (option)}
              <div class="relative overflow-hidden rounded-xl border border-stone-200">
                <div
                  class="absolute inset-y-0 left-0 bg-teal-50 transition-all"
                  style={`width: ${percentages[pollIndex]?.[index] ?? 0}%`}
                ></div>
                <div class="relative flex items-center justify-between gap-4 px-4 py-3">
                  <span class="font-medium">{option}</span>
                  <span class="shrink-0 text-sm text-stone-600">
                    {poll.results[index] ?? 0} · {percentages[pollIndex]?.[index] ?? 0}%
                  </span>
                </div>
              </div>
              {#if poll.status === 'open' && !poll.hasVoted}
                <button
                  class="mt-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-teal-100 hover:text-teal-900"
                  onclick={() => castVote(poll.id, index)}
                  type="button"
                >
                  Vote for {option}
                </button>
              {/if}
            {/each}
          </div>
          <div
            class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-sm text-stone-500"
          >
            <p>
              {poll.hasVoted
                ? 'Your vote is in.'
                : poll.status === 'closed'
                  ? 'Voting is closed.'
                  : 'Your choice stays private.'}
            </p>
            {#if canManage && poll.status === 'open'}
              <button
                class="font-semibold text-stone-600 hover:text-red-700"
                onclick={() => endPoll(poll.id)}
                type="button"
              >
                Close poll
              </button>
            {/if}
          </div>
        </article>
      {/each}
    </div>
  {/if}
</section>
