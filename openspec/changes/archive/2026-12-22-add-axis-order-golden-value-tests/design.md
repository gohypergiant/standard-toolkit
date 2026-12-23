---
change: add-axis-order-golden-value-tests
created_at: "2026-12-22T20:00:52Z"
started_at: "2026-12-22T20:06:26Z"
completed_at: "2026-12-22T21:34:11Z"
specs_touched: [coordinate-formatting, bearing-range-measurement]
decisions:
  - id: D1
    choice: Use paired correct-order and swapped-order golden inputs
    rationale: Distinct valid outputs expose silent axis swaps without changing the type system.
    alternatives: [branded tuple types, object overloads, range-invalid inputs]
  - id: D2
    choice: Match numeric precision to each established output contract
    rationale: Floating-point geodesy needs tolerances while grid parts and rendered strings are deterministic.
    alternatives: [exact floating-point equality, broad range checks]
  - id: D3
    choice: Cover each owning boundary in its existing test suite
    rationale: Existing public paths use real workspace dependencies and retain package ownership.
    alternatives: [synthetic cross-package helper, test-only exports]
---

# Design

[View the axis-order data-flow illustration.](./axis-order-data-flow.md)

## Current State

See [proposal.md](./proposal.md) for motivation and the two delta specs for the
requirements. `LonLatTuple` and `LatLonTuple` are both structurally
`readonly [number, number]`; labels document intent but cannot prevent a swapped
assignment. The existing paths intentionally use both contracts:

```text
map hover / drag: [lon, lat]
        |
        +--> formatCoordinate --> [lat, lon] --> UTM/MGRS parts
        |
        +--> measurement state --> geo distance/bearing ([lon, lat])

CoordinateField: { lat, lon }
        |
        +--> display segments / MGRS / UTM --> geo grid parts ([lat, lon])
```

Current tests cover several known coordinates, but some MGRS/UTM and paste
assertions only check truthiness, selected fields, or a conditional callback.
They do not consistently prove the axis mapping at each package boundary.

## Desired End State

The test suites use shared, order-sensitive golden coordinates to prove existing
contracts without changing runtime code:

- `@accelint/geo` distinguishes correct and swapped London/Paris geodesy tuples
  and correct and swapped New York grid tuples with absolute expected values.
- `@accelint/map-toolkit` proves that its `[lon, lat]` cursor and drag inputs
  reach the real geo functions in their required orders.
- `@accelint/design-toolkit` proves that `{ lat, lon }` values and complete grid
  paste results preserve their correct axis values through callbacks and segment
  conversions.

Public APIs, type declarations, output formatting, React Aria semantics, and
map runtime work remain unchanged.

## Goals / Non-Goals

**Goals:**

- Replace weak axis-sensitive assertions with exact values or existing
  domain-appropriate numeric tolerances.
- Keep regressions close to the public functions and user-facing paths that
  own the relevant order conversion.
- Use real workspace package implementations instead of mocks for cross-package
  seams.

**Non-Goals:**

- No branded tuples, automatic order detection, adapters, new exports, or
  source-code changes.
- No change to geodesy's permissive range behavior, geo longitude
  normalization, grid validation, or UTM/MGRS rounding.
- No new end-to-end connection between CoordinateField and map-toolkit; they
  have no runtime adapter to exercise.

## Resolved Decisions

### Decision 1: Use paired correct-order and swapped-order golden inputs

**Choice:** Add each known coordinate alongside its position-swapped tuple when
both values remain valid input, and assert their distinct outputs.

**Rationale:** A success-only test cannot identify the semantic axis order when
both positions satisfy numeric and grid-band validation. Paired values detect
that silent failure mode without requiring a nominal type system.

**Alternatives Considered:** Branded tuple types and object overloads would
change public APIs and remain deferred; range-invalid inputs would only test
validation, not a plausible swapped-coordinate result.

### Decision 2: Match numeric precision to the established contract

**Choice:** Keep existing `toBeCloseTo(..., -2)` distance and bearing precision
patterns where applicable, and assert structured grid fields and rendered grid
strings exactly after their documented rounding rules.

**Rationale:** Great-circle values are floating-point calculations, while UTM
fields are rounded and MGRS formatting is deterministic. The resulting tests
remain stable while detecting a coordinate swap.

