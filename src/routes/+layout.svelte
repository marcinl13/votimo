<script lang="ts">
  import './layout.css';
  import favicon from '#lib/assets/favicon.svg';
  import { createSvelteAuthClient } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { authClient } from '#lib/auth-client.js';
  import type { LayoutProps } from './$types';

  createSvelteAuthClient({ authClient });

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
