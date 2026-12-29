<script lang="ts">
  import type { FunctionReturnType } from 'convex/server';
  import type { api } from '#convex/_generated/api.js';
  import { ROOM_ROLE, type RoomRole } from '#convex/constants/roomRoles.js';

  type Participant = FunctionReturnType<typeof api.rooms.listParticipants>[number];

  let {
    participants,
    isLoading,
    role,
    voteStatus,
    onLeave,
    onRemove
  }: {
    participants: Participant[];
    isLoading: boolean;
    role: RoomRole;
    voteStatus: (userId: string) => string;
    onLeave: () => void | Promise<void>;
    onRemove: (userId: string) => void | Promise<void>;
  } = $props();
</script>

<section class="mt-8" aria-labelledby="participants-heading">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <p class="text-sm font-semibold text-teal-700">Room members</p>
      <h3 id="participants-heading" class="text-xl font-bold">Participants</h3>
    </div>
    {#if role !== ROOM_ROLE.OWNER}
      <button
        class="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        onclick={onLeave}
        type="button"
      >
        Leave room
      </button>
    {/if}
  </div>
  {#if isLoading}
    <p class="mt-3 text-sm text-stone-500">Loading participants…</p>
  {:else if participants.length === 0}
    <p class="mt-3 text-sm text-stone-500">No participants are available.</p>
  {:else}
    <ul class="mt-3 divide-y divide-stone-100">
      {#each participants as member (member.userId)}
        <li class="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p class="font-semibold text-stone-800">
              {member.displayName}
              {#if member.role === ROOM_ROLE.OWNER}
                <span class="ml-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">
                  Room owner
                </span>
              {/if}
            </p>
            <p class="text-sm text-stone-500">
              Vote status · {voteStatus(member.userId)}
            </p>
          </div>

          {#if (role === ROOM_ROLE.OWNER && member.role !== ROOM_ROLE.OWNER) || (role === ROOM_ROLE.MODERATOR && member.role === ROOM_ROLE.PARTICIPANT)}
            <button
              class="text-sm font-semibold text-stone-500 hover:text-red-700"
              onclick={() => onRemove(member.userId)}
              type="button"
            >
              Remove
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
