# Design

## Context

See proposal.md for motivation. Existing routes coordinate some authentication and room loading while product UI is split between route files and `src/components/`. The public routes and Convex contracts must remain stable.

## Goals / Non-Goals

**Goals:**

- Give home, rooms, polls, and Planning Poker explicit feature ownership.
- Keep route files focused on route-level authentication, parameters, loading, and dispatch.
- Preserve existing user-visible behavior and E2E selectors.

**Non-Goals:**

- Create an auth feature in this pass.
- Change authentication policy, room behavior, Convex APIs, or URLs.
- Split feature components into smaller pieces without a demonstrated need.

## Decisions

1. Use `src/features/home`, `src/features/rooms`, `src/features/poll`, and `src/features/planning-poker` as the top-level feature boundaries. These align with current user-facing flows and room kinds.
2. Keep `AppHeader` in `src/components/` because it is shared by the home, rooms, and room pages. Keep the auth client and existing cross-feature pure helpers in `src/lib/`.
3. Keep route-level auth redirects and room route dispatch in `src/routes/`. Move the corresponding page UI and feature behavior to feature components.
4. Add `#features/*` to package imports and use it for feature component imports. Do not change runtime behavior to introduce the alias.
5. Keep `PollRoom` and `PlanningPokerRoom` cohesive as the first feature boundary. Further decomposition can follow a concrete need.

## Risks / Trade-offs

- Moving Svelte components can break imports or reactive behavior → update imports together and run Svelte checks, unit tests, and the full E2E suite.
- Feature components may grow large → preserve current cohesive component boundaries and defer speculative decomposition.
- The architecture spec can drift from implementation → update its existing placement requirement and validate the OpenSpec change.

## Migration Plan

Move components and page UI into feature folders, update route imports and the feature alias, then run all configured checks and E2E coverage. No data migration or backend deployment is required. Roll back by reverting the refactor commit if checks reveal a behavior regression.
