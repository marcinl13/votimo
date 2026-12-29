<script lang="ts">
  import type { FunctionReturnType } from 'convex/server';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import PollCard from '#features/poll/components/PollCard.svelte';

  type Poll = FunctionReturnType<typeof api.polls.listForRoom>[number];

  let {
    polls,
    canManage,
    onVote,
    onClose
  }: {
    polls: Poll[];
    canManage: boolean;
    onVote: (pollId: Id<'polls'>, optionIndex: number) => void | Promise<void>;
    onClose: (pollId: Id<'polls'>) => void | Promise<void>;
  } = $props();
</script>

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
      {#each polls as poll (poll.id)}
        <PollCard {poll} {canManage} {onVote} onClose={() => onClose(poll.id)} />
      {/each}
    </div>
  {/if}
</section>
