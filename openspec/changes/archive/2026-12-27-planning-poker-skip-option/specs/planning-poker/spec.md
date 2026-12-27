# Spec Delta

## ADDED Requirements

### Requirement: Participants can skip an estimate

The system SHALL allow an active room member to submit Skip instead of selecting a configured card and SHALL keep that selection hidden until reveal.

#### Scenario: Participant skips an estimate

- **GIVEN** a round is active and the participant is an eligible room member
- **WHEN** they choose Skip
- **THEN** the participant is counted as submitted and no card value is saved or exposed

#### Scenario: Participant changes Skip to a card or withdrawal

- **GIVEN** a participant has submitted Skip in an active round
- **WHEN** they select a valid card or withdraw their vote
- **THEN** the system replaces or removes the Skip submission before reveal

#### Scenario: Participant changes a card to Skip

- **GIVEN** a participant has submitted a configured card in an active round
- **WHEN** they choose Skip
- **THEN** the card vote is replaced by one submitted Skip state

#### Scenario: Skip is attempted after reveal

- **GIVEN** a round has been revealed
- **WHEN** a participant attempts to submit or change a Skip state
- **THEN** the system rejects the operation and preserves the revealed results

### Requirement: Revealed results present skipped submissions

The system SHALL identify skipped submissions after reveal and SHALL exclude them from card distributions and estimate statistics.

#### Scenario: Skipped submission is revealed

- **GIVEN** a revealed round contains one or more Skip submissions
- **WHEN** a member views the revealed round
- **THEN** the system shows the skipped voters and does not expose a card value for them

#### Scenario: Numeric statistics exclude skipped submissions

- **GIVEN** a revealed round uses numeric card values
- **WHEN** the system calculates the vote distribution and estimate statistics
- **THEN** skipped submissions are excluded from voter estimates, averages, medians, lowest and highest values

#### Scenario: Non-numeric statistics exclude skipped submissions

- **GIVEN** a revealed round uses non-numeric configured cards
- **WHEN** the system calculates its card distribution and applicable range
- **THEN** skipped submissions are excluded from card counts and lowest and highest card values
