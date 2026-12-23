# Guest Identity Specification

## Purpose

Provides registered owners and accountless participants with secure identities and sessions for collaborating in rooms.

## Requirements

### Requirement: Room owners authenticate with registered accounts

The system SHALL require a registered, authenticated account to create a room or perform owner-only operations.

#### Scenario: Registered owner creates a room

- **GIVEN** a user has a registered account and is signed in
- **WHEN** the user creates a room
- **THEN** the system associates the room with that user's identity

#### Scenario: Guest attempts an owner-only operation

- **GIVEN** a user has an anonymous guest session
- **WHEN** the user attempts to create a room
- **THEN** the system rejects the operation

### Requirement: Participants can join without registering

The system SHALL allow a participant to join an invited room using a display name without providing an email, password, or OAuth identity.

#### Scenario: First-time guest joins a room

- **GIVEN** a person has no registered account
- **WHEN** the person accepts a room invitation and supplies a valid display name
- **THEN** the system creates or establishes an anonymous participant identity and room membership

### Requirement: Guest identity is server-verifiable

The system SHALL authenticate guests with server-verifiable credentials and SHALL NOT treat a display name, client-generated identifier, or caller-selected membership ID as proof of identity.

#### Scenario: Guest submits a forged identity

- **GIVEN** a guest is signed in with a server-issued identity
- **WHEN** the guest submits a room operation using another identity or membership ID
- **THEN** the system derives the caller identity from the authenticated session and rejects unauthorized access

### Requirement: Guest sessions persist safely

The system SHALL allow a guest to retain their identity across page refreshes while the session is valid, and SHALL support session expiration and revocation without storing sensitive credentials in ordinary local storage.

#### Scenario: Guest refreshes a page with a valid session

- **GIVEN** a guest has a valid persistent session
- **WHEN** the guest refreshes the application
- **THEN** the guest remains authenticated as the same identity

#### Scenario: Guest session is expired or revoked

- **GIVEN** a guest session has expired or been revoked
- **WHEN** the guest attempts a protected room operation
- **THEN** the system denies the operation until the guest establishes a valid session
