# Proposal

## Why

Votimo needs repeatable evidence that room, membership, invitation, poll, Planning Poker, and realtime operations deny unauthorized and removed identities. The scenario audit should cover direct backend calls as well as normal UI flows so UI-only restrictions are not mistaken for security boundaries.

## What Changes

- Establish a security-validation capability for scenario-based authorization and abuse testing.
- Define a pass/fail/not-tested matrix for anonymous access, private-room access, membership removal, role boundaries, vote lifecycle, duplicate operations, IDOR, stale sessions, and concurrent requests.
- Record confirmed findings separately from theoretical risks and reproduce each confirmed issue safely in the development/test environment.
- Add a remediation roadmap and prioritized fixes without changing application behavior during this planning phase.
- Use the working branch `security/scenario-security-validation` for the validation implementation and remediation follow-up.

## Capabilities

### New Capabilities

- `security-validation`: Defines repeatable authorization, abuse, realtime, and data-integrity scenario validation for the application.

### Modified Capabilities

- None.

## Impact

- **Audit surfaces:** SvelteKit routes and components, Better Auth session integration, Convex room/poll/Planning Poker functions, memberships, invitations, schema, and live subscriptions.
- **Tests:** Convex test cases and any minimal development deployment probes.
- **Documentation:** This OpenSpec change and a future security findings summary.
- **Code:** No application code changes are authorized in this planning phase. Implementation must begin only in a later apply workflow.
