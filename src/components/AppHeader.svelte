<script lang="ts">
  import { resolve } from '$app/paths';

  let {
    isOwnerAccount = false,
    isAuthenticated = false,
    showGuestHint = false,
    compact = false,
    onSignOut
  }: {
    isOwnerAccount?: boolean;
    isAuthenticated?: boolean;
    showGuestHint?: boolean;
    compact?: boolean;
    onSignOut?: () => void;
  } = $props();
</script>

<header
  class="mx-auto flex w-full items-center justify-between py-6 {compact
    ? 'max-w-4xl px-5'
    : 'max-w-6xl px-6'}"
>
  <a class="text-xl font-black tracking-tight" href={resolve('/')}>
    votimo<span class="text-teal-600">.</span>
  </a>
  <nav class="flex items-center gap-5">
    {#if isOwnerAccount}
      <a class="text-sm font-semibold text-stone-600 hover:text-teal-800" href={resolve('/rooms')}>
        Your rooms
      </a>
    {/if}
    {#if onSignOut && isAuthenticated}
      <button class="text-sm font-semibold text-stone-600 hover:text-stone-950" onclick={onSignOut}>
        Sign out
      </button>
    {:else if showGuestHint && !isAuthenticated}
      <span class="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
        No account needed to vote
      </span>
    {:else}
      <a class="text-sm font-semibold text-stone-600 hover:text-teal-800" href={resolve('/')}>
        Home
      </a>
    {/if}
  </nav>
</header>
