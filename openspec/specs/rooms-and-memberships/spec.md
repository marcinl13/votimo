# Rooms and Memberships Specification

## Purpose

Defines room access and administration, with room-scoped memberships and permissions for owners, moderators, and participants.

## Requirements

### Requirement: Owners can manage rooms

The system SHALL allow an authenticated owner to create, edit, archive, and delete rooms, configure room settings, and transfer ownership through an authorized operation.

#### Scenario: Owner updates room settings

- **GIVEN** a user is the room owner
- **WHEN** the user changes a room setting
- **THEN** the system saves the setting and makes it available to authorized room members

#### Scenario: Owner transfers ownership

- **GIVEN** a user is the room owner and the target is an eligible member
- **WHEN** the owner transfers ownership
- **THEN** the system atomically assigns the new owner and leaves exactly one owner for the active room

### Requirement: Rooms provide controlled invitations

The system SHALL support shareable room invitations and SHALL distinguish public room information from private room operations; an invitation identifier alone SHALL NOT authorize private operations.

#### Scenario: Guest follows a room invitation

- **GIVEN** a person has a valid room invitation
- **WHEN** the person opens it and completes the room's join requirements
- **THEN** the system allows the person to request or establish room membership

#### Scenario: Uninvited identity accesses a private room

- **GIVEN** an identity is not an authorized member of a private room
- **WHEN** it requests private room data or performs a private operation
- **THEN** the system denies access regardless of whether the room identifier is known

### Requirement: Memberships are room-scoped

The system SHALL represent each participant's membership, display name, role, status, and join time within a specific room, and SHALL allow different roles in different rooms.

#### Scenario: Identity joins multiple rooms

- **GIVEN** an identity is a member of one room
- **WHEN** the identity joins another room
- **THEN** the system creates a separate membership whose role and display name are scoped to that room

#### Scenario: Two participants use the same display name

- **GIVEN** a room already has a participant with a display name
- **WHEN** another participant joins using the same display name
- **THEN** the system permits the name without treating it as proof of identity

### Requirement: Room roles enforce administrative permissions

The system SHALL enforce owner, moderator, and participant permissions on the server; only an owner may manage ownership and owner settings, and moderators SHALL NOT delete rooms or transfer ownership.

#### Scenario: Moderator manages a poll but not room ownership

- **GIVEN** an authenticated moderator belongs to a room
- **WHEN** the moderator manages a poll and then attempts to transfer ownership
- **THEN** the system permits the poll operation and denies the ownership transfer

#### Scenario: Participant attempts room administration

- **GIVEN** a participant belongs to a room
- **WHEN** the participant attempts to change room settings or manage another member
- **THEN** the system denies the operation

### Requirement: Owners and moderators can manage participants

The system SHALL allow authorized room managers to invite moderators and remove participants, and SHALL prevent removed members from accessing the room.

#### Scenario: Owner invites a moderator

- **GIVEN** a user is the room owner
- **WHEN** the owner invites an eligible registered user as moderator
- **THEN** the system grants moderator permissions only in that room

#### Scenario: Removed participant attempts to return

- **GIVEN** a participant has been removed from a room
- **WHEN** the participant uses a prior room link or session to access private room data
- **THEN** the system denies access until a new authorized membership is established

### Requirement: Room interfaces are accessible on common devices

The system SHALL provide usable room participation and management interfaces on mobile and desktop, with semantic controls and keyboard-operable forms and actions.

#### Scenario: Participant joins using a keyboard

- **GIVEN** a participant uses keyboard navigation
- **WHEN** the participant enters a room and submits the join form
- **THEN** the form controls and feedback are accessible without pointer input
