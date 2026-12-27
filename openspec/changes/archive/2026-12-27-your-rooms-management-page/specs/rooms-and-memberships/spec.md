# Spec Delta

## ADDED Requirements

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
