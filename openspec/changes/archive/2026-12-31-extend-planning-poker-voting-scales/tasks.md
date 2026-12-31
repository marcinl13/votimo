# Tasks

## 1. Add built-in scale definitions

- [x] 1.1 Add the four scale type identifiers and register them in the Convex validator; verify TypeScript accepts all new type values.
- [x] 1.2 Define exact ordered card labels and numeric values in the shared scale resolver; verify unit coverage for each scale, including value presence or absence.

## 2. Expose scales in the room experience

- [x] 2.1 Add all four choices to room creation and owner configuration selectors and add display labels; verify both selectors expose matching values and names.
- [x] 2.2 Extend scale helper types and selection logic used by E2E tests; verify each option can be selected in both flows.

## 3. Verify voting behavior

- [x] 3.1 Add E2E live-voting coverage for Powers of 2 and Linear; verify both members see the configured cards and numeric results render after reveal.
- [x] 3.2 Add E2E live-voting coverage for Priority and Effort; verify card order is shared and revealed results use non-numeric statistics behavior.
- [x] 3.3 Run the Planning Poker unit and E2E suites and resolve failures; verify the existing scales and custom scale continue to pass.
