# Proposal

## Why

Teams need a structured way to estimate user stories together without anchoring on other participants' votes. Planning Poker adds a private, simultaneous reveal workflow to Votimo's existing room-based collaboration experience.

## What Changes

- Add dedicated Planning Poker rooms using the existing room creation, guest identity, membership, and real-time interaction patterns, with revocable invitation links for secure joins.
- Let owners configure Story Points (`1, 2, 3, 5, 8, 13`), Fibonacci (`0, 1, 2, 3, 5, 8, 13, 21, 34, 55`), T-shirt Sizes (`XS, S, M, L, XL, XXL`), or a custom set of cards.
- Add moderator-controlled voting rounds with private votes, submitted-vote progress, simultaneous reveal, reset, and subsequent rounds.
- Show per-participant revealed votes and distribution statistics; let the moderator record a distinct final agreed estimate.
- Enforce membership, moderator permissions, invitation revocation, and pre-reveal vote privacy in Convex functions. Keep existing poll behavior unchanged.

## Capabilities

### New Capabilities

- `planning-poker`: Planning Poker room configuration, anonymous rounds, synchronized reveal, and estimation results.

### Modified Capabilities

- None.

## Impact

- Convex: extend room and voting data models and add authorized Planning Poker and invitation operations and queries.
- SvelteKit: add Planning Poker room creation and participation views, reusing existing room, auth, and Convex subscription patterns.
- Tests: add Convex coverage for role enforcement, vote privacy before reveal, round transitions, statistics, and final estimate handling, plus focused UI flow coverage.
- Dependencies: no new dependency expected.
