# Proposal

## Why

The original project brief describes a secure, real-time polling app with accountless participation, but its requirements and implementation boundaries are currently spread across the initial prompt and code. Recording that intended product scope in OpenSpec makes the requirements reviewable and gives the existing MVP and remaining work a durable, traceable home.

## What Changes

- Define the original product scope for owner accounts, guest identity, rooms, memberships, role-based management, polls, voting privacy, results, and real-time presence.
- Capture security, accessibility, performance, testing, and deployment expectations in the relevant requirements and design.
- Record implementation tasks as complete only where the current repository demonstrates the behavior; leave unverified and unimplemented requirements incomplete.
- Treat this as a retrospective baseline for the original project prompt, not a claim that the full product is complete.

## Capabilities

### New Capabilities

- `guest-identity`: Registered owner accounts and secure, persistent anonymous participant identities.
- `rooms-and-memberships`: Shareable rooms, room-scoped memberships, roles, permissions, and room administration.
- `polling-and-voting`: Poll types and lifecycle, voting rules, result visibility, and vote privacy.
- `realtime-collaboration`: Reactive room and poll updates plus participant presence.

### Modified Capabilities

None. The repository has no existing OpenSpec capability specs.

## Impact

- Existing SvelteKit routes and Convex modules for auth, rooms, polls, schema, and authorization.
- Convex-backed persistence and subscriptions, Better Auth email/password and anonymous sessions.
- Unit and Playwright coverage, local development and deployment documentation.
- No new runtime or development dependencies are proposed by this retrospective.
