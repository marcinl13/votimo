# Design

## Context

The landing page currently owns account entry, guest joining, owner room creation, and the `api.rooms.listMine` result. The room route has its own header. Room creation already uses `api.rooms.create` and supports polls and Planning Poker scales, so the directory can remain a client-side route change without backend or schema work.

## Goals / Non-Goals

**Goals:**

- Make `/rooms` the owner destination for listing existing rooms and creating new ones.
- Keep owner-only room data gated by registered account state and the existing `listMine` query.
- Make `Your rooms` navigation available from the landing page and an active room.
- Preserve existing poll, Planning Poker, custom scale, and guest joining behavior.

**Non-Goals:**

- Changing room ownership rules, room APIs, persistence, or invitation behavior.
- Adding a new account or guest authentication flow.

## Decisions

- Move the owner room list to `src/routes/rooms/+page.svelte` and preserve owner room creation on both the homepage and directory using a shared `src/components/RoomCreationForm.svelte`. This keeps the existing homepage workflow while making the directory a complete room management destination.
- Use `api.rooms.listMine` and `api.rooms.create` on `/rooms`; keep the same owner-account check based on the authenticated user and anonymous-session status. Do not query owner data for guests or signed-out visitors.
- After auth loading settles, redirect unauthenticated or anonymous visitors who open `/rooms` to `/`.
- Use a shared `src/components/AppHeader.svelte` on the landing, directory, and room routes. Pass owner and authentication state from each route so the component shows `Your rooms`, `Sign out`, and the guest hint in the appropriate contexts.
- Keep room creation available inline on the homepage and in a native dialog on `/rooms`, with identical poll, Planning Poker, and custom card behavior. On success, navigate to the new room.
- Display each room's kind and status in pills in the directory, with `Open` for active rooms and `Closed` for closed rooms.
- Update the Playwright E2E suite to create an owner, navigate via `Your rooms`, verify the directory, create poll and Planning Poker rooms from there, and check signed-out/guest navigation does not expose the directory. Existing collaboration tests can continue to use the room created through the new flow.

## Risks / Trade-offs

- [Auth state may briefly be unresolved on direct `/rooms` loads] → Render a loading state until authentication resolves, then redirect guests and signed-out users.
- [Moving a large form can regress Planning Poker scale options] → Preserve its current controls and add E2E coverage for standard and custom scale paths.
- [Header options could drift across routes] → Keep the shared header's optional links and compact layout props in one component, with sign-out feedback remaining owned by the homepage.
