<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useQuery } from 'convex-svelte';
  import { api } from '#convex/_generated/api.js';
  import AppHeader from '#components/AppHeader.svelte';
  import RoomCreationForm from '#features/rooms/RoomCreationForm.svelte';
  import RoomListRow from '#features/rooms/components/RoomListRow.svelte';

  const auth = useAuth();
  const currentUserQuery = useQuery(api.auth.getCurrentUser, () =>
    auth.isAuthenticated ? {} : 'skip'
  );
  const isGuest = $derived(currentUserQuery.data?.isAnonymous ?? false);
  const isOwnerAccount = $derived(
    auth.isAuthenticated && currentUserQuery.data?.isAnonymous === false
  );
  const roomsQuery = useQuery(api.rooms.listMine, () => (isOwnerAccount ? {} : 'skip'));
  const rooms = $derived(roomsQuery.data ?? []);
  $effect(() => {
    if (!auth.isLoading && (!auth.isAuthenticated || (currentUserQuery.data && isGuest))) {
      void goto(resolve('/'));
    }
  });
</script>

<svelte:head>
  <title>Your rooms — Votimo</title>
  <meta name="description" content="Manage your Votimo rooms and start a conversation." />
</svelte:head>

<main class="min-h-screen bg-stone-50 px-6 pb-20 text-stone-950">
  <AppHeader />

  {#if auth.isLoading || (auth.isAuthenticated && currentUserQuery.isLoading)}
    <div
      class="mx-auto mt-12 max-w-3xl rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-600"
    >
      Loading your rooms…
    </div>
  {:else if isOwnerAccount}
    <div class="mx-auto mt-8 max-w-6xl">
      <div class="mb-6 flex flex-wrap items-center gap-4">
        <h1 class="text-3xl font-bold">Your rooms</h1>
        <div class="ml-auto">
          <RoomCreationForm presentation="modal" />
        </div>
      </div>

      <section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        {#if roomsQuery.isLoading}
          <p class="mt-5 text-sm text-stone-500">Loading your rooms…</p>
        {:else if rooms.length > 0}
          <ul class="mt-5 divide-y divide-stone-100">
            {#each rooms as room (room.id)}
              <RoomListRow {room} />
            {/each}
          </ul>
        {:else}
          <p class="mt-5 text-sm text-stone-500">You haven’t joined or created any rooms yet.</p>
        {/if}
      </section>
    </div>
  {/if}
</main>
