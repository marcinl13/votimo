# Proposal

## Why

Planning Poker currently offers Story Points, Fibonacci, T-shirt Sizes, and Custom scales. Teams that estimate with powers of two, priority labels, effort labels, or a full 1–10 range must build those scales manually, which adds setup work and risks inconsistent card ordering.

## What Changes

- Add built-in Powers of 2, Priority, Effort, and Linear voting scales with their specified ordered card values.
- Make the scales available during room creation and later owner configuration, and keep the selected order consistent for all room members.
- Cover each new scale in the existing scale validation and voting test paths.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-poker`: Expand the built-in voting scale choices and define their ordered cards.

## Impact

The change affects the shared voting scale type constants and validators, scale resolution, room creation and configuration controls, scale labels, and Planning Poker unit and E2E tests. Priority and Effort cards are non-numeric and use the existing non-numeric result behavior; Powers of 2 and Linear cards retain numeric values and numeric statistics.
