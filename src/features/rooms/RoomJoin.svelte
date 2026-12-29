<script lang="ts">
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useMutation } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import { authClient } from '#lib/auth-client.js';

  let {
    roomId,
    invitationId,
    onError
  }: {
    roomId: Id<'rooms'>;
    invitationId?: Id<'roomInvitations'>;
    onError: (message: string) => void;
  } = $props();

  const auth = useAuth();
  const joinRoom = useMutation(api.rooms.join);

  let displayName = $state('');
  let isSubmitting = $state(false);

  async function waitForAuthentication() {
    const deadline = Date.now() + 10_000;
    while (!auth.isAuthenticated && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 50));
    }
    if (!auth.isAuthenticated) {
      throw new Error('Could not confirm your session. Please try again.');
    }
  }

  async function enterRoom(event: SubmitEvent) {
    event.preventDefault();
    onError('');
    isSubmitting = true;
    try {
      if (!auth.isAuthenticated) {
        const result = await authClient.signIn.anonymous();
        if (result.error) throw new Error(result.error.message);
        await waitForAuthentication();
      }
      await joinRoom({
        roomId,
        displayName: displayName.trim(),
        ...(invitationId ? { invitationId } : {})
      });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not join this room.');
    } finally {
      isSubmitting = false;
    }
  }
</script>

<section class="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
  <p class="text-sm font-semibold text-amber-700">You have an invitation</p>
  <h1 class="mt-2 text-3xl font-black tracking-tight">Join this room</h1>
  <p class="mt-3 text-stone-600">
    Choose a display name to join. You can participate without creating an account.
  </p>
  <form class="mt-6 space-y-3" onsubmit={enterRoom}>
    <label class="sr-only" for="display-name">Display name</label>
    <input
      id="display-name"
      bind:value={displayName}
      class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      maxlength="32"
      placeholder="Your display name"
      required
    />
    <button
      class="w-full rounded-xl bg-teal-700 px-5 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-60"
      disabled={isSubmitting || auth.isLoading}
      type="submit"
    >
      {isSubmitting ? 'Joining…' : 'Join as guest'}
    </button>
  </form>
</section>
