# Spec Delta

## MODIFIED Requirements

### Requirement: Owners configure the shared voting scale

The system SHALL allow only the room owner to configure a room's voting scale, and SHALL present the same ordered set of cards to every room member.

#### Scenario: Built-in scale values are displayed

- **WHEN** a member views a room configured with a built-in scale
- **THEN** the system displays Story Points `1, 2, 3, 5, 8, 13`, Fibonacci `0, 1, 2, 3, 5, 8, 13, 21, 34, 55`, T-shirt Sizes `XS, S, M, L, XL, XXL`, Powers of 2 `1, 2, 4, 8, 16, 32`, Priority `P0, P1, P2, P3, P4`, Effort `Trivial, Easy, Moderate, Hard, Very hard`, or Linear `1, 2, 3, 4, 5, 6, 7, 8, 9, 10` as selected

#### Scenario: Owner configures custom cards

- **WHEN** the owner configures a custom voting scale
- **THEN** the system saves the owner's ordered cards and values and displays them to all room members

#### Scenario: Participant attempts to change the scale

- **GIVEN** a participant is a member of the room
- **WHEN** they attempt to configure or change the voting scale
- **THEN** the system denies the operation

#### Scenario: Scale change is attempted during an active round

- **GIVEN** a voting round is active
- **WHEN** the owner attempts to change the voting scale
- **THEN** the system rejects the change and keeps the active round's scale unchanged
