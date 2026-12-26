---
name: security-validation
description: Validate application security in Votimo using read-only authorization review and safe local tests. Use for security audits, authorization scenario checks, abuse/race testing, removal and realtime validation, or preparing remediation plans.
---

# Security validation

Validate Votimo security boundaries without assuming that UI restrictions are effective.

## Safety boundaries

- Do not modify application code during an initial audit.
- Use only the local or explicitly authorized development/test environment.
- Never access production, unrelated systems, real user data, or secrets.
- Do not run destructive tests or third-party abuse traffic.
- Distinguish confirmed findings from theoretical risks.
- Mark runtime or deployment behavior `NOT TESTED` when evidence is unavailable.

## Evidence sources

Start with these repository surfaces:

- `src/convex/lib/authorization.ts`
- `src/convex/rooms.ts`
- `src/convex/polls.ts`
- `src/convex/planningPoker.ts`
- `src/convex/schema.ts`
- `src/convex/auth.ts`
- `src/convex/http.ts`
- `src/routes/`
- `src/components/`
- Convex tests and Playwright E2E tests
- `openspec/specs/security-validation/spec.md`

For Convex code, read `node_modules/convex/docs/what-to-use-when.md` first. If auth or HTTP behavior is relevant, read the matching Convex guide from `node_modules/convex/docs/` before making recommendations.

## Workflow

### 1. Map trust boundaries

Identify:

- Frontend and backend entry points
- Authentication and session handling
- Room membership and owner/moderator/participant roles
- Public, member-only, manager-only, and owner-only operations
- Poll, round, invitation, and vote state transitions
- Convex live-query behavior
- External integrations and exposed services
- Database relationships and indexes

Do not treat Svelte conditionals or hidden buttons as authorization.

### 2. Verify server-side authorization

For every sensitive mutation and query, confirm that it:

- Derives identity from `ctx.auth.getUserIdentity()` or an equivalent server-verified auth API
- Never accepts a caller-selected identity as the authorization identity
- Requires active room membership when the operation is room-scoped
- Independently checks owner/moderator/participant role
- Revalidates room, poll, round, invitation, and lifecycle state
- Revokes removed membership immediately
- Prevents cross-room ID substitution
- Uses server-owned state for ownership, roles, and vote records

### 3. Run the scenario matrix

Use backend Convex tests where possible and local Playwright only for live UI/realtime behavior.

At minimum cover:

| Scenario                                                | Expected result                |
| ------------------------------------------------------- | ------------------------------ |
| Anonymous room creation                                 | Reject                         |
| Anonymous private-room access                           | Reject                         |
| Non-member reads room                                   | Reject                         |
| Non-member reads participant data                       | Reject                         |
| Non-member creates poll or round                        | Reject                         |
| Participant creates poll                                | Reject                         |
| Participant starts, reveals, resets, closes, or removes | Reject                         |
| Removed participant reads room data                     | Reject                         |
| Removed participant votes or modifies vote              | Reject                         |
| Removed participant receives live updates               | Reject                         |
| Regular participant performs owner operations           | Reject                         |
| User modifies another participant's record              | Reject                         |
| Room, poll, round, or invitation ID substitution        | Reject cross-room access       |
| Duplicate poll or Planning Poker vote                   | Preserve one consistent result |
| Vote after poll close or round reveal                   | Reject                         |

Add scenarios for races, stale sessions, invitation reuse, closed/deleted rooms, logout, and repeated direct mutation calls.

### 4. Test safely

For Convex unit tests:

- Use `convexTest` and test identities.
- Create isolated in-memory test rooms and memberships.
- Call mutations directly to prove backend enforcement.
- Assert database state after success and failure.
- Test concurrent mutations with `Promise.allSettled`.
- Keep test users and IDs synthetic.

For Playwright:

- Use the existing local Convex and preview environment.
- Create temporary accounts and rooms with test-only data.
- Verify live removal and stale-reload behavior.
- Never run the suite against production.

Commands:

```bash
pnpm test:unit
pnpm test:e2e
pnpm check
pnpm build
```

Use the smallest relevant test command first. Do not report a pass unless the command or direct evidence proves it.

### 5. Assess findings

For each finding record:

1. Affected functionality
2. Vulnerability and root cause
3. Realistic abuse scenario
4. Required permissions or conditions
5. Potential impact
6. Relevant files, functions, endpoints, and policies
7. Safe reproducible test
8. Remediation
9. Expected behavior after remediation

Use severity:

- **Critical:** Direct account, sensitive-data, or application-control compromise
- **High:** Significant authorization bypass or privilege escalation
- **Medium:** Limited but realistic abuse or data-integrity weakness
- **Low:** Minor weakness or defense-in-depth issue
- **Informational:** Hardening observation

Include a confidence score from `1/10` to `10/10`. A missing code check is a confirmed gap only when the affected operation is reachable and no alternate server-side guard exists.

### 6. Report

Present:

- Executive summary
- Architecture and trust boundaries
- Confirmed findings
- Severity and impact
- Scenario matrix
- Attack paths and combinations
- Missing controls
- Remediation by priority
- Remaining investigation areas

Use this scenario format:

```text
Scenario | Expected behavior | Actual behavior | Status | Severity
```

Status values are only `PASS`, `FAIL`, or `NOT TESTED`.

Scenario completion is `PASS` only with direct evidence. UI behavior alone is insufficient.

## OpenSpec integration

When a security review should be tracked:

- Inspect existing `security-validation` requirements.
- Propose or update an OpenSpec change for missing scenario coverage or remediation.
- Do not modify application code under an audit-only or planning-only workflow.
- Update tracked tasks only after their specified behavior is implemented and verified.
- Strictly validate specs and artifacts.
- Archive only after review and completion.

## Completion criteria

Do not conclude a security audit until:

- The relevant backend entry points have been inspected.
- Requested scenarios have PASS, FAIL, or NOT TESTED evidence.
- Confirmed findings include reproduction and remediation.
- Targeted tests and available local validation have run.
- Runtime-only limitations are explicitly recorded.
- No destructive or production testing was performed.
