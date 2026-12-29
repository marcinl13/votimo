# Tasks

## 1. Move page and room UI into feature folders

- [x] 1.1 Add the `#features/*` import alias, move the landing UI and owner entry flow into `src/features/home`, and verify `pnpm check` passes.
- [x] 1.2 Move room creation, joining, and room list UI into `src/features/rooms` while keeping route-level auth redirects in the routes; verify `pnpm check` passes.
- [x] 1.3 Move poll and Planning Poker room components into their respective feature folders, update imports, and verify `pnpm check` passes.

## 2. Verify behavior and architecture

- [x] 2.1 Update the room architecture spec to match feature ownership and verify `openspec validate feature-based-ui-architecture --strict` passes.
- [x] 2.2 Run `pnpm test:unit` and verify all unit tests pass.
- [x] 2.3 Run `pnpm test:e2e` and verify all existing E2E cases pass without selector or behavior regressions.
