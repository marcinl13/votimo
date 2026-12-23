# Design

## Context

The repository is a SvelteKit/Svelte 5 application backed by Convex, using Better Auth email/password accounts and its anonymous-session plugin. The current schema and routes support room creation and joining, room memberships, single-choice polls, one vote per identity, poll closure, aggregate results, and Convex-reactive updates. The original brief calls for a broader product, including room administration, moderator workflows, configurable poll rules, secure guest-session lifecycle, and presence. Those gaps are captured in tasks rather than treated as implemented.

The repo also contains local Convex development and CI configuration, plus setup and deployment notes. There are no existing OpenSpec capability specs or user data migration documents.

## Goals / Non-Goals

**Goals:**

- Evolve the current application into the behavior described by the four capability specs while preserving a lightweight architecture.
- Keep identity, persistence, authorization, and real-time state authoritative in Convex.
- Verify existing integration support before relying on additional Better Auth or Convex capabilities.
- Stage delivery into a working MVP, collaboration capabilities, and production hardening.

**Non-Goals:**

- Replace SvelteKit, Convex, or Better Auth with another framework or backend.
- Add a separate REST API, database, or custom WebSocket service.
- Implement post-MVP analytics, scheduling, exports, or guest account claiming before the core product is stable.
- Claim that the full original brief is implemented by this retrospective archive.

## Decisions

1. **Keep Convex authoritative for protected behavior.** Public queries and mutations validate caller identity, active membership, role, and resource state. Client-side checks only control presentation. This reuses the existing authorization helpers and avoids a second authorization boundary.
2. **Use one room membership model for registered and guest identities.** Keep account authentication and room membership distinct; derive the identity from the authenticated session, never from display names or client-supplied membership IDs. Before expanding guest lifecycle behavior, validate the installed Better Auth/Convex integration and document any supported limitations.
3. **Extend the existing data model incrementally.** The current schema stores poll options as strings and one option index per vote. Multiple-choice voting, poll configuration, invitations, moderation, and presence require schema changes. Preserve existing room and vote behavior during any migration; inspect and back up populated deployments before applying data transformations.
4. **Use native Convex reactive queries for live collaboration.** Subscribe only to room data needed by the active screen. Model online presence separately from membership and use an expiration/cleanup approach that avoids excessive writes.
5. **Keep backend modules cohesive.** Extend the existing auth, rooms, polls, schema, and authorization modules; add focused modules only when invitations, moderation, presence, or analytics need separate ownership.
6. **Verify security and behavior at the backend boundary.** Add Convex tests for cross-room access, role enforcement, session lifecycle, vote uniqueness, vote changes, visibility, and concurrent submissions, plus Playwright journeys for owner and guest flows. Run type-check, lint, unit tests, end-to-end tests, and production build as changes land.
7. **Treat privacy and retention as explicit release work.** Expose aggregates rather than voter-to-choice mappings for anonymous polls, minimize stored data, and document a retention/deletion policy before production hardening is considered complete.
8. **Stay provider-neutral for deployment.** Target a SvelteKit-compatible host and Convex Cloud as requested, and require a verified email provider before production; select vendor-specific configuration during deployment rather than coupling product behavior to a host.
9. **Defer exact retention periods to production policy.** Minimize stored identity data and delete room-scoped data when its product purpose ends, except for the minimum records required for documented security or legal obligations. Set exact periods and deletion semantics before production launch.

## Risks / Trade-offs

- **The anonymous auth plugin may not cover all requested guest guarantees** → verify supported session renewal, expiration, revocation, and cookie behavior before implementation; select a supported alternative if needed.
- **Adding poll settings and multiple-choice votes changes persisted shapes** → plan a compatibility-safe schema migration and test existing vote behavior before rollout.
- **Authorization mistakes can expose data across rooms** → keep checks in Convex functions and add negative cross-room and removed-member tests for every protected capability.
- **Presence heartbeats can create unnecessary writes** → use short-lived presence records, tune refresh intervals, and clean up expired records.
- **Retention requirements are not yet a concrete policy** → settle retention periods and deletion semantics before the production-hardening phase.

## Migration Plan

1. Validate Better Auth/Convex guest identity constraints and inventory any populated deployment before changing the schema.
2. Complete room and membership authorization, invitations, room settings, and moderator management.
3. Extend poll data and mutations for lifecycle settings, multiple-choice votes, vote changes, and result visibility; preserve existing single-choice polls and aggregates.
4. Add presence and the remaining reactive room updates.
5. Add security, accessibility, performance, and deployment documentation and validate the full user journeys.

For rollback, deploy schema-compatible code before relying on newly introduced fields, preserve the ability to read existing single-choice records, and take a deployment backup before any destructive data migration.
