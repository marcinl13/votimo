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

### Requirement: Owners have a dedicated room directory

The system SHALL provide authenticated owner accounts a dedicated page that lists their rooms and lets them create another room, while preserving room creation on the homepage.

#### Scenario: Owner opens their room directory

- **GIVEN** a user is signed in with a registered owner account
- **WHEN** the user opens the `Your rooms` destination
- **THEN** the system shows the rooms associated with that account and a way to start a conversation

#### Scenario: Room kind is labeled in the directory

- **GIVEN** the owner has rooms of different kinds
- **WHEN** the owner views the room directory
- **THEN** each room displays its kind in a pill

#### Scenario: Open room status is labeled in the directory

- **GIVEN** the owner has an open room
- **WHEN** the owner views the room directory
- **THEN** the open room displays its status in a pill

#### Scenario: Closed room status is labeled in the directory

- **GIVEN** the owner has a closed room
- **WHEN** the owner views the room directory
- **THEN** the closed room displays its status in a pill

#### Scenario: Owner creates a room from the directory

- **GIVEN** a registered owner is on their room directory
- **WHEN** the owner selects `Add room` and submits valid room details in the dialog
- **THEN** the system creates the room for that owner and opens the new room

#### Scenario: Owner opens the directory creation dialog

- **GIVEN** a registered owner is on their room directory
- **WHEN** the owner selects `Add room`
- **THEN** the room creation form opens in a dialog

#### Scenario: Owner creates a room from the homepage

- **GIVEN** a registered owner is on the homepage
- **WHEN** the owner submits valid room details
- **THEN** the system creates the room for that owner and opens the new room

#### Scenario: Guest opens the owner directory

- **GIVEN** a user has an anonymous guest session or is signed out
- **WHEN** the user opens the owner room directory
- **THEN** the system does not show private owner room data or allow room creation

### Requirement: Owner navigation links to the room directory

The system SHALL show authenticated owner accounts a `Your rooms` navigation link that opens the dedicated room directory.

#### Scenario: Owner follows room navigation

- **GIVEN** a user is signed in with a registered owner account
- **WHEN** the user selects `Your rooms` from the navigation
- **THEN** the system opens the owner's room directory
