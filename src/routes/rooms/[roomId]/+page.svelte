<script lang="ts">
  import { ROOM_KIND } from '#convex/constants/roomKind.js';
  import { page } from '$app/state';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import AppHeader from '#components/AppHeader.svelte';
  import FeedbackMessage from '#components/FeedbackMessage.svelte';
  import PlanningPokerRoom from '#features/planning-poker/PlanningPokerRoom.svelte';
  import PollRoom from '#features/poll/PollRoom.svelte';
  import RoomJoin from '#features/rooms/RoomJoin.svelte';

  const auth = useAuth();
  const currentUserQuery = useQuery(api.auth.getCurrentUser, () =>
    auth.isAuthenticated ? {} : 'skip'
  );
  const isOwnerAccount = $derived(
    auth.isAuthenticated && currentUserQuery.data?.isAnonymous === false
  );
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
  <AppHeader {isOwnerAccount} compact />

  <div class="mx-auto max-w-4xl">
    {#if errorMessage}
      <FeedbackMessage message={errorMessage} variant="error" messageClass="mb-5" />
    {/if}
    {#if successMessage}
      <FeedbackMessage message={successMessage} variant="success" messageClass="mb-5" />
    {/if}

    {#if room?.kind === ROOM_KIND.PLANNING_POKER}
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
