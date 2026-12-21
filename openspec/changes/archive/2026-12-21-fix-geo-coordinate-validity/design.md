---
change: fix-geo-coordinate-validity
created_at: "2026-12-21T15:16:56Z"
started_at: "2026-12-21T15:45:06Z"
completed_at: "2026-12-21T17:15:32Z"
specs_touched: [coordinate-validity]
decisions:
  - id: D1
    choice: "Reject incomplete hemisphere pairs during normalization."
    rationale: "The recorded Q2 decision rejects ambiguous notation and prevents cross-half sign inference."
    alternatives: ["Infer the absent bearing from its own numeric sign", "Retain the current inference"]
  - id: D2
    choice: "Validate converted strings at the Coordinate boundary."
    rationale: "The shared validator covers all string systems and matches tuple and object behavior."
    alternatives: ["Add aggregate-range checks to DDM and DMS only", "Validate inside each toFloat implementation"]
  - id: D3
    choice: "Normalize omitted DDM minutes to zero."
    rationale: "Degrees-only DDM is accepted syntax, and zero defaulting prevents NaN conversion."
    alternatives: ["Reject the resulting NaN through final validation"]
  - id: D4
    choice: "Preserve the existing invalid Coordinate result and consumer boundary."
    rationale: "Consumers use valid as the trust boundary; existing errors, empty raw, and formatter behavior avoid migration."
    alternatives: ["Expose partial numeric values", "Add a new error shape", "Add component-specific guards"]
  - id: D5
    choice: "Measure parser performance without assuming a regression threshold."
    rationale: "Geo parsing is a documented hot path, but no baseline, limit, or approved trade-off exists."
    alternatives: ["Skip benchmarking", "Invent a percentage threshold"]
---

# Design

## Current State

See [proposal.md](./proposal.md) for motivation,
[coordinate-validity](./specs/coordinate-validity/spec.md) for the required
behavior, and [the validation-flow illustration](./design-flow.md) for the
shared string and numeric input boundary.

`packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts` normalizes
hemisphere placement and signs before the DD, DDM, and DMS parsers identify
coordinate pieces. Its one-sided-bearing paths infer a missing direction; the
right-only path derives the left direction from the right numeric sign.

`packages/geo/src/coordinates/coordinate.ts` parses string input, converts the
two halves to decimal values, and constructs formatter caches. Unlike tuple and
object inputs, this string path does not call `validateNumericCoordinate` after
conversion. Therefore a parser can return successful tokens that yield `NaN` or
an aggregate DDM/DMS value outside an axis limit.

`packages/geo/src/coordinates/latlon/degrees-decimal-minutes/parser.ts` retains
an empty minute field for degree-only input. Its conversion parses that empty
field to `NaN`; the DMS parser already defaults an empty minute field to zero.

`@accelint/design-toolkit`'s `coordinate-utils.ts` already rejects an invalid
Coordinate and reads `raw` only from a valid result. No production consumer API
or React Aria component behavior requires a change.

```text
Current string flow

input string
  -> lexical checks and bearing normalization
  -> DD/DDM/DMS/MGRS/UTM parser tokens
  -> per-half decimal conversion
  -> raw + formatter cache
  -> valid: true                 (no final numeric gate)
```

## Desired End State

All string systems enter the same final finite-number and signed-axis validation
that tuple and object inputs use. Incomplete hemisphere notation fails during
normalization, valid degree-only DDM resolves missing minutes to zero, and an
invalid result cannot expose `raw` or formatter output.

```text
Target string flow

input string
  -> lexical checks and bearing normalization
     -> reject exactly one hemisphere-bearing half
  -> parser tokens
  -> per-half decimal conversion
  -> finite + [-90, 90] / [-180, 180] validation
     -> invalid: errors + empty raw + empty formatter results
  -> raw + formatter cache + valid: true
```

The public parser signatures, configured `LATLON`/`LONLAT` ordering, supported
formats, formatter strings, and valid MGRS/UTM conversion remain unchanged.

## Goals / Non-Goals

**Goals:**

- Make `Coordinate.valid` a reliable guarantee that `raw.LAT` and `raw.LON`
  are finite and within their inclusive axis ranges.
- Reject exactly-one-hemisphere DD/DDM/DMS input without silently relocating a
  coordinate.
- Keep degrees-only DDM valid with zero minutes.
- Establish focused regression and benchmark evidence for the geo hot path.

**Non-Goals:**

- Redesign standalone parser return values or public exports.
- Change longitude normalization, geodesy grid limits, grid error handling, or
  string-formatting precision.
- Change CoordinateField's public API, React Aria wiring, focus order, keyboard
  behavior, screen-reader labels, or visual presentation.
- Define a new performance threshold without owner approval.

## Resolved Decisions

### Decision 1: Reject incomplete hemisphere pairs in normalization

**Choice:** Make the bearing-normalization stage return a parser error when
exactly one side contains `N`, `S`, `E`, or `W`; retain the existing behavior
for two explicit bearings and for two signed, bearing-free halves.

**Rationale:** The recorded Q2 owner decision rejects this ambiguous notation.
Stopping before parsing makes DD, DDM, and DMS consistent in both orders and
prevents the current right-only cross-half sign error.

**Alternatives Considered:** Infer the absent bearing from its own numeric sign
or retain the current inference. Both make a one-sided input meaningful despite
its ambiguity and conflict with Q2.

### Decision 2: Validate converted strings at the Coordinate boundary

**Choice:** After every successful string conversion has been mapped into
latitude/longitude order, reuse `validateNumericCoordinate` before constructing
the success cache or exposing `raw`.

