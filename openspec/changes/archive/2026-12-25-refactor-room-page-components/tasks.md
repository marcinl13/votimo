# Tasks

## 1. Component Location

- [x] 1.1 Move `src/lib/components/PlanningPokerRoom.svelte` to `src/components/PlanningPokerRoom.svelte` and verify the planning-poker page build has no missing imports.
- [x] 1.2 Add a shared `#components/*` package import alias if needed and verify room components import consistently from `src/components/`.

## 2. Room Route Extraction

- [x] 2.1 Add `src/components/RoomJoin.svelte` and move display-name, anonymous-auth, authentication waiting, and join mutation behavior into it; verify the existing join flow still appears for an unauthenticated room.
- [x] 2.2 Add `src/components/PollRoom.svelte` and move regular-poll header, creator, poll list, voting, closing, and copy-link behavior into it; verify the route no longer contains regular-poll markup or mutations.
- [x] 2.3 Update `+page.svelte` to retain route params, auth state, room query, feedback banners, loading state, join dispatch, and planning-poker/poll component dispatch; verify `pnpm check` passes.

## 3. Behavior Verification

- [x] 3.1 Preserve existing accessible names and roles for join, poll creation, voting, closing, and copy-link controls; verify the focused Playwright polling/guest flow passes.
- [x] 3.2 Verify planning-poker room dispatch still renders the moved `PlanningPokerRoom` component and the existing planning-poker E2E flow passes.
- [x] 3.4 Add a participant-count fallback for live round synchronization and verify the planning-poker round progress remains visible during E2E polling.
- [x] 3.3 Run the repository test command appropriate to the changed scope and verify no observable room behavior or build output changed.

## 4. Shared Room Utilities

- [x] 4.1 Add typed room-role helpers in `src/lib/room-roles.ts` and use them in both room components; verify role labels and management eligibility retain current behavior.
- [x] 4.2 Add poll percentage calculation in `src/lib/poll-utils.ts`, reuse one computed percentage for each option's bar and label, and add focused tests for zero votes and rounded shares; verify the poll UI displays the same percentages.
