# Proposal

## Why

The room route currently mixes route orchestration, authentication, join behavior, shared feedback, room-kind dispatch, and regular-poll interactions in one 354-line page. A structure-only refactor will make those responsibilities easier to maintain without changing the product behavior.

## What Changes

- Keep the room route as the coordinator for room loading and top-level room-kind dispatch.
- Move reusable room components, including `PlanningPokerRoom.svelte`, to `src/components/`.
- Extract the regular-poll experience into focused reusable Svelte components.
- Place reusable room components under `src/components/`.
- Centralize shared room-role presentation/management checks and poll-result percentage calculations in reusable utilities.
- Preserve the existing join, invitation, voting, closing, planning-poker, loading, and feedback behavior.
- Add focused verification so extraction does not change selectors or observable polling behavior.

## Capabilities

### New Capabilities

- `room-page-component-architecture`: Defines the component-location and route/or component responsibility boundary for the room page refactor.

### Modified Capabilities

- None.

## Impact

- Affects `src/routes/rooms/[roomId]/+page.svelte`.
- Adds reusable components under `src/components/`, replacing use of `src/lib/components/` for room-page UI.
- Adds shared room-role and poll-result utilities under `src/lib/`.
- May adjust `src/routes/page.svelte.e2e.ts` only where an extraction changes accessible selectors.
- Does not change Convex APIs or existing poll and planning-poker behavior.
