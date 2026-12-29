# Proposal

## Why

The app's room UI is already separated into components, but landing, room management, and room-specific behavior still sit across general component and route folders. A feature-oriented layout will make ownership clearer while keeping the current user flows and route contracts stable.

## What Changes

- Organize landing, rooms, polls, and Planning Poker UI under `src/features/`.
- Keep shared UI in `src/components/`, shared cross-feature helpers in `src/lib/`, and route coordination in `src/routes/`.
- Update the room UI architecture requirement to reflect feature-owned component placement.
- Preserve existing URLs, visible behavior, accessible labels, and Convex contracts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-page-component-architecture`: update component placement boundaries for the feature-based layout.

## Impact

- Svelte components and route files under `src/`.
- Package import aliases in `package.json`.
- `openspec/specs/room-page-component-architecture/spec.md` through a spec delta.
- No Convex schema, query, mutation, dependency, or URL changes.
