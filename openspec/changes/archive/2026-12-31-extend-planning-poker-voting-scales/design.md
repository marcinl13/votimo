# Design

## Context

See proposal.md for motivation and specs/planning-poker/spec.md for the updated user-facing contract. Built-in scale definitions currently feed a shared type validator, a central resolver, two UI selectors, a display-name map, and tests. The result logic already distinguishes cards with numeric values from ordered non-numeric cards.

## Goals / Non-Goals

**Goals:**

- Keep each scale's type, display name, card labels, numeric values, and order consistent across room creation, owner configuration, persisted room state, and voting results.
- Preserve existing numeric statistics for numeric scales and configured-order range behavior for non-numeric scales.
- Extend the existing scale test paths so each built-in scale is checked at resolution and through a live guest vote.

**Non-Goals:**

- Changing the behavior or validation rules of custom scales.
- Changing voting statistics, round lifecycle, or the meaning of an existing scale.
- Adding configurable scales or scale localization.

## Decisions

- Add four explicit built-in type identifiers to the shared voting scale constants and validator. Keep the existing built-in resolver as the single source for ordered card values; assign numeric values to Powers of 2 and Linear, and labels without numeric values to Priority and Effort.
- Expose the same four choices in both room creation and owner scale configuration, and add their display labels to the scale summary mapping. Keep existing identifiers and labels stable.
- Verify scale resolution with unit coverage for exact labels, values, and order. Exercise creation and live voting in E2E coverage for each new type, including asserting that both members see the same cards and that revealed statistics follow numeric or non-numeric behavior as appropriate.
- Alternatives considered: implement these choices as Custom presets, or add them as built-ins. Built-ins are preferred because the options are fixed and common, and central definitions prevent setup drift while allowing the application to apply the existing result semantics consistently.

## Risks / Trade-offs

- [Adding a type in only one layer could make room creation and room configuration disagree] -> Update the shared validator, resolver, both selectors, display labels, and tests together.
- [Priority and Effort labels have no numeric meaning, while numeric statistics depend on values] -> Store them as ordered labels without numeric values and verify the existing non-numeric result path.
- [More built-in choices lengthen selectors] -> Preserve clear human-readable labels and use the same order in both selectors.

## Migration Plan

No data migration is expected. Existing persisted scale type identifiers and room snapshots remain unchanged. Deploy the application with the added built-in types; rollback removes the new choices while preserving existing stored values.
