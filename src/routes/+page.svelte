<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useMutation, useQuery } from 'convex-svelte';
  import { api } from '#convex/_generated/api.js';
  import type { Id } from '#convex/_generated/dataModel.js';
  import AppHeader from '#components/AppHeader.svelte';
  import RoomCreationForm from '#components/RoomCreationForm.svelte';
  import { authClient } from '#lib/auth-client.js';

  const auth = useAuth();
  const currentUserQuery = useQuery(api.auth.getCurrentUser, () =>
    auth.isAuthenticated ? {} : 'skip'
  );
  const isOwnerAccount = $derived(
    auth.isAuthenticated && currentUserQuery.data?.isAnonymous === false
  );
  const joinRoom = useMutation(api.rooms.join);
  let roomIdInput = $state('');
  let displayName = $state('');
  let email = $state('');
  let password = $state('');
  let accountName = $state('');
  let isSignUp = $state(false);
  let isSubmitting = $state(false);
  let errorMessage = $state('');
  let successMessage = $state('');

  async function submitAccount(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
    successMessage = '';
    isSubmitting = true;
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: accountName.trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        errorMessage = result.error.message ?? 'Authentication failed.';
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not authenticate.';
    } finally {
      isSubmitting = false;
    }
  }

  async function enterRoom(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
    successMessage = '';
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
      errorMessage = error instanceof Error ? error.message : 'Could not join the room.';
    } finally {
      isSubmitting = false;
    }
  }

  async function signOut() {
    const result = await authClient.signOut();
    if (result.error) {
      errorMessage = result.error.message ?? 'Sign out failed.';
      return;
    }
    successMessage = 'You have signed out.';
  }
</script>

<svelte:head>
  <title>Votimo — Real-time room polls</title>
  <meta
    name="description"
    content="Create a room, invite people, and make decisions together with live polls."
  />
</svelte:head>

<main class="min-h-screen bg-stone-50 text-stone-950">
  <AppHeader
    {isOwnerAccount}
    isAuthenticated={auth.isAuthenticated}
    showGuestHint
    onSignOut={signOut}
  />

  <section
    class="mx-auto grid max-w-6xl gap-12 px-6 pt-10 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20"
  >
    <div class="flex flex-col justify-center">
      <p class="mb-5 text-sm font-bold tracking-[0.18em] text-teal-700 uppercase">
        Decide together
      </p>
      <h1 class="max-w-xl text-5xl leading-[1.05] font-black tracking-tight sm:text-6xl">
        Good decisions start with everyone.
      </h1>
      <p class="mt-6 max-w-lg text-lg leading-8 text-stone-600">
        Create a room, invite your people, and get a clear answer with simple live polls.
      </p>
      <div class="mt-8 flex flex-wrap gap-3 text-sm text-stone-600">
        <span class="rounded-full border border-stone-200 bg-white px-4 py-2">Live results</span>
        <span class="rounded-full border border-stone-200 bg-white px-4 py-2">Private votes</span>
        <span class="rounded-full border border-stone-200 bg-white px-4 py-2">Guest-friendly</span>
      </div>
    </div>

    <div class="space-y-5">
      {#if errorMessage}
        <p
          class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {errorMessage}
        </p>
      {/if}
      {#if successMessage}
        <p
          class="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
          role="status"
        >
          {successMessage}
        </p>
      {/if}

      {#if isOwnerAccount}
        <RoomCreationForm />
      {:else if auth.isAuthenticated}
        <section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <p class="text-sm font-semibold text-amber-700">Guest session active</p>
          <h2 class="mt-1 text-2xl font-bold">You’re ready to join</h2>
          <p class="mt-2 text-sm leading-6 text-stone-600">
            Use the room invitation below. Creating rooms requires a registered owner account.
          </p>
        </section>
      {:else}
        <section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div class="mb-6">
            <p class="text-sm font-semibold text-teal-700">Room owners</p>
            <h2 class="mt-1 text-2xl font-bold">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h2>
            <p class="mt-2 text-sm text-stone-600">Sign in to create and manage rooms.</p>
          </div>
          <form class="space-y-3" onsubmit={submitAccount}>
            {#if isSignUp}
              <label class="sr-only" for="account-name">Your name</label>
              <input
                id="account-name"
                bind:value={accountName}
                autocomplete="name"
                class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                maxlength="80"
                placeholder="Your name"
                required
              />
            {/if}
            <label class="sr-only" for="email">Email</label>
            <input
              id="email"
              bind:value={email}
              autocomplete="email"
              class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              placeholder="Email address"
              required
              type="email"
            />
            <label class="sr-only" for="password">Password</label>
            <input
              id="password"
              bind:value={password}
              autocomplete={isSignUp ? 'new-password' : 'current-password'}
              class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              minlength="8"
              placeholder="Password"
              required
              type="password"
            />
            <button
              class="w-full rounded-xl bg-teal-700 px-5 py-3 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
              disabled={isSubmitting || auth.isLoading}
              type="submit"
            >
              {isSubmitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <button
            class="mt-4 text-sm font-semibold text-teal-800 hover:underline"
            onclick={() => (isSignUp = !isSignUp)}
            type="button"
          >
            {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
        </section>
      {/if}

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
            disabled={isSubmitting || auth.isLoading}
            type="submit"
          >
            Join room
          </button>
        </form>
        <p class="mt-3 text-xs leading-5 text-stone-500">
          Guests use a private anonymous session. Your vote is recorded once per poll.
        </p>
      </section>
    </div>
  </section>
</main>
