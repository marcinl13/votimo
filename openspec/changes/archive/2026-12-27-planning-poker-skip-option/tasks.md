# Tasks

## 1. Vote Data Model

- [x] 1.1 Add optional skip state to Planning Poker votes while retaining compatibility with existing card-index rows, and verify schema validation passes.
- [x] 1.2 Implement a membership- and active-round-checked `skipVote` mutation that creates or replaces a user's submitted vote, then verifies covered and revealed behavior with focused tests.
- [x] 1.3 Update vote change and withdrawal behavior so card, Skip, and no-vote states remain mutually replaceable before reveal, and verify with existing and new mutation tests.

## 2. Round Queries and Results

- [x] 2.1 Update active round queries to expose the current user's Skip state without exposing other members' values, and verify privacy tests.
- [x] 2.2 Update revealed vote results to identify skipped voters and filter them from distributions and estimate statistics, and verify numeric and non-numeric cases.

## 3. Planning Poker UI

- [x] 3.1 Add a **Skip** action to the active-round card area and keep submitted progress accurate, and verify the UI interaction with component or end-to-end coverage.
- [x] 3.2 Display skipped submissions distinctly after reveal and clarify that they are excluded from estimate statistics, and verify revealed-result rendering.
- [x] 3.3 Run the targeted Planning Poker test suite and project validation commands, and document passing verification in the task completion (verified: `pnpm run test:unit` (31 tests), `pnpm run check`, `pnpm run lint`, focused Planning Poker Playwright test, and strict OpenSpec validation).

## Workflow follow-up

- Archive the change after implementation and project review are complete.
