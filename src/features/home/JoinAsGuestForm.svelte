<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useMutation } from 'convex-svelte';
  import { api } from '#convex/_generated/api.js';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { authClient } from '#lib/auth-client.js';

  let {
    isLoading,
    onError,
    onStart,
    onFinish
  }: {
    isLoading: boolean;
    onError: (message: string) => void;
    onStart: () => void;
    onFinish: () => void;
  } = $props();

  const auth = useAuth();
  const joinRoom = useMutation(api.rooms.join);
  let roomIdInput = $state('');
  let displayName = $state('');
  let isSubmitting = $state(false);

  async function enterRoom(event: SubmitEvent) {
    event.preventDefault();
    onError('');
    onStart();
    isSubmitting = true;
    try {
      if (!auth.isAuthenticated) {
        const result = await authClient.signIn.anonymous();
        if (result.error) throw new Error(result.error.message);
      }
      const id = await joinRoom({
        roomId: roomIdInput.trim() as Id<'rooms'>,
        displayName: displayName.trim()
      });
      await goto(resolve('/rooms/[roomId]', { roomId: id }));
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not join the room.');
    } finally {
      isSubmitting = false;
      onFinish();
    }
  }
</script>

<section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <div class="mb-5">
    <p class="text-sm font-semibold text-amber-700">Joining a room?</p>
    <h2 class="mt-1 text-xl font-bold">Jump in as a guest</h2>
  </div>
  <form class="grid gap-3 sm:grid-cols-2" onsubmit={enterRoom}>
    <label class="sr-only" for="room-id">Room ID</label>
    <input
      id="room-id"
      bind:value={roomIdInput}
      class="rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 sm:col-span-2"
      placeholder="Paste the room ID"
      required
    />
    <label class="sr-only" for="display-name">Display name</label>
    <input
      id="display-name"
      bind:value={displayName}
      class="rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      maxlength="32"
      placeholder="Your display name"
      required
    />
    <button
      class="rounded-xl border border-teal-700 px-5 py-3 font-bold text-teal-800 transition hover:bg-teal-50 disabled:opacity-60"
      disabled={isSubmitting || isLoading}
      type="submit"
    >
      {isSubmitting ? 'Joining…' : 'Join room'}
    </button>
  </form>
  <p class="mt-3 text-xs leading-5 text-stone-500">
    Guests use a private anonymous session. Your vote is recorded once per poll.
  </p>
</section>
