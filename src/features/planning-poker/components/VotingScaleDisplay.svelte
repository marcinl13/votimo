<script lang="ts">
  import { VOTING_SCALE_TYPE } from '#convex/constants/votingScale.js';
  import type { VotingScale } from '#convex/lib/planningPoker.js';

  let { votingScale }: { votingScale?: VotingScale } = $props();

  let translations = $derived({
    [VOTING_SCALE_TYPE.STORY_POINTS]: 'Story Points',
    [VOTING_SCALE_TYPE.FIBONACCI]: 'Fibonacci',
    [VOTING_SCALE_TYPE.T_SHIRT]: 'T-shirt Sizes',
    [VOTING_SCALE_TYPE.POWERS_OF_2]: 'Powers of 2',
    [VOTING_SCALE_TYPE.PRIORITY]: 'Priority',
    [VOTING_SCALE_TYPE.EFFORT]: 'Effort',
    [VOTING_SCALE_TYPE.LINEAR]: 'Linear',
    [VOTING_SCALE_TYPE.CUSTOM]: 'Custom'
  });
</script>

{#if votingScale}
  <div class="mt-6">
    <p class="text-sm font-semibold text-stone-700">
      Voting scale: {translations[votingScale.type]}
    </p>

    <ul class="mt-3 flex flex-wrap gap-2" aria-label="Available voting cards">
      {#each votingScale.cards as card (card.label)}
        <li class="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-bold">
          {card.label}
        </li>
      {/each}
    </ul>
  </div>
{/if}
