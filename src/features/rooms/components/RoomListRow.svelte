<script lang="ts">
  import { resolve } from '$app/paths';
  import type { FunctionReturnType } from 'convex/server';
  import { api } from '#convex/_generated/api.js';
  import { ROOM_KIND } from '#convex/constants/roomKind.js';

  type Room = FunctionReturnType<typeof api.rooms.listMine>[number];

  let { room }: { room: Room } = $props();
</script>

<li>
  <a
    class="flex min-w-0 flex-col items-start gap-2 py-4 hover:text-teal-800 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
    href={resolve('/rooms/[roomId]', { roomId: room.id })}
    title={room.name}
  >
    <span class="block w-full min-w-0 truncate font-semibold sm:flex-1">
      {room.name}
    </span>
    <span class="flex max-w-full flex-wrap items-center gap-2 text-sm text-stone-600">
      <span
        class="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-800"
      >
        {room.kind === ROOM_KIND.PLANNING_POKER ? 'Planning Poker' : 'Polls'}
      </span>
      {#if room.closed}
        <span
          class="rounded-full border border-stone-300 bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700"
        >
          Closed
        </span>
      {:else}
        <span
          class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
        >
          Open
        </span>
      {/if}
      <span>{room.role} →</span>
    </span>
  </a>
</li>
