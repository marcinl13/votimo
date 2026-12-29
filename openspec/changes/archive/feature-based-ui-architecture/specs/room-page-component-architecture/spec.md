# Spec Delta

## REMOVED Requirements

### Requirement: Reusable room components use the shared components directory

Reusable room UI components SHALL live under `src/components/` and SHALL not be placed under `src/lib/components/`.

#### Scenario: Room page needs a reusable room component

- **WHEN** a developer adds or moves a reusable room UI component
- **THEN** the component is located under `src/components/`

#### Scenario: Route imports an existing room component

- **WHEN** the room route imports a reusable room UI component
- **THEN** the import resolves to `src/components/`

**Reason**: Feature-specific UI needs to be colocated with the product behavior it implements.
**Migration**: Move feature-specific components under `src/features/<feature>/` and keep cross-feature UI under `src/components/`.

## ADDED Requirements

### Requirement: Feature-specific UI lives with its product feature

Feature-specific UI components SHALL live under their owning directory in `src/features/`. Reusable UI shared across product features SHALL live under `src/components/`.

#### Scenario: A room page needs a feature-specific component

- **WHEN** a developer adds or moves a component used by one product feature
- **THEN** the component is located under its owning directory in `src/features/`

#### Scenario: Multiple features need the same reusable UI

- **WHEN** a UI component is shared across product features
- **THEN** the component is located under `src/components/`
