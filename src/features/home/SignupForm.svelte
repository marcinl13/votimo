<script lang="ts">
  import { authClient } from '#lib/auth-client.js';

  let {
    isLoading,
    onError,
    onSuccess,
    onStart,
    onFinish
  }: {
    isLoading: boolean;
    onError: (message: string) => void;
    onSuccess: (message: string) => void;
    onStart: () => void;
    onFinish: () => void;
  } = $props();

  let email = $state('');
  let password = $state('');
  let accountName = $state('');
  let isSignUp = $state(false);
  let isSubmitting = $state(false);

  async function submitAccount(event: SubmitEvent) {
    event.preventDefault();
    onError('');
    onSuccess('');
    onStart();
    isSubmitting = true;
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: accountName.trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) onError(result.error.message ?? 'Authentication failed.');
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not authenticate.');
    } finally {
      isSubmitting = false;
      onFinish();
    }
  }
</script>

<section class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
  <div class="mb-6">
    <p class="text-sm font-semibold text-teal-700">Room owners</p>
    <h2 class="mt-1 text-2xl font-bold">{isSignUp ? 'Create your account' : 'Welcome back'}</h2>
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
      disabled={isSubmitting || isLoading}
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
