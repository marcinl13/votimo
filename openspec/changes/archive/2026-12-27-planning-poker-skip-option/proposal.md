# Proposal

## Why

Participants sometimes cannot provide a useful estimate, but the current card-only flow gives them no explicit way to communicate uncertainty. A skip option lets them participate in progress tracking without treating uncertainty as a numeric or configured-card estimate.

## What Changes

- Add a **Skip** action to active Planning Poker rounds.
- Count a skipped participant as submitted while keeping the skip value hidden until reveal.
- Allow participants to switch between a card, Skip, and withdrawal until the round is revealed.
- Reveal skipped submissions explicitly and exclude them from vote distributions and estimate statistics.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `planning-poker`: Adds skip submission behavior, revealed skip visibility, and skip handling in round results.

## Impact

- Planning Poker vote mutations and round queries.
- Planning Poker vote storage and revealed result shape.
- Active-round UI, submitted progress, and revealed result presentation.
