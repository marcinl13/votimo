# Planning Poker Specification

## Purpose

Planning Poker lets room participants estimate stories together using shared voting scales, private votes, and moderator-controlled simultaneous reveals.

## Requirements

### Requirement: Owners can create and share Planning Poker rooms

The system SHALL allow a registered owner to create a Planning Poker room and generate shareable invitations that establish membership without granting private access by themselves.

#### Scenario: Owner creates a Planning Poker room

- **WHEN** a registered owner creates a room and selects a voting scale
- **THEN** the system creates a Planning Poker room with that scale and grants the owner moderator permissions

#### Scenario: Owner generates an invitation

- **GIVEN** the owner is a member of a Planning Poker room
- **WHEN** they generate an invitation link
- **THEN** the system returns a shareable link that an invitee can use to request room membership

#### Scenario: Invited participant joins

- **GIVEN** a person opens a Planning Poker room invitation
- **WHEN** they complete the room's join flow
- **THEN** they become a room participant and can access the room's shared state

#### Scenario: Invitation is not private room access

- **GIVEN** a person has a valid room invitation but has not joined
- **WHEN** they request private room or voting data
- **THEN** the system denies access until membership is established

### Requirement: Room members can see and manage participation

The system SHALL display room members and their roles, allow a room participant to leave, and allow the owner to remove participants or close or delete the room.

#### Scenario: Member list updates after a participant joins or leaves

- **GIVEN** a member is viewing a Planning Poker room
- **WHEN** a participant joins or leaves the room
- **THEN** the displayed membership is updated for authorized room members

#### Scenario: Owner removes a participant

- **GIVEN** the owner is viewing room participants
- **WHEN** the owner removes a participant
- **THEN** that participant loses access to subsequent room data and updates, and previously generated invitation links are revoked

#### Scenario: Removed participant uses an old invitation

- **GIVEN** a participant has been removed and the room's prior invitation links have been revoked
- **WHEN** they attempt to rejoin using a prior link
- **THEN** the system denies the join until the owner generates and shares a fresh invitation

#### Scenario: Room member identifies the owner

- **GIVEN** a member is viewing the participant list
- **WHEN** the list is displayed
- **THEN** the owner is clearly identified separately from moderators and participants

#### Scenario: Participant leaves a room

- **GIVEN** a participant has an active room membership
- **WHEN** they choose to leave
- **THEN** their membership is ended and they lose access to private room data

#### Scenario: Owner closes a room

- **GIVEN** the owner is managing a Planning Poker room
- **WHEN** they close the room
- **THEN** the room becomes read-only, no new participants or votes are accepted, and members can still view its existing results

#### Scenario: Owner deletes a room

- **GIVEN** the owner is managing a Planning Poker room
- **WHEN** they delete it
- **THEN** the room and its private data are no longer accessible to any participant

#### Scenario: Non-owner attempts to close or delete the room

- **GIVEN** a participant or moderator is in a Planning Poker room
- **WHEN** they attempt to close or delete the room
- **THEN** the system denies the operation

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

### Requirement: Moderators control voting rounds

The system SHALL provide waiting, active, and revealed round states, and SHALL allow only the owner or moderator to start, reveal, or reset a round.

#### Scenario: Moderator starts a round

- **GIVEN** no round is currently active
- **WHEN** the owner or moderator starts a round
- **THEN** the round becomes active and eligible members can vote using the room's configured cards

#### Scenario: Moderator reveals a round

- **GIVEN** a round is active
- **WHEN** the owner or moderator reveals it
- **THEN** the round becomes revealed and its submitted votes become visible to all room members at the same time

#### Scenario: Moderator resets an active round

- **GIVEN** a round is active
- **WHEN** the owner or moderator resets it
- **THEN** its votes are discarded, its revealed results are unavailable, and a fresh round can be started

#### Scenario: Moderator starts another round

- **GIVEN** the previous round has been revealed
- **WHEN** the owner or moderator starts another round
- **THEN** a fresh active round begins without changing the prior round's revealed results

### Requirement: Participants can change a sealed vote

The system SHALL allow each active room member to hold at most one vote per active round and to change or withdraw that vote until the round is revealed.

#### Scenario: Participant submits or changes a vote

- **GIVEN** a round is active and the participant is an eligible room member
- **WHEN** they select a valid card or change their current selection
- **THEN** their current vote is saved for that round and their submitted status is shown without exposing its value

#### Scenario: Participant withdraws a vote before reveal

- **GIVEN** a participant has voted in an active round
- **WHEN** they withdraw their vote before reveal
- **THEN** their vote is removed and the room's submitted-vote progress is updated

#### Scenario: Vote is attempted after reveal

- **GIVEN** a round has been revealed
- **WHEN** a participant attempts to submit, change, or withdraw a vote
- **THEN** the system rejects the operation and preserves the revealed results

### Requirement: Votes remain anonymous until reveal

The system SHALL keep individual vote values hidden from participants and moderators until the round is revealed, while exposing only submitted-vote progress before reveal.

#### Scenario: Member checks progress during an active round

- **GIVEN** a round is active
- **WHEN** a room member views voting progress
- **THEN** they can see who has voted or how many have voted, but cannot see any selected card values

#### Scenario: Moderator checks progress during an active round

- **GIVEN** a round is active
- **WHEN** the owner or moderator views voting progress or room data
- **THEN** the system withholds every participant's selected card value

#### Scenario: Member reads results after reveal

- **GIVEN** a round has been revealed
- **WHEN** a room member views the round
- **THEN** all submitted votes are visible to them together with their voters

### Requirement: Revealed results distinguish votes from the agreed estimate

The system SHALL show revealed votes, their distribution, voter count, and applicable range and summary statistics, and SHALL keep a moderator-selected final estimate separate from those results.

#### Scenario: Numeric votes are revealed

- **GIVEN** a revealed round uses numeric card values
- **WHEN** a member views its results
- **THEN** the system displays each submitted estimate, the vote distribution, voter count, lowest and highest estimates, average, and median

#### Scenario: Non-numeric votes are revealed

- **GIVEN** a revealed round uses non-numeric card values
- **WHEN** a member views its results
- **THEN** the system displays each submitted estimate, the distribution, voter count, and lowest and highest cards in the configured order without numeric average or median

#### Scenario: Moderator records the final agreed estimate

- **GIVEN** a round has been revealed
- **WHEN** the owner or moderator selects a final estimate from the room's configured cards
- **THEN** the system records and displays it separately without deriving it automatically from vote statistics

#### Scenario: Participant attempts to set the final estimate

- **GIVEN** a round has been revealed
- **WHEN** a participant attempts to set or change its final agreed estimate
- **THEN** the system denies the operation

### Requirement: Planning Poker state stays synchronized and access-controlled

The system SHALL synchronize authorized room membership, round progress, and revealed results in real time, and SHALL deny room and voting operations to identities without active membership.

#### Scenario: Members receive a reveal update

- **GIVEN** multiple authorized members are viewing an active round
- **WHEN** a moderator reveals the votes
- **THEN** all members receive the same revealed round state without refreshing

#### Scenario: Disconnected participant reconnects

- **GIVEN** a participant disconnects while a round is active
- **WHEN** they reconnect with valid membership
- **THEN** they receive the current room and round state and can continue voting if the round remains active

#### Scenario: Non-member attempts to read or mutate a room

- **GIVEN** an identity has no active membership in a Planning Poker room
- **WHEN** they request room data or attempt a room or voting operation
- **THEN** the system denies the request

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
