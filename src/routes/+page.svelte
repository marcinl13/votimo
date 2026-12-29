<script lang="ts">
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useQuery } from 'convex-svelte';
  import { api } from '#convex/_generated/api.js';
  import AppHeader from '#components/AppHeader.svelte';
  import FeedbackMessage from '#components/FeedbackMessage.svelte';
  import JoinAsGuestForm from '#features/home/JoinAsGuestForm.svelte';
  import SignupForm from '#features/home/SignupForm.svelte';
  import RoomCreationForm from '#features/rooms/RoomCreationForm.svelte';
  import { authClient } from '#lib/auth-client.js';

  const auth = useAuth();
  const currentUserQuery = useQuery(api.auth.getCurrentUser, () =>
    auth.isAuthenticated ? {} : 'skip'
  );
  const isOwnerAccount = $derived(
    auth.isAuthenticated && currentUserQuery.data?.isAnonymous === false
  );

  let isSubmitting = $state(false);
  let errorMessage = $state('');
  let successMessage = $state('');

  function setError(message: string) {
    errorMessage = message;
  }

  function setSuccess(message: string) {
    successMessage = message;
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
        <FeedbackMessage message={errorMessage} variant="error" />
      {/if}
      {#if successMessage}
        <FeedbackMessage message={successMessage} variant="success" />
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
        <SignupForm
          isLoading={auth.isLoading || isSubmitting}
          onError={setError}
          onSuccess={setSuccess}
          onStart={() => (isSubmitting = true)}
          onFinish={() => (isSubmitting = false)}
        />
      {/if}

      <JoinAsGuestForm
        isLoading={auth.isLoading || isSubmitting}
        onError={setError}
        onStart={() => (isSubmitting = true)}
        onFinish={() => (isSubmitting = false)}
      />
    </div>
  </section>
</main>
