# Design

## Context

Planning Poker currently stores one vote per round and user as a required `cardIndex`. Active-round queries expose only submission progress and the user's own card index; revealed queries expose all card votes and summaries. The Skip feature needs to preserve the same one-vote-per-member and privacy rules while representing an abstention-like choice that is distinct from card selection.

## Goals / Non-Goals

**Goals:**

- Let members submit, change, or withdraw Skip while a round is active.
- Count Skip as submitted progress without exposing it before reveal.
- Reveal Skip distinctly and exclude it from estimate calculations.
- Preserve existing card vote behavior and existing revealed rounds.

**Non-Goals:**

- Automatically deriving a final estimate from skipped submissions.
- Letting moderators configure or define a separate Skip card.
- Allowing Skip submission after reveal.

## Decisions

### Store Skip as a separate vote state

Add an optional `skipped` flag to each Planning Poker vote and make `cardIndex` optional. A vote with `skipped: true` represents Skip; a vote with a card index represents a card choice. Existing rows with a card index remain valid.

Alternative: reserve a negative card index. This is rejected because it would conflict with scale validity rules and could leak the sentinel into card-index logic and statistics.

### Add a dedicated mutation for Skip

Implement `skipVote(roundId)` alongside `castVote` and `withdrawVote`. It enforces active-round, membership, and closed-room rules, then inserts or updates the user's existing vote with `skipped: true` and no card index.

Alternative: pass a sentinel through `castVote`. A dedicated mutation keeps card validation unchanged and makes Skip an explicit behavior.

### Expose Skip through round state

Active-round responses expose `myCardIndex` and `mySkip` for the requester only. Participant progress remains limited to `hasVoted`.

Revealed vote results include a `skipped: true` marker and no card. Card-only result entries keep their existing shape. Vote summarization filters skipped votes before distribution and numeric/non-numeric statistics are calculated.

The UI renders a separate **Skip** button in active rounds and a distinct revealed row or badge for skipped voters.

## Risks / Trade-offs

- Optional vote fields create invalid-state risk, such as both `cardIndex` and `skipped: true` → Mutations and tests must enforce exactly one state: card, skipped, or no vote.
- Existing database rows have no `skipped` field → Treat missing `skipped` as false and preserve card-index interpretation.
- Skipped voters remain in participant counts but are excluded from estimate values → UI copy must state both submitted progress and estimate coverage.

## Migration Plan

No data migration is required because the optional field can default to false/absent. Deploy the mutation and query shape together with the UI. A rollback leaves old card votes valid but removes Skip behavior.
