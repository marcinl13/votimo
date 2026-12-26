# Tasks

## 1. Security Boundary Inventory

- [x] 1.1 Map authentication, authorization, schema, room, poll, Planning Poker, and realtime entry points and verify the inventory against the source tree.
- [x] 1.2 Record every sensitive mutation and query with its identity and role requirements.
- [x] 1.3 Distinguish public, member-only, manager-only, and owner-only operations in the scenario matrix.

## 2. Authorization Scenario Validation

- [x] 2.1 Add or run tests proving anonymous room creation is rejected and anonymous private-room access is denied.
- [x] 2.2 Add or run tests proving non-members cannot read room, participant, poll, or round data.
- [x] 2.3 Add or run tests proving participants cannot create polls, start/reveal/reset rounds, remove members, close rooms, or set scales.
- [x] 2.4 Add or run tests proving removed participants cannot read or mutate room and vote state.

## 3. Workflow and Integrity Validation

- [x] 3.1 Test duplicate poll, planning-vote, and round operations and verify replay/concurrency behavior.
- [x] 3.2 Test closed poll and revealed round mutation rejection.
- [x] 3.3 Test room/poll/round ID substitution and cross-room IDOR attempts.
- [x] 3.4 Test stale sessions and live query behavior after membership removal in an authorized development environment.

## 4. Abuse Control Assessment

- [x] 4.1 Assess rate limits and quota controls for room creation, joining, invitation, poll, round, and authentication operations.
- [x] 4.2 Document confirmed abuse controls that exist and mark deployment-only controls as not tested.
- [x] 4.3 Rank findings with Critical/High/Medium/Low/Informational severity and confidence.

## 5. Report and Remediation

- [x] 5.1 Produce the scenario matrix with expected behavior, actual behavior, status, and severity.
- [x] 5.2 Document confirmed vulnerabilities with affected code, abuse scenario, impact, safe reproduction, and remediation.
- [x] 5.3 Produce prioritized remediation roadmap and remaining investigation areas.
- [x] 5.4 Run targeted tests, unit tests, build/check, and the approved runtime probes before declaring the validation complete.

## Workflow follow-up

- Archive this change only after the project's review requirements and findings remediation status are satisfied.
