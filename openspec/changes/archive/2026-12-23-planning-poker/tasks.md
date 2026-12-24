# Tasks

## 1. Shared Room Foundation

- [x] 1.1 Extend the room model and create flow with an optional Planning Poker kind and validated initial scale, preserving legacy rooms as poll rooms; verify existing room creation tests and new kind/scale cases pass.
- [x] 1.2 Add authorized participant listing, leave, removal, close, and delete operations plus revocable room invitations; verify tests cover owner-only actions, revoked-link joins, member access revocation, and non-member denial.

## 2. Planning Poker Backend

- [x] 2.1 Add scale validation and round lifecycle operations for starting, resetting, and advancing rounds, with a deck snapshot and no more than one active round per room; verify tests cover built-in/custom cards, authorization, and active-round restrictions.
- [x] 2.2 Implement per-member vote submission, replacement, withdrawal, and reveal; shape pre-reveal queries to expose progress but no other member's card to either participants or moderators, then verify privacy and transition tests.
- [x] 2.3 Implement revealed vote distributions, ranges, applicable numeric average/median, and moderator-selected final estimates; verify numeric, non-numeric, empty-vote, and permission test cases.

## 3. Planning Poker Experience

- [x] 3.1 Add the room-kind choice and scale configuration to the existing creation flow, plus the Poker room route/view and revocable invitation link; verify the owner creation and guest join flows work without changing the existing poll route.
- [x] 3.2 Add the participant list and role labels, moderator controls, card selection/progress, reveal/reset states, and results/final-estimate UI with responsive and accessible interactions; verify focused UI or end-to-end coverage for waiting, voting, reveal, and subsequent rounds.
- [x] 3.3 Update the README with Planning Poker creation, invitation, round, and privacy behavior; verify the documented flow matches the implemented UI.

## 4. Integration Verification

- [x] 4.1 Run the unit suite, Svelte/type checks, and production build; verify existing poll authorization, voting, and result behavior remains unchanged.
