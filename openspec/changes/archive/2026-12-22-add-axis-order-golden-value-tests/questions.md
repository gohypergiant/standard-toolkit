Snapshot: 2026-12-22T19:42:06Z @ c320c629

# Research Questions

- In `packages/geo/src/geodesy/distance.ts`, `bearing.ts`, `midpoint.ts`, and `great-circle-points.ts`, what tuple order do the public geodesy functions accept, how is that order represented in their types and documentation, and where are the tuples normalized or validated?
- In `packages/geo/src/geodesy/distance.test.ts` and `bearing.test.ts`, which known-coordinate cases already assert absolute distance and initial-bearing values, what assertion tolerances do they use, and which cases distinguish the two tuple positions?
- In `packages/geo/src/coordinates/latlon/internal/normalize.ts`, how are `LatLonTuple`, `LonLatTuple`, and `CoordinateTuple` declared, and how does TypeScript treat assignment between the two tuple types?
- In `packages/geo/src/coordinates/utm/parts.ts` and `packages/geo/src/coordinates/mgrs/parts.ts`, what tuple shape do `toUtmParts` and `toMgrsParts` consume, how do they validate input, and how do they round or format successful results?
- In `packages/geo/src/index.test.ts`, what grid-parts regression cases already cover direct parts conversion, formatted MGRS and UTM strings, valid-coordinate rendering, and out-of-range results?
- In `packages/geo/src/coordinates/utm/parts.ts` and `packages/geo/src/coordinates/mgrs/parts.ts`, what result is returned for valid but differently ordered New York coordinate numbers, including zone, hemisphere, easting, northing, and MGRS fields?
- In `packages/geo/README.md`, public exports, and generated-barrel workflow, what coordinate tuple contracts and claims are documented for consumers, and what source or export files are generated?
- In `packages/map-toolkit/src/cursor-coordinates/format-coordinate.ts`, how does `formatCoordinate` receive, normalize, and pass coordinate values to each `@accelint/geo` formatter and grid-parts converter?
- In `packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts`, which coordinate formats, exact output strings, wraparound cases, boundaries, and unavailable-grid cases are already exercised?
- In `packages/map-toolkit/src/cursor-coordinates/use-cursor-coordinates.ts` and related cursor store/types modules, where do map coordinates originate, what tuple shape do they retain, and how frequently can coordinate formatting run?
- In `packages/map-toolkit/src/shared/coordinates.ts`, what inputs does `toLonLat` accept, what output does it create, and which map-toolkit callers use it before geodesy operations?
- In `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.ts`, how do drag-event coordinates flow through store state, `toLonLat`, `deriveMeasurement`, `geoDistance`, and `geoBearing` before the hook returns values?
- In `packages/map-toolkit/src/deckgl/measurement-layer/measurement-layer.ts`, how are the default measurement label, distance units, bearing formatting, and point tuples derived before sublayers are rendered?
- In `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.test.tsx` and `measurement-layer.test.ts`, how are map drag events produced, how are hook values observed, and how is `TextLayer` label data inspected?
- In `packages/formatters/src/bearing`, what rounding, unit conversion, zero-padding, and output conventions do `formatDistance` and `formatBearing` apply to a geodesic measurement?
- In `packages/design-toolkit/src/components/coordinate-field/types.ts`, `index.tsx`, and `src/hooks/coordinate-field/use-coordinate-field-state.ts`, what is the public `CoordinateValue` shape, and how do validated values reach the `CoordinateField` `onChange` callback?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts`, how do `convertDisplaySegmentsToDD`, `convertDDToDisplaySegments`, `getAllCoordinateFormats`, and their grid conversion helpers transform data between segment arrays and `{ lat, lon }` values?
- In `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-paste.ts` and the coordinate utility parsing functions it calls, how are complete MGRS and UTM pasted strings detected, parsed, disambiguated, and applied to field state?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx` and `coordinate-utils.test.ts`, which DD, DDM, DMS, MGRS, and UTM tests assert callback values or segment arrays, and which use conditional or non-specific assertions?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-field-integration.test.tsx` and coordinate-field stories, what React Aria semantics, keyboard behavior, labels, focus behavior, or documented examples cover coordinate input and paste interactions?
- In the package manifests and TypeScript configurations for `packages/geo`, `packages/map-toolkit`, and `packages/design-toolkit`, what workspace dependency relationships, test environments, and source-versus-test typecheck commands apply to these modules?
- In root `package.json`, `turbo.json`, CI workflows, `AGENTS.md`, and `documentation/workflows.md`, what build, typecheck, test, lint, formatting, dependency-validation, changeset, and generated-file requirements apply to changes in these packages?
- In `openspec/specs/coordinate-formatting/spec.md`, `openspec/specs/bearing-range-measurement/spec.md`, and their related archived changes, what current requirements and regression guarantees govern coordinate tuple handling, grid conversion, cursor formatting, measurement output, and public API stability?
- In `EPISTEMIC-MAP.md` and `documentation/adrs/002-em-423-coordinate-triage-decisions.md`, what established findings, resolved risks, deferred work, and evidence concern coordinate values crossing package boundaries?

<!-- qrspi:complete -->