**Alternatives Considered:** Exact floating-point equality is brittle; broad
quadrant/range checks do not prove a known location or axis order.

### Decision 3: Cover each owning boundary without production wiring

**Choice:** Extend the existing geo, cursor/measurement, and CoordinateField
tests rather than create new adapters or test-only exports.

**Rationale:** The current test files already invoke their public paths with
real workspace dependencies. This preserves package boundaries and catches
incorrect local normalization or tuple construction.

**Alternatives Considered:** A synthetic cross-package helper would test a
relationship no runtime code owns and could conceal the actual conversion site.

## Implementation Approach

1. In `packages/geo/src/geodesy/distance.test.ts` and `bearing.test.ts`, make
   the London `[-0.1278, 51.5074]` to Paris `[2.3522, 48.8566]` values explicit:
   about `343556` m and `148.1°`, respectively. Pair them with their swapped
   order, which yields the distinct finite values about `403584` m and `313.1°`.
2. In `packages/geo/src/index.test.ts`, add the New York grid-parts pair. The
   latitude-first tuple `[40.7128, -74.006]` must yield UTM zone `18`,
   hemisphere `N`, easting `583959`, northing `4507351`, and MGRS `18T WL
   83959 07350`. The swapped tuple must instead yield its successful zone-`37`
   southern result and distinct MGRS fields.
3. In `packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts`,
   assert New York from a longitude-first `[-74.006, 40.7128]` input renders
   the expected grid strings after `formatCoordinate` builds the internal
   latitude-first tuple. In `use-measurement.test.tsx` and, when label coverage
   is needed, `measurement-layer.test.ts`, drive the existing drag path with
   longitude-first known points and retain the absolute geo outputs.
4. In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.test.ts`
   and `coordinate-field.test.tsx`, replace conditional/truthy grid assertions
   for the New York MGRS/UTM conversions and complete pastes with exact segment
   arrays and `{ lat, lon }` callback values using a grid-precision tolerance.

## Patterns to Follow

- Use the existing `GRID_REGRESSION_CASES` structure in
  `packages/geo/src/index.test.ts` for direct parts, rendered string, and
  boundary coverage.
- Use `makeDragPayload` in
  `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.test.tsx`
  so the regression follows the real bus event flow.
- Use Testing Library's existing callback and keyboard interactions in
  `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx`;
  use `toBeCloseTo` for parsed grid coordinates rather than truthiness.

## Patterns to Avoid

- Do not change source code, validation, tuple types, or exports merely to make
  a test easier to write.
- Do not replace golden expectations with broad quadrant, range, or truthy
  assertions; they cannot detect this regression.
- Do not bypass `formatCoordinate`, the measurement drag flow, or
  CoordinateField paste/state behavior with a test-only conversion path.

## Performance Implications

`formatCoordinate` and measurement calculations are map interaction hot paths
with a 16.67 ms frame budget. This change adds test assertions only: it creates
no production allocations, branches, formatting calls, or layer updates, so it
has no runtime frame-budget impact and needs no performance benchmark.

## Accessibility and Storybook

CoordinateField behavior is unchanged. Existing React Aria group semantics,
accessible segment labels, keyboard navigation, focus restoration, and error
feedback must remain covered by the existing tests; new assertions only tighten
coordinate values delivered through the existing callback and paste paths.

No Storybook stories change because there is no user-visible component change.
The existing CoordinateField format and paste stories remain the applicable
interactive examples.

## Risks / Trade-offs

- **Golden values drift with an intentional geodesy or grid-port replacement**
  → update values only in a separately approved behavior change and preserve
  the paired order assertion.
- **MGRS/UTM parsing has finite grid precision** → assert exact emitted
  segments/strings and use a documented coordinate tolerance after a grid paste.
- **Duplicated goldens can become inconsistent** → retain the same named
  locations and expected values across packages, with each test asserting only
  the boundary it owns.

## Migration Plan

No migration or rollout is required. Run focused package tests during
implementation, then the repository verification gate. Rollback consists of
reverting the test and OpenSpec artifact changes; no deployed behavior changes.
No changeset is required for this tests-and-specification-only work.

## Open Questions

No unresolved questions.
