Snapshot: 2026-12-21T15:05:42Z @ 6e4d5dad

# Research Questions

- In `tickets/` and any linked owner-decision record for PROJECT-001, what decision is recorded for Q2 about coordinate strings where only one side contains an `N`, `S`, `E`, or `W` hemisphere letter?
- In the PROJECT-001 decision record and repository release guidance, what approval or semver decision is recorded for Q4 concerning behavior changes in `@accelint/geo` parsing?
- In the PROJECT-001 decision record and related performance guidance, what parser-benchmark regression limit, metric, and approval record currently exist for `@accelint/geo`?
- In `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts`, how are hemisphere letters moved, inferred, and reconciled with numeric signs for `LATLON` and `LONLAT` inputs?
- In `fix-bearings.ts` and its callers, what tokens and errors result when only the left coordinate half has a hemisphere letter, only the right half has one, both halves have one, or neither half has one?
- In the git history for `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts`, including commit `6c23f315` and its associated pull request or issue, what documented intent exists for one-sided hemisphere notation?
- Across the Decimal Degrees, Degrees Decimal Minutes, and Degrees Minutes Seconds parsers in `packages/geo/src/coordinates/latlon/`, how do one-sided hemisphere strings with signed and unsigned opposite halves parse in both `LATLON` and `LONLAT` order?
- In `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/parser.ts`, how do `identifyPieces` and `identifyErrors` represent and process a coordinate half containing degrees with no minutes token?
- How do the defaulting and validation paths in `degrees-decimal-minutes/parser.ts` differ from those in `degrees-minutes-seconds/parser.ts` for omitted, `undefined`, and empty-string degree, minute, and second fields?
- In `packages/geo/src/coordinates/latlon/internal/in-range.ts` and `in-range.test.ts`, what behavior is defined for empty strings, non-numeric strings, mixed numeric strings, negative values, and values at or beyond the supplied limit?
- Which current parser tests in `packages/geo/src/coordinates/latlon/**` cover degrees-only DDM notation, omitted minute or second components, signed values without hemisphere letters, and output formatting after parsing?
- In `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/parser.ts` and `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/parser.ts`, what per-component limits are checked before conversion to decimal degrees, and how are those checks related to the final latitude and longitude magnitudes?
- In `packages/geo/src/coordinates/coordinate.ts`, how does `createCoordinate` normalize string, tuple, and object inputs into `raw`, `errors`, `valid`, and formatter cache values?
- In `packages/geo/src/coordinates/coordinate.ts`, where is `validateNumericCoordinate` called for tuple and object inputs, and what validation and error handling apply after a string system parser produces tokens and `toFloat` values?
- In `packages/geo/src/coordinates/latlon/internal/validate.ts`, what finite-number and signed-range guarantees, error-message formats, and boundary inclusivity rules do `validateNumericCoordinate`, `validateSignedRange`, and `isValidNumericCoordinate` define?
- For every member of `coordinateSystems` in `packages/geo/src/coordinates/coordinate.ts`, what values can its `parse` and `toFloat` implementations return for malformed, non-finite, or out-of-range string inputs?
- In the MGRS and UTM parser and system modules under `packages/geo/src/coordinates/`, how are valid parsed grid strings converted to latitude and longitude, and what errors or exceptional cases can occur during that conversion?
- In `packages/geo/src/index.ts`, package exports, README, and subpath-export declarations, what are the public contracts of `parseDecimalDegrees`, `parseDegreesDecimalMinutes`, `parseDegreesMinutesSeconds`, and `createCoordinate`, including their respective error and validity signals?
- What behavior do the standalone DD, DDM, and DMS parser exports currently provide for coordinates whose final decimal latitude or longitude is outside the normal axis range?
- In `packages/geo/src/index.test.ts` and the parser test files, which valid-input matrices, boundary cases, round trips, raw-value assertions, and invalid-result shapes currently establish compatibility for DD, DDM, DMS, MGRS, UTM, tuples, and objects?
- Which current `@accelint/geo` tests cover `+27.5916 , -099.4523`, `0.0000001 N / 0 E`, exact `±90`/`±180` boundaries, valid MGRS or UTM strings, and decimal-degree values outside the latitude range?
- Across the workspace, which consumers call `createCoordinate`, inspect `coord.valid`, and then use `coord.raw`, `coord.dd()`, `coord.ddm()`, or `coord.dms()`?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts`, how do the coordinate-segment conversion, validation, and paste-processing paths handle a coordinate returned as invalid, and how do they consume `raw` after a valid result?
- What tests, stories, or documentation in `packages/design-toolkit` establish the coordinate-field behavior for parsed coordinate strings and validation errors?
- In `packages/geo/README.md`, `packages/geo/ARCHITECTURE.md`, and applicable API documentation, how are `Coordinate.valid`, `Coordinate.errors`, `Coordinate.raw`, parser validation, and supported coordinate formats described today?
- In `openspec/specs/coordinate-formatting/spec.md` and related archived changes, what current requirements or scenarios cover parsing, numeric validation, plain-decimal magnitudes, coordinate boundaries, and coordinate-field consumers?
- Which active OpenSpec changes and archived geo-related changes modify or describe the same parsing, validation, release, documentation, or consumer surfaces?
- In the root and `packages/geo` `AGENTS.md` files, `openspec/config.yaml`, CI workflows, and package scripts, what test-first, typecheck, build, lint, format, benchmark, changeset, and verification conventions apply to changes in `packages/geo`?
- What existing `*.bench.ts` conventions and Vitest benchmark configuration are used in this repository, particularly in `packages/predicates`, and what does the installed Vitest version document about benchmarking parser functions and recording comparable results?
- In `.changeset` configuration, repository workflow documentation, and recent `@accelint/geo` changesets, how are patch changesets written for observable parsing or validation behavior changes, including consumer-facing compatibility notes?

<!-- qrspi:complete -->
