<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import PlanningPokerRoom from '#components/PlanningPokerRoom.svelte';
  import PollRoom from '#components/PollRoom.svelte';
  import RoomJoin from '#components/RoomJoin.svelte';

  const auth = useAuth();
  const roomId = $derived(page.params.roomId as Id<'rooms'>);
  const invitationId = $derived.by(() => {
    const id = page.url.searchParams.get('invite');
    return id ? (id as Id<'roomInvitations'>) : undefined;
  });
  const roomQuery = useQuery(api.rooms.get, () => (auth.isAuthenticated ? { roomId } : 'skip'));

  let errorMessage = $state('');
  let successMessage = $state('');

  const room = $derived(roomQuery.data);

  function setError(message: string) {
    errorMessage = message;
  }

  function setSuccess(message: string) {
    successMessage = message;
  }
</script>

<svelte:head>
  <title>{room ? `${room.name} — Votimo` : 'Room — Votimo'}</title>
</svelte:head>

<main class="min-h-screen bg-stone-50 px-5 pb-16 text-stone-950">
  <header class="mx-auto flex max-w-4xl items-center justify-between py-6">
    <a class="text-xl font-black tracking-tight" href={resolve('/')}>
      votimo<span class="text-teal-600">.</span>
    </a>
    <a class="text-sm font-semibold text-stone-600 hover:text-teal-800" href={resolve('/')}>
      Back to rooms
    </a>
  </header>

  <div class="mx-auto max-w-4xl">
    {#if errorMessage}
      <p
        class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        role="alert"
      >
        {errorMessage}
      </p>
    {/if}
    {#if successMessage}
      <p
        class="mb-5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
        role="status"
      >
        {successMessage}
      </p>
    {/if}

    {#if room?.kind === 'planningPoker'}
      <PlanningPokerRoom
        {roomId}
        roomName={room.name}
        displayName={room.displayName}
        role={room.role}
        votingScale={room.votingScale}
        closed={room.closed}
      />
    {:else if room}
      <PollRoom
        {roomId}
        roomName={room.name}
        displayName={room.displayName}
        role={room.role}
        onError={setError}
        onSuccess={setSuccess}
      />
    {:else if roomQuery.isLoading || auth.isLoading}
      <div class="rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-600">
        Loading room…
      </div>
    {:else}
      <RoomJoin {roomId} {invitationId} onError={setError} />
    {/if}
  </div>
</main>
