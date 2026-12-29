<script lang="ts">
  import { POLL_STATUS } from '#convex/constants/pollStatus.js';
  import type { FunctionReturnType } from 'convex/server';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import { getPollOptionPercentage } from '#features/poll/poll-utils.js';

  type Poll = FunctionReturnType<typeof api.polls.listForRoom>[number];

  let {
    poll,
    canManage,
    onVote,
    onClose
  }: {
    poll: Poll;
    canManage: boolean;
    onVote: (pollId: Id<'polls'>, optionIndex: number) => void | Promise<void>;
    onClose: () => void | Promise<void>;
  } = $props();

  const percentages = $derived(
    poll.options.map((_, index) => getPollOptionPercentage(poll.results, index))
  );
</script>

<article class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <h3 class="text-xl font-bold">{poll.question}</h3>
    <span
      class="rounded-full px-3 py-1 text-xs font-bold {poll.status === POLL_STATUS.OPEN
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
          style={`width: ${percentages[index] ?? 0}%`}
        ></div>
        <div class="relative flex items-center justify-between gap-4 px-4 py-3">
          <span class="font-medium">{option}</span>
          <span class="shrink-0 text-sm text-stone-600">
            {poll.results[index] ?? 0} · {percentages[index] ?? 0}%
          </span>
        </div>
      </div>
      {#if poll.status === POLL_STATUS.OPEN && !poll.hasVoted}
        <button
          class="mt-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-teal-100 hover:text-teal-900"
          onclick={() => onVote(poll.id, index)}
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
        : poll.status === POLL_STATUS.CLOSED
          ? 'Voting is closed.'
          : 'Your choice stays private.'}
    </p>
    {#if canManage && poll.status === POLL_STATUS.OPEN}
      <button
        class="font-semibold text-stone-600 hover:text-red-700"
        onclick={onClose}
        type="button"
      >
        Close poll
      </button>
    {/if}
  </div>
</article>
