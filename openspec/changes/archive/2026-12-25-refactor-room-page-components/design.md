# Design

## Context

The room route currently owns room queries, authentication waiting, join submission, poll mutations, feedback state, and markup for both regular-poll and planning-poker rooms. Planning Poker already has a dedicated component, but it remains below `src/lib/components/` while the regular-poll experience has no equivalent component boundary.

See `proposal.md` for motivation and `../specs/room-page-component-architecture/spec.md` for the architectural contract.

## Goals / Non-Goals

**Goals:**

- Reduce the route to room-level coordination and top-level dispatch.
- Give regular-poll room behavior a focused component under `src/components/`.
- Move existing reusable room components to `src/components/`.
- Preserve room URL, authentication, join, poll, planning-poker, loading, and feedback behavior.
- Preserve existing labels and accessible roles used by current Playwright coverage.

**Non-Goals:**

- Change poll settings or add the newer poll lifecycle features.
- Change the Convex query or mutation contracts.
- Rebuild the visual design or responsive layout.
- Replace planning-poker behavior with regular-poll behavior or vice versa.

## Decisions

1. The route remains the owner of route params, auth state, `rooms.get`, and top-level room-kind dispatch.
   - It should render only loading, join, `PlanningPokerRoom`, or `PollRoom` states.
   - The route continues to own shared success/error feedback so existing alerts remain at the top of the page.

2. Create `src/components/PollRoom.svelte` for the regular-poll experience.
   - It receives `roomId`, room metadata, and role-derived management state.
   - It owns the polls query, poll creator state, poll submission, voting, closing, and room-link copy behavior.
   - Route-provided callbacks communicate success and error feedback to the shared page banner.

3. Create `src/components/RoomJoin.svelte` for invitation joining.
   - It owns display-name state, anonymous sign-in, authentication waiting, and the join mutation.
   - It reports success or error through callbacks to the route.
   - The route retains the choice of whether to render the join state.

4. Move `PlanningPokerRoom.svelte` into `src/components/` and update imports.
   - Add a `#components/*` package import alias if needed for consistent imports.
   - No planning-poker props or behavior should change.

5. Use one `PollRoom` component instead of introducing separate creator/list components in the first extraction.
   - This avoids speculative component boundaries while still removing the large regular-poll block from the route.
   - Poll creator/list markup may be split later when an independent implementation need is clear.

6. Centralize shared room-role behavior in `src/lib/room-roles.ts`.
   - Export the `RoomRole` type, `roleName(role)` label mapping, and `canManageRoom(role)` predicate.
   - Use the same helpers in `PlanningPokerRoom` and `PollRoom` to keep displayed labels and manager visibility aligned.
   - Keep the helpers independent of Svelte components so they can be tested directly.

7. Centralize poll percentage math in `src/lib/poll-utils.ts`.
   - Export one helper that returns the nearest whole-number percentage for an option, returning zero when the total vote count is zero.
   - Compute the percentage once for each option row and reuse it for both the result bar width and displayed text.
   - Add focused unit coverage for no votes and a non-even vote distribution.

## Risks / Trade-offs

- **Callbacks can spread feedback responsibility across components** -> Use only two route callbacks for success and error, with components retaining no duplicate global feedback state.
- **Moving a component can miss imports or tests** -> Update every known import and verify the route build and Playwright selectors.
- **A single PollRoom component may remain large** -> Keep it cohesive around one room kind and split markup only through a demonstrated follow-up need.
- **Shared helpers can drift from displayed behavior** -> Cover role mapping, manager eligibility, and percentage edge cases with focused tests, then verify both room components use the helpers.

## Migration Plan

- Move the planning-poker component to `src/components/` and update its import.
- Add the room join and regular-poll components under `src/components/`.
- Add shared role and poll-percentage helpers under `src/lib/`, with focused unit tests.
- Replace corresponding route markup and logic.
- Run Svelte checks and the focused Playwright polling/guest flow.
- Roll back by reverting the refactor commits if behavior or build verification fails; no data migration or Convex deployment is needed.
