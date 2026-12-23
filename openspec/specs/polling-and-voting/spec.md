# Polling and Voting Specification

## Purpose

Lets room members make decisions through managed polls with configurable voting rules and privacy-respecting results.

## Requirements

### Requirement: Room managers can manage polls

The system SHALL allow authorized owners and moderators to create, edit, activate, pause, close, and delete polls in their room.

#### Scenario: Participant attempts to create a poll

- **GIVEN** a participant belongs to a room
- **WHEN** the participant attempts to create or manage a poll
- **THEN** the system denies the operation

#### Scenario: Manager edits a poll

- **GIVEN** an owner or moderator manages a room
- **WHEN** the manager edits a poll before or during its permitted lifecycle
- **THEN** the system applies the change according to that poll's settings

### Requirement: Polls support single-choice and multiple-choice voting

The system SHALL support single-choice and configurable multiple-choice polls and SHALL validate every selected option and selection limit against the poll.

#### Scenario: Participant submits a valid multiple-choice vote

- **GIVEN** an active multiple-choice poll with a configured selection limit
- **WHEN** a participant selects a valid number of options
- **THEN** the system records the selections for that participant's membership

#### Scenario: Participant exceeds the selection limit

- **GIVEN** an active multiple-choice poll with a configured selection limit
- **WHEN** a participant submits more selections than allowed or an option not in the poll
- **THEN** the system rejects the vote without changing results

### Requirement: Polls follow an authorized lifecycle

The system SHALL support draft, active, paused, and closed poll states, and SHALL reject votes unless the poll is active.

#### Scenario: Manager activates a draft poll

- **GIVEN** an authorized manager has created a draft poll
- **WHEN** the manager activates it
- **THEN** eligible participants can vote according to its settings

#### Scenario: Participant votes in a closed poll

- **GIVEN** a poll is closed
- **WHEN** a participant submits a vote
- **THEN** the system rejects the vote and leaves the results unchanged

### Requirement: Voting enforces membership and duplicate rules

The system SHALL require active room membership to vote and SHALL prevent a membership from casting multiple independent votes on the same poll.

#### Scenario: Member submits a second vote

- **GIVEN** a membership has already voted in a poll that does not allow vote changes
- **WHEN** the membership submits another vote
- **THEN** the system rejects the duplicate submission

#### Scenario: Non-member submits a vote

- **GIVEN** an identity has no active membership in the poll's room
- **WHEN** the identity submits a vote
- **THEN** the system denies the vote

### Requirement: Vote changes follow poll settings

The system SHALL permit a participant to change a vote only when the room and poll settings allow changes, and SHALL update aggregate results consistently.

#### Scenario: Participant changes an allowed vote

- **GIVEN** an active poll allows vote changes and a participant has voted
- **WHEN** the participant submits a different valid vote
- **THEN** the system replaces the prior vote and updates affected aggregates exactly once

#### Scenario: Participant changes a disallowed vote

- **GIVEN** a poll does not allow vote changes
- **WHEN** a participant attempts to replace their vote
- **THEN** the system rejects the change and preserves the original vote

### Requirement: Result visibility follows room and poll settings

The system SHALL support results that are always visible, visible after a participant votes, visible only after poll closure, or restricted to room managers.

#### Scenario: Results are hidden until poll closure

- **GIVEN** a poll is configured to hide results until closure
- **WHEN** a participant who has voted queries results while the poll is active
- **THEN** the system withholds aggregate results until the poll closes

#### Scenario: Manager views restricted results

- **GIVEN** results are restricted to owners and moderators
- **WHEN** a participant requests the results
- **THEN** the system denies the results while an authorized manager can view them

### Requirement: Anonymous voting protects individual selections

The system SHALL expose aggregate results according to visibility settings and SHALL NOT expose individual vote selections through public participant queries when anonymous voting is enabled.

#### Scenario: Participant queries anonymous results

- **GIVEN** anonymous voting is enabled for a poll
- **WHEN** a participant queries results
- **THEN** the system returns only permitted aggregate information and no mapping from identities to selections
