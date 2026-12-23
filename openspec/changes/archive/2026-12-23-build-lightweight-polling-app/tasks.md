# Tasks

## 1. Verified MVP

- [x] 1.1 Support registered owner signup and room creation; verify the owner journey in `src/routes/page.svelte.e2e.ts`.
- [x] 1.2 Support anonymous guest sign-in and room membership with a display name; verify the guest join journey in `src/routes/page.svelte.e2e.ts`.
- [x] 1.3 Create basic single-choice polls and show live aggregate results after votes; verify the owner/guest journey in `src/routes/page.svelte.e2e.ts`.
- [x] 1.4 Enforce basic room membership and poll-manager authorization, prevent duplicate votes, and expose aggregates rather than vote records; verify with `pnpm run test:unit`.
- [x] 1.5 Document local Convex development, environment setup, and deployment prerequisites and configure CI checks; verify the instructions in `README.md` and `.github/workflows/ci.yml`.

## 2. Identity and Room Collaboration

- [ ] 2.1 Verify the supported guest-session model and implement safe persistence, expiration, renewal, and revocation; add tests for refresh, expired sessions, and revoked sessions.
- [ ] 2.2 Add server-side abuse controls for guest identity creation and room access; test rate limits and attempts to impersonate another identity.
- [ ] 2.3 Implement room invitations and public/private access settings; test that invitation links do not bypass membership authorization or expose private room data.
- [ ] 2.4 Implement room editing, settings, archive/deletion, and atomic ownership transfer; test that every active room has exactly one owner.
- [ ] 2.5 Implement moderator invitations and participant leave/removal workflows; test owner, moderator, participant, and removed-member permissions.

## 3. Poll Management and Privacy

- [ ] 3.1 Implement draft, active, paused, and closed poll states, plus poll editing, deletion, start times, and optional expiration; test allowed transitions and closed-poll rejection.
- [ ] 3.2 Implement multiple-choice voting, selection limits, and configured vote changes; test invalid selections, duplicates, concurrent submissions, and aggregate consistency.
- [ ] 3.3 Implement result-visibility settings and anonymous-vote protections; test every visibility mode and verify no voter-to-choice mapping is exposed to participants.
- [ ] 3.4 Define and implement room, membership, and vote retention/deletion behavior; test that deleted or expired data cannot be accessed through room queries.

## 4. Real-Time Presence

- [ ] 4.1 Implement room presence separately from membership, including authenticated updates and stale-presence expiration; test online/offline transitions without removing membership.
- [ ] 4.2 Extend reactive room updates for participant, moderator, and settings changes; test that only currently authorized members receive updated room state.

## 5. Product Readiness

- [ ] 5.1 Complete the owner, moderator, and participant screens with mobile layouts, semantic controls, keyboard navigation, and consistent loading/error states; verify responsive and keyboard-operated journeys with Playwright.
- [ ] 5.2 Complete security hardening for cross-room access, privilege escalation, invitation abuse, and auditability; verify protected Convex functions with negative authorization tests.
- [ ] 5.3 Complete architecture, schema, security-checklist, and production deployment documentation, including the verified-email and SvelteKit-host configuration; verify documented setup steps against a clean deployment configuration.
- [ ] 5.4 After the remaining work, run `pnpm run check`, `pnpm run lint`, `pnpm run test:unit`, `pnpm run test:e2e`, and `pnpm run build`, and record any bundle/performance results.

## Workflow follow-up

- Review the archived change and its incomplete-task count.
- Sync the new capability specs into `openspec/specs/` only if selected during the archive workflow.
- Archive the change after the incomplete-task warning is acknowledged.
