<script lang="ts">
  import { useMutation, useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';
  import PollCreator from '#features/poll/components/PollCreator.svelte';
  import PollList from '#features/poll/components/PollList.svelte';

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
  const vote = useMutation(api.polls.vote);
  const closePoll = useMutation(api.polls.close);

  const polls = $derived(pollsQuery.data ?? []);
  const canManage = $derived(role === ROOM_ROLE.OWNER || role === ROOM_ROLE.MODERATOR);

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
  <PollCreator {roomId} {onError} {onSuccess} />
{/if}

<PollList {polls} {canManage} onVote={castVote} onClose={endPoll} />
