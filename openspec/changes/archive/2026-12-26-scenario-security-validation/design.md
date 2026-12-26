# Design

## Context

The application currently uses SvelteKit for UI, Better Auth for identity and sessions, and Convex queries/mutations for server behavior. Sensitive operations derive identity from Convex auth and membership from server-side membership records. The existing unit suite validates many requested cases, but it does not yet provide a complete runtime matrix or deployment-session verification.

See proposal.md for the security-validation objective.

## Goals / Non-Goals

**Goals:**

- Validate all sensitive operations at the backend boundary.
- Correlate static findings with safe reproducible tests.
- Verify stale membership and realtime behavior.
- Identify missing abuse controls and document their impact.
- Produce a prioritized remediation plan.

**Non-Goals:**

- Production testing or destructive testing.
- Accessing unrelated systems or real user data.
- Application behavior changes during the initial audit.
- Security-fix implementation before findings are presented.

## Decisions

- **Backend-first evidence:** Convex mutations and queries are the security boundary. UI visibility is never treated as evidence.
- **Identity-derived authorization:** Tests derive the caller with a test identity and assert that user-controlled IDs or roles do not override server identity.
- **Membership-first checks:** Each private room operation must require active membership independently of UI state.
- **Transactional invariants:** Convex mutation transactions and existing indexes will be tested for duplicate and concurrent submissions.
- **Finding classification:** Confirmed findings require observable behavior or reproducible code evidence. Deployment-dependent concerns remain not tested.
- **Safe test scope:** Runtime probes run only against the local or explicitly authorized development environment.

## Risks / Trade-offs

- **Unclear live deployment credentials** → Mark session, logout, and rate-limit concerns as not tested until authorized runtime access is available.
- **Test identities may not match Better Auth subjects** → Reproduce identity mapping with the auth integration before relying on direct Convex tests.
- **Existing test suite may miss HTTP and component entry points** → Add only targeted tests that expose a real bypass; do not duplicate implementation details.
- **A staged unrelated test file may exist** → Preserve it and exclude it from findings unless it is relevant to the audit.

## Migration Plan

1. Complete static and unit-test validation.
2. Add only required security tests in a later implementation phase.
3. Remediate confirmed findings from highest severity downward.
4. Run targeted tests, full unit tests, build/check, and authorized runtime probes.
5. Re-run the scenario matrix and document residual risks.

## Open Questions

- Is a live development deployment available for authorized session and realtime probes?
- Are there deployment-specific auth cookies or session settings not represented in source?
- Is moderator assignment currently supported only through seed/admin database operations?
