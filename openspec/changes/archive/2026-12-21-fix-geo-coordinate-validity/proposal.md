# Proposal

## Why

Ticket `PROJECT-002` identifies cases where `@accelint/geo` accepts a malformed
coordinate string as `valid: true`, then exposes `NaN` or a latitude/longitude
outside its supported axis range through `raw`. One-sided hemisphere notation
can also derive the other coordinate's sign from the wrong half, making an
ambiguous input silently change location.

## What Changes

- Reject DD, DDM, and DMS strings with a hemisphere letter on only one
  coordinate half in either `LATLON` or `LONLAT` order. This follows the
  recorded Q2 decision to reject ambiguous one-sided hemisphere notation.
- Preserve degrees-only DDM as a valid zero-minute value instead of allowing an
  empty minute token to convert to `NaN`.
- Validate the finite, final decimal latitude and longitude produced by every
  successful string-system conversion before `createCoordinate` returns
  `valid: true`, using the same inclusive `[-90, 90]` and `[-180, 180]` rules
  already applied to tuple and object input.
- Reject DDM/DMS component combinations whose post-conversion aggregate exceeds
  the latitude or longitude range, even when each individual component passes.
- Add regression coverage for the affected formats, input orderings, boundaries,
  valid grid strings, and CoordinateField's existing invalid-result handling.
- Add a geo parser benchmark following repository conventions and record
  before/after results in the implementation PR. No numeric regression limit or
  approved performance trade-off exists today; none will be assumed.
- Update the `@accelint/geo` validity and error documentation and add a patch
  changeset that calls out formerly-valid one-sided hemisphere, aggregate
  out-of-range, and degrees-only DDM `NaN` inputs.

### Scope Boundaries

Out of scope: changes to public parser signatures, coordinate format output,
longitude normalization, MGRS/UTM conversion semantics, CoordinateField's
public API or React Aria behavior, new dependencies, and a numeric benchmark
regression threshold.

## Capabilities

### New Capabilities

- `coordinate-validity`: Defines when coordinate strings may produce a valid
  normalized `Coordinate`, including hemisphere completeness, final numeric
  validation, and error signaling.

### Modified Capabilities

- None.

## Impact

- **Workspace package touched:** `@accelint/geo` — lat/lon normalization,
  `createCoordinate` string validation, regression tests, benchmark, README/API
  documentation, and a patch changeset.
- **Known downstream dependent:** `@accelint/design-toolkit`'s CoordinateField
  already branches on `coord.valid` and reads `raw` only after success. Its
  invalid-result behavior will receive regression coverage; no public UI or
  accessibility contract changes.
- **Published compatibility:** no exported signature changes. Some malformed or
  out-of-range strings that previously returned `valid: true` will return
  `valid: false` with errors. The recorded Q4 decision approves this
  backward-compatible bug fix as a **patch** release of `@accelint/geo`.
