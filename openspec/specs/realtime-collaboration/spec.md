# Realtime Collaboration Specification

## Purpose

Keeps room members up to date as participation, polls, votes, results, and room state change.

## Requirements

### Requirement: Room changes are reflected in real time

The system SHALL deliver current authorized room and poll state to subscribed members when participants join or leave, polls change, votes are submitted, results change, or room settings are updated.

#### Scenario: Vote changes live results

- **GIVEN** multiple authorized members are viewing an active poll
- **WHEN** a member submits a valid vote
- **THEN** the other members receive updated permitted aggregate results without manually refreshing

#### Scenario: Participant is removed

- **GIVEN** a room manager removes a participant
- **WHEN** the participant's membership becomes inactive
- **THEN** the participant loses access to subsequent room updates and private room data

### Requirement: Presence is distinct from membership

The system SHALL represent whether a participant appears online separately from whether the participant is an authorized room member, and SHALL expire stale presence.

#### Scenario: Member goes offline

- **GIVEN** a participant has an active room membership and stops sending presence updates
- **WHEN** the presence lease expires
- **THEN** the participant is shown as offline while retaining membership

#### Scenario: Non-member attempts to publish presence

- **GIVEN** an identity has no active room membership
- **WHEN** it attempts to publish presence in that room
- **THEN** the system rejects the presence update
