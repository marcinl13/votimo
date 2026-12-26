# security-validation Specification

## Purpose

Provides repeatable security scenarios that prove authorization boundaries, data integrity, stale-session rejection, abuse resistance, and realtime access behavior in Votimo.

## Requirements

### Requirement: Protected operations reject unauthenticated identities

The system SHALL reject anonymous identities from owner-only operations and SHALL require active authenticated membership for private room data and mutations.

#### Scenario: Anonymous identity creates a room

- **WHEN** an anonymous identity calls the room creation mutation
- **THEN** the system rejects the operation and creates no room

#### Scenario: Anonymous identity reads a private room

- **WHEN** an anonymous identity requests private room data without valid membership
- **THEN** the system rejects the room data request

### Requirement: Membership boundaries apply to every sensitive operation

The system SHALL independently authorize room membership and room role for every read or mutation that accesses room-scoped private data.

#### Scenario: Non-member changes an object identifier

- **WHEN** a non-member supplies another room or round identifier
- **THEN** the system denies access rather than returning or modifying another room's data

#### Scenario: Participant performs an owner or moderator operation

- **WHEN** a participant calls a room-management, poll-management, round-management, reveal, or removal operation
- **THEN** the system rejects the operation

### Requirement: Removed membership loses subsequent access

The system SHALL revoke private room and realtime access after a membership is removed or ended.

#### Scenario: Removed participant reads room data

- **WHEN** a removed participant opens a stale room link or existing query subscription
- **THEN** the system denies new room data and stops private realtime updates

#### Scenario: Removed participant modifies or casts a vote

- **WHEN** a removed participant calls a poll or Planning Poker vote mutation
- **THEN** the system rejects the mutation

### Requirement: Voting operations preserve lifecycle and uniqueness rules

The system SHALL prevent duplicate or out-of-phase votes and SHALL apply poll and round lifecycle restrictions server-side.

#### Scenario: Participant repeats a one-vote submission

- **WHEN** a participant submits more than one choice to a poll or round that permits one vote
- **THEN** the system preserves a single recorded choice and rejects inconsistent duplicate state

#### Scenario: Participant acts after voting closes

- **WHEN** a participant submits, changes, or withdraws a vote after a poll or round closes
- **THEN** the system rejects the operation and preserves results

#### Scenario: Participant attempts to reveal results

- **WHEN** a participant calls reveal or close operations
- **THEN** the system rejects the operation before changing lifecycle state

### Requirement: Validation has durable evidence and severity

Every validated scenario SHALL record its actual behavior, evidence location, expected behavior, pass/fail/not-tested status, severity, confidence, realistic abuse scenario, and remediation.

#### Scenario: Risk has a confirmed result

- **WHEN** a scenario is executed safely against the development/test environment
- **THEN** the audit records observable evidence and does not infer a pass from UI behavior alone

#### Scenario: Risk cannot be runtime-verified

- **WHEN** deployment credentials or runtime access are unavailable
- **THEN** the audit reports not tested rather than passing the scenario
