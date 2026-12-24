# Room Page Component Architecture Specification

## Purpose

Defines maintainable ownership and file-location boundaries for the room page UI while preserving existing room behavior.

## Requirements

### Requirement: Reusable room components use the shared components directory

Reusable room UI components SHALL live under `src/components/` and SHALL not be placed under `src/lib/components/`.

#### Scenario: Room page needs a reusable room component

- **WHEN** a developer adds or moves a reusable room UI component
- **THEN** the component is located under `src/components/`

#### Scenario: Route imports an existing room component

- **WHEN** the room route imports a reusable room UI component
- **THEN** the import resolves to `src/components/`

### Requirement: The room route coordinates top-level room states

The room route SHALL remain responsible for route parameters, authentication state, room loading, top-level room-kind dispatch, and shared page feedback.

#### Scenario: A room belongs to a supported kind

- **WHEN** the route loads a planning-poker or regular-poll room
- **THEN** it dispatches the room to the corresponding focused room component

#### Scenario: A room is loading or requires joining

- **WHEN** the route has no established room state
- **THEN** it renders the existing loading or join state without duplicating room-kind behavior in the join UI

### Requirement: Room role labels and management visibility are consistent

Room interfaces SHALL display consistent labels for room roles and SHALL expose management controls only to owners and moderators.

#### Scenario: A member role is displayed

- **WHEN** a room interface displays an owner's, moderator's, or participant's role
- **THEN** it uses the corresponding label Owner, Moderator, or Participant

#### Scenario: Management controls are shown by role

- **WHEN** a room member views room management controls
- **THEN** owners and moderators can see the controls, while participants cannot

### Requirement: Poll result percentages consistently represent vote totals

Poll interfaces SHALL display each option's percentage as its rounded share of all votes, and SHALL display zero percent when no votes have been cast.

#### Scenario: Votes are distributed across poll options

- **WHEN** a member views poll results with one or more votes
- **THEN** each option's percentage is the nearest whole-number share of the total votes

#### Scenario: No votes have been cast

- **WHEN** a member views results for a poll with no votes
- **THEN** every option displays zero percent
