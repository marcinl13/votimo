# Design

## Context

Votimo is a SvelteKit application backed by Convex. Rooms, memberships, guest authentication, polls, and votes are already represented in Convex; room pages use live `useQuery` subscriptions. Existing poll queries return aggregate counts and the current member's `hasVoted` state, while room creation and joining are handled through the shared room flow. Room participant management and Planning Poker rounds are not implemented yet.

See [proposal.md](./proposal.md) for motivation and [specs/planning-poker/spec.md](./specs/planning-poker/spec.md) for observable behavior.

## Goals / Non-Goals

**Goals:**

- Reuse room identity, membership, invitation, authorization, and subscription patterns without changing the existing poll lifecycle or vote visibility.
- Keep each round's deck and revealed results stable while allowing room configuration to change between rounds.
- Ensure no client-facing query, including one used by a moderator, returns individual vote values before reveal.
- Preserve room and vote state across transient disconnections and reconnects.

**Non-Goals:**

- Changing existing poll behavior or adding Planning Poker-specific behavior to polls.
- Adding per-connection online/offline indicators; the participant list represents active room membership, and a disconnected member remains a member.
- Integrating with external issue trackers or automatically deriving the final estimate from vote statistics.

## Decisions

### Reuse rooms and memberships, with an explicit room kind

Extend room creation to support a Planning Poker kind and its initial scale, while existing room creation continues to produce the current poll-room behavior. Add optional room fields for kind, voting-scale configuration, and closed state; rooms without a kind remain legacy poll rooms. Reuse current membership records but use opaque invitation records for Poker joins. An invitation can establish membership but cannot authorize private queries or mutations by itself. Add room-member listing, leave, removal, close, and delete operations with server-side authorization.

This keeps account and guest identity behavior consistent while preventing a removed participant from reusing a room ID to rejoin. Store each invitation as a room-scoped record and use its opaque Convex ID in the share URL; membership remains mandatory for private operations. Revoke outstanding invitation records when a participant is removed, after which the owner can generate and share a fresh link. Existing poll-room joining remains unchanged. A separate Planning Poker route or room view can be selected using the room kind without rewriting the existing poll page. A separate room system would duplicate membership behavior; putting Poker state into poll documents would couple unrelated lifecycles and risk regressions.

### Store rounds and sealed votes separately

Add a round table keyed by room and creation order. Each round stores its phase, the ordered card snapshot used for that round, timestamps, and an optional final-estimate card. Add a vote table keyed by round and authenticated user, storing one selected card index per member. The room's current scale is independent from a round snapshot, so changing a scale between rounds cannot alter old results.

Use numeric card values for Story Points and Fibonacci, ordered labels for T-shirt sizes, and ordered custom cards with a label and optional numeric value. Require at least two custom cards with unique labels. Compute numeric average and median only when all cards in that round have numeric values; otherwise use the configured card order for range and omit numeric statistics.

Votes are upserted or removed in a single mutation after checking active membership, round phase, and card index. The round index supports at most one active round per room. Convex mutations provide transaction boundaries for vote updates, round resets, reveals, and final-estimate changes; no separate tally table is needed for expected room sizes.

Alternatives considered: reusing the generic `votes` table would require adding round semantics to polls and could expose Poker data through existing poll queries. Persisting per-card tallies is unnecessary at this scale and would add consistency work for changes and withdrawals.

### Gate vote values on the server-side reveal state

Provide authorized queries for round progress and results. Before reveal, return the member list with submitted status (or aggregate progress), plus only the requesting member's own selection if the UI needs to show their chosen card; never return another member's card index or value. Apply this same response contract to owners and moderators. After the reveal mutation changes the round phase, the result query may return the voter-to-card mapping and computed results to every active room member.

All vote mutations and queries derive identity from the authenticated Convex context and verify active membership. Owner-only scale and room operations check the owner role; round actions allow owners and moderators. Do not rely on hidden UI controls as authorization. Because Convex `useQuery` subscriptions publish committed query results, the atomic phase change lets every subscriber receive the revealed result set together.

### Keep the existing room page behavior isolated

Add a room-kind choice to the existing owner room-creation interaction and render the Poker experience as a distinct view selected from the room kind. Reuse the current responsive styling, guest join form, room link sharing, and Convex Svelte subscriptions. The Poker view shows the configured deck, one selection per member, a non-sensitive progress state, moderator controls, and a results view that distinguishes the votes from the final estimate.

Preserve legacy room URLs and the existing poll rendering path. Disconnected clients retain membership and stored votes; Convex subscriptions provide current state when they reconnect. Membership is durable rather than an online-presence signal.

### Test authorization and privacy at the Convex boundary

Add Convex tests for owner/moderator/participant permissions, non-member denial, invalid cards, vote replacement and withdrawal, active-round uniqueness, reset/reveal transitions, and result access before and after reveal. In particular, assert that pre-reveal query results contain no other member's selected value for both participants and moderators. Add focused UI tests for scale selection, waiting/voting/revealed states, and final-estimate display; retain and run existing poll tests to guard compatibility.

## Risks / Trade-offs

- [A query accidentally returns stored vote records before reveal] → Keep vote table access inside server functions, centralize the phase-gated result query, and assert response shape for both member and manager identities.
- [Room deletion leaves private child records behind] → Mark the room inaccessible first and delete its related memberships, invitations, rounds, and votes in an explicit cleanup path; Convex has no automatic cascade behavior.
- [Adding a room kind changes legacy routing] → Treat missing kind as the existing poll kind and add regression coverage for existing create/join/list and poll flows.
- [Revoking invitations after removal invalidates links shared with other invitees] → Clearly report that the owner needs to generate and redistribute a fresh link; established members retain access.
- [Membership listing may include disconnected participants] → Treat it explicitly as the durable member list; votes and round state survive reconnects without falsely removing members on temporary network loss.
- [Custom scales contain cards that cannot be summarized numerically] → Preserve custom card order and show numeric average/median only when every card has a numeric value.

## Migration Plan

1. Deploy the optional room fields and new Planning Poker tables/functions first. Existing room documents need no backfill; a missing kind is interpreted as the existing poll room.
2. Deploy the UI that creates and routes Planning Poker rooms after the backend is available.
3. If rollback is needed, remove the Planning Poker entry points and keep existing poll behavior. Do not remove the added schema or data while Planning Poker rooms exist; clean up Poker rooms and dependent records before reverting schema fields.
