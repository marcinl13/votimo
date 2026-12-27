# Tasks

## 1. Owner rooms route

- [x] 1.1 Add `src/routes/rooms/+page.svelte` with auth-loading handling, redirect signed-out and anonymous sessions to `/`, and load the registered owner's rooms with `api.rooms.listMine`; verify the route compiles and signed-out redirection passes in Playwright.
- [x] 1.2 Move the room list to `/rooms` and share the room creation form between the landing page and `/rooms`, using inline presentation on the homepage and a modal trigger on `/rooms`; preserve poll, Planning Poker, custom scale, and room navigation behavior, with kind and open/closed status pills; verify the routes compile with `svelte-check`.
- [x] 1.3 Add E2E coverage for owner room listing and creating a poll and Planning Poker room from `/rooms`; include assertions for room kind pills, the closed status pill, created room pages, and room list contents.

## 2. Owner navigation and landing page

- [x] 2.1 Add the reusable `AppHeader` component to the landing, directory, and room routes; show `Your rooms` to registered owners and preserve each route's sign-out/home behavior; verify the routes compile with the owner identity check.
- [x] 2.2 Remove the owner room list from the homepage while retaining owner room creation, account entry, and guest joining; verify the homepage compiles and the owner creation form is present.
- [x] 2.3 Add E2E coverage for signed-out and anonymous users opening `/rooms`; verify the signed-out redirect test passes and the anonymous redirect assertion is covered in the guest flow test.

## 3. Integration verification

- [x] 3.1 Run the configured Playwright E2E suite and resolve failures; verify the full owner creation, guest collaboration, and room access scenarios pass.