**Rationale:** This is the single existing source of truth for finite values,
inclusive limits, and error accumulation. It covers all string systems without
changing standalone parser contracts and aligns strings with tuples and objects.

**Alternatives Considered:** Add aggregate-range checks to DDM/DMS only, or put
axis validation in each `toFloat` implementation. The first misses `NaN` and
future systems; the second duplicates axis/order knowledge and validation text.

### Decision 3: Normalize omitted DDM minutes to zero

**Choice:** Treat an omitted or empty DDM minute field as `'0'` before numeric
conversion, matching DMS's established optional-component behavior.

**Rationale:** Degree-only DDM is already accepted token syntax. Defaulting it
preserves that supported form and prevents an empty field from becoming `NaN`.

**Alternatives Considered:** Let final validation reject the resulting `NaN`.
That would make previously-supported degree-only DDM invalid rather than fixing
its conversion.

### Decision 4: Preserve invalid-result and consumer boundaries

**Choice:** Route every rejected string through the existing invalid Coordinate
result: non-empty errors, empty `raw`, and empty formatter output. Verify the
CoordinateField utility paths continue to return their existing null or generic
validation-error results.

**Rationale:** Consumers already use `valid` as the trust boundary. Keeping that
shape avoids a consumer migration and preserves React Aria validation semantics.

**Alternatives Considered:** Expose partial numeric values, add a new error
shape, or add component-specific parsing guards. Each weakens the `valid`
contract or duplicates geo validation.

### Decision 5: Measure rather than accept a parser regression

**Choice:** Add a Vitest parser benchmark for representative valid and rejected
DD/DDM/DMS strings, run it before and after implementation on the same machine,
and record the command, `hz` results, relative comparison, and environment in
the PR.

**Rationale:** Geo parsing is a documented hot path. A final validation call is
constant work, but no numeric baseline, regression limit, or performance
trade-off approval exists at this snapshot.

**Alternatives Considered:** Skip benchmarking or assert an invented percentage
limit. The first violates geo guidance; the second would create an unapproved
acceptance criterion.

**Implementation handoff:** The required post-implementation benchmark completed
on the implementation machine. The owner explicitly approved accepting the
measured valid-input throughput regressions: 2.4% for DD and 2.7% for DDM, in
exchange for the corrected `Coordinate.valid` safety contract. No general
regression threshold was established.

## Patterns to Follow

- Use `validateNumericCoordinate` in
  `packages/geo/src/coordinates/latlon/internal/validate.ts` as the shared
  finite/range validator and preserve its accumulated error behavior.
- Follow the DMS optional-component handling in
  `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/parser.ts` when
  normalizing the DDM minute field.
- Follow `coordinate.ts` tuple/object invalid-result construction so the string
  path has the same `valid`, `errors`, `raw`, and formatter-cache semantics.
- Follow `packages/predicates` `*.bench.ts` conventions, including named
  Vitest benches and `bench.compare()` where comparable cases are measured.

## Patterns to Avoid

- Do not retain or replace `fixBearings` cross-half sign inference for an
  incomplete bearing pair.
- Do not duplicate finite/range checks in individual lat/lon parser conversions
  when the Coordinate boundary can apply the shared validator once.
- Do not construct formatter caches before final string validation succeeds.
- Do not hand-edit the generated `packages/geo/src/index.ts` barrel.

## Validation and Benchmark Strategy

1. Add failing tests before production changes. Cover left-only and right-only
   letters, both orders, all DD/DDM/DMS formats, complete/no-bearing controls,
   degree-only DDM, aggregate DDM/DMS overflow, `NaN` prevention, inclusive
   `±90`/`±180` boundaries, valid MGRS/UTM, and formatter output after success.
2. Extend CoordinateField utility/component coverage only as needed to show that
   invalid geo results retain the existing generic error/null paths and that no
   path reads `raw` after failure. No component source change is planned.
3. Add a co-located geo `*.bench.ts` suite and run
   `pnpm --filter @accelint/geo run bench` before and after implementation.
   Report Vitest `hz`, comparison, and relative margin of error using the same
   machine and settings. There is no current numeric regression limit or
   approval to accept a degradation; seek approval before accepting one.
4. Run the repository verification gate in order: `pnpm run build`,
   `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and
   `pnpm run format`. Also run applicable package checks and record generated
   files. Add the approved patch changeset and documentation update.

## Accessibility and Storybook

No production CoordinateField component behavior changes. Existing React Aria
keyboard operation, focus order, `aria-invalid`, label/description/error
relationships, and screen-reader feedback remain unchanged; regression tests
will verify the established invalid-input behavior. No Storybook story changes
are planned: the existing CoordinateField validation, error-state, and
paste-handling stories continue to demonstrate that behavior.

## Risks / Trade-offs

- [Valid status changes for malformed strings] → Release as the recorded patch
  bug fix, document the affected input classes, and provide clear errors.
- [A final validation check affects a hot path] → Benchmark comparable parser
  cases; do not accept a regression without a measured result and approval.
- [The new rejection is over-broad] → Use a matrix covering exactly zero, one,
  and two hemisphere letters across both coordinate orders and three formats.
- [Consumer behavior drifts] → Test existing CoordinateField invalid paths
  rather than adding duplicate parsing logic.

## Migration Plan

1. Ship with the approved `@accelint/geo` patch changeset and release notes
   describing the corrected invalid-input behavior.
2. Consumers that relied on a formerly-valid malformed string must provide both
   hemisphere letters or use a complete signed coordinate; no API migration is
   required.
3. If rollback is required, publish a superseding patch that restores the prior
   release behavior; do not unpublish a public version.

## Open Questions

No unresolved questions.
