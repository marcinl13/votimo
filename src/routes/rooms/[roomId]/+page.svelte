<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { useAuth } from '@mmailaender/convex-better-auth-svelte/svelte';
  import { useMutation, useQuery } from 'convex-svelte';
  import type { Id } from '#convex/_generated/dataModel.js';
  import { api } from '#convex/_generated/api.js';
  import { authClient } from '#lib/auth-client.js';
  import PlanningPokerRoom from '#lib/components/PlanningPokerRoom.svelte';

  const auth = useAuth();
  const roomId = $derived(page.params.roomId as Id<'rooms'>);
  const invitationId = $derived.by(() => {
    const id = page.url.searchParams.get('invite');
    return id ? (id as Id<'roomInvitations'>) : undefined;
  });
  const roomQuery = useQuery(api.rooms.get, () => (auth.isAuthenticated ? { roomId } : 'skip'));
  const pollsQuery = useQuery(api.polls.listForRoom, () =>
    auth.isAuthenticated && roomQuery.data && roomQuery.data.kind !== 'planningPoker'
      ? { roomId }
      : 'skip'
  );
  const joinRoom = useMutation(api.rooms.join);
  const createPoll = useMutation(api.polls.create);
  const vote = useMutation(api.polls.vote);
  const closePoll = useMutation(api.polls.close);

  let displayName = $state('');
  let question = $state('');
  let options = $state(['', '']);
  let isSubmitting = $state(false);
  let errorMessage = $state('');
  let successMessage = $state('');

  const room = $derived(roomQuery.data);
  const polls = $derived(pollsQuery.data ?? []);
  const canManage = $derived(room?.role === 'owner' || room?.role === 'moderator');

  async function waitForAuthentication() {
    const deadline = Date.now() + 10_000;
    while (!auth.isAuthenticated && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 50));
    }
    if (!auth.isAuthenticated) {
      throw new Error('Could not confirm your session. Please try again.');
    }
  }

  function getPercentage(results: number[], optionIndex: number) {
    const total = results.reduce((sum, votes) => sum + votes, 0);
    return total === 0 ? 0 : Math.round(((results[optionIndex] ?? 0) / total) * 100);
  }

  async function enterRoom(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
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
      errorMessage = error instanceof Error ? error.message : 'Could not join this room.';
    } finally {
      isSubmitting = false;
    }
  }

  async function makePoll(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = '';
    successMessage = '';
    isSubmitting = true;
    try {
      await createPoll({ roomId, question, options });
      question = '';
      options = ['', ''];
      successMessage = 'Poll created. Everyone in the room can vote now.';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not create the poll.';
    } finally {
      isSubmitting = false;
    }
  }

  async function castVote(pollId: Id<'polls'>, optionIndex: number) {
    errorMessage = '';
    try {
      await vote({ pollId, optionIndex });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not submit your vote.';
    }
  }

  async function endPoll(pollId: Id<'polls'>) {
    errorMessage = '';
    try {
      await closePoll({ pollId });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Could not close the poll.';
    }
  }

  async function copyRoomLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      successMessage = 'Room link copied.';
    } catch {
      errorMessage = 'Could not copy the link. Copy it from your browser address bar.';
    }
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
      <section class="rounded-3xl bg-teal-900 p-7 text-white sm:p-10">
        <div class="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p class="text-sm font-semibold text-teal-200">Shared room · {room.role}</p>
            <h1 class="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{room.name}</h1>
            <p class="mt-3 text-teal-100">Welcome, {room.displayName}. Cast one vote per poll.</p>
          </div>
          <button
            class="rounded-xl border border-teal-500 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
            onclick={copyRoomLink}
            type="button"
          >
            Copy room link
          </button>
        </div>
      </section>

      {#if canManage}
        <section class="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <p class="text-sm font-semibold text-teal-700">Room owner tools</p>
          <h2 class="mt-1 text-xl font-bold">Ask the group</h2>
          <form class="mt-5 space-y-3" onsubmit={makePoll}>
            <label class="sr-only" for="poll-question">Poll question</label>
            <input
              id="poll-question"
              bind:value={question}
              class="w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              maxlength="240"
              placeholder="What should we decide?"
              required
            />
            {#each options as option, index (index)}
              <div class="flex gap-2">
                <label class="sr-only" for={`option-${index}`}>Option {index + 1}</label>
                <input
                  id={`option-${index}`}
                  bind:value={options[index]}
                  class="min-w-0 flex-1 rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  maxlength="100"
                  placeholder={`Option ${index + 1}`}
                  required
                />
                {#if options.length > 2}
                  <button
                    class="rounded-xl px-3 text-stone-500 hover:bg-stone-100"
                    onclick={() =>
                      (options = options.filter((_, optionIndex) => optionIndex !== index))}
                    type="button"
                    aria-label={`Remove option ${index + 1}: ${option || 'empty option'}`}
                  >
                    ×
                  </button>
                {/if}
              </div>
            {/each}
            <div class="flex flex-wrap gap-3 pt-1">
              {#if options.length < 10}
                <button
                  class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50"
                  onclick={() => (options = [...options, ''])}
                  type="button"
                >
                  Add option
                </button>
              {/if}
              <button
                class="rounded-xl bg-teal-700 px-5 py-2.5 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                Open poll
              </button>
            </div>
          </form>
        </section>
      {/if}

      <section class="mt-9">
        <div class="mb-4 flex items-end justify-between">
          <div>
            <p class="text-sm font-semibold text-teal-700">Room activity</p>
            <h2 class="text-2xl font-bold">Live polls</h2>
          </div>
        </div>
        {#if polls.length === 0}
          <div
            class="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600"
          >
            No polls yet. {canManage
              ? 'Create one to get started.'
              : 'The room owner can start one anytime.'}
          </div>
        {:else}
          <div class="space-y-4">
            {#each polls as poll (poll.id)}
              <article class="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <h3 class="text-xl font-bold">{poll.question}</h3>
                  <span
                    class="rounded-full px-3 py-1 text-xs font-bold {poll.status === 'open'
                      ? 'bg-teal-50 text-teal-800'
                      : 'bg-stone-100 text-stone-600'}"
                  >
                    {poll.status}
                  </span>
                </div>
                <div class="mt-5 space-y-3">
                  {#each poll.options as option, index (option)}
                    <div class="relative overflow-hidden rounded-xl border border-stone-200">
                      <div
                        class="absolute inset-y-0 left-0 bg-teal-50 transition-all"
                        style={`width: ${getPercentage(poll.results, index)}%`}
                      ></div>
                      <div class="relative flex items-center justify-between gap-4 px-4 py-3">
                        <span class="font-medium">{option}</span>
                        <span class="shrink-0 text-sm text-stone-600">
                          {poll.results[index] ?? 0} · {getPercentage(poll.results, index)}%
                        </span>
                      </div>
                    </div>
                    {#if poll.status === 'open' && !poll.hasVoted}
                      <button
                        class="mt-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-teal-100 hover:text-teal-900"
                        onclick={() => castVote(poll.id, index)}
                        type="button"
                      >
                        Vote for {option}
                      </button>
                    {/if}
                  {/each}
                </div>
                <div
                  class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-sm text-stone-500"
                >
                  <p>
                    {poll.hasVoted
                      ? 'Your vote is in.'
                      : poll.status === 'closed'
                        ? 'Voting is closed.'
                        : 'Your choice stays private.'}
                  </p>
                  {#if canManage && poll.status === 'open'}
                    <button
                      class="font-semibold text-stone-600 hover:text-red-700"
                      onclick={() => endPoll(poll.id)}
                      type="button"
                    >
                      Close poll
                    </button>
                  {/if}
                </div>
              </article>
            {/each}
          </div>
        {/if}
      </section>
    {:else if roomQuery.isLoading || auth.isLoading}
      <div class="rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-600">
        Loading room…
      </div>
    {:else}
      <section
        class="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9"
      >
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
    {/if}
  </div>
</main>
