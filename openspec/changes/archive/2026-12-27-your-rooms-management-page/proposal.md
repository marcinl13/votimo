# Proposal

## Why

Room owners currently have to find their room list and creation form on the homepage, mixing room administration with guest joining and account entry. A dedicated rooms page gives owners a clear place to return to their rooms and start another conversation.

## What Changes

- Add an owner-only `/rooms` page for listing rooms and creating poll or Planning Poker rooms.
- Add a `Your rooms` navigation link for authenticated owner accounts that opens `/rooms`.
- Preserve room creation on the homepage and provide the same form on `/rooms` through a shared component.
- Update end-to-end coverage for the owner navigation, room list, room creation, and guest-facing access behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rooms-and-memberships`: Define an owner room directory with room creation and owner navigation.

## Impact

- `src/routes/+page.svelte`, `src/routes/rooms/+page.svelte`, `src/components/RoomCreationForm.svelte`, and `src/components/AppHeader.svelte` for shared owner creation, directory, and navigation UI.
- Shared navigation on the landing and individual room pages.
- `src/routes/page.svelte.e2e.ts` for end-to-end coverage.
- No backend API or data model changes are expected; the page can use the existing `api.rooms.listMine` query and `api.rooms.create` mutation.
