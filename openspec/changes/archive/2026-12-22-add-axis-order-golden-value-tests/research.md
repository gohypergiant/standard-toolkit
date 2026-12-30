Snapshot: 2026-12-22T19:53:23Z @ c320c629

# Research Findings

## 1. Geo tuple contracts, documentation, and normalization

- `distance`, `bearing`, `midpoint`, and `greatCirclePoints` accept `LonLatTuple`: `readonly [longitude: number, latitude: number]`.
  - Their JSDoc consistently documents `[longitude, latitude]` (GeoJSON order).
  - `midpoint` returns an unbranded `[number, number]`; `greatCirclePoints` returns `[number, number][]`.
  - `distance`, `bearing`, and `midpoint` delegate finite-number validation and conversion to `toSphericalPoints`. That helper destructures lon/lat, rejects only non-finite components with a caller-named `RangeError`, and constructs `LatLonSpherical(latitude, longitude)`. It deliberately does not range-check latitude or longitude.
  - `greatCirclePoints` uses the same helper, validates `segments` as a positive integer, preserves supplied endpoints, and unwraps output longitudes relative to the preceding vertex.
- `createCoordinate` accepts either tuple ordering, but requires an explicit initialization format: `LATLON` maps tuple positions to `[lat, lon]`; `LONLAT` maps them to `[lon, lat]`. It then validates numeric coordinates against inclusive latitude `[-90, 90]` and longitude `[-180, 180]`.
- `packages/geo/README.md` states that geodesy functions use `[longitude, latitude]`, explicitly calls this the reverse of its normal numeric-input order, and tells consumers to double-check the order when passing values from coordinate parsers or standalone formatters.

## 2. Existing distance and bearing golden values

`distance.test.ts` uses absolute expected values with `toBeCloseTo(..., -2)`:

- `[0, 0]` to `[0, 1]`: approximately `111195` m.
- London `[-0.1278, 51.5074]` to Paris `[2.3522, 48.8566]`: approximately `343556` m.
- Antipodal poles `[0, 90]` to `[0, -90]`: `HALF_CIRCUMFERENCE_METERS`.
- Antimeridian `[179, 0]` to `[-179, 0]`: approximately `222390` m.
- A near-antipodal pair also asserts half the circumference instead of `NaN`.

`bearing.test.ts` uses:

- Cardinal order-sensitive cases:
  - `[0, 0]` to `[0, 1]` returns `0`.
  - `[0, 0]` to `[1, 0]` is close to `90` with precision `5`.
  - `[0, 1]` to `[0, 0]` is close to `180` with precision `5`.
  - `[1, 0]` to `[0, 0]` is close to `270` with precision `5`.
- London to Paris: approximately `148.1`, with precision `0`.
- Antimeridian `[179, 0]` to `[-179, 0]`: approximately `90`, with precision `0`.
- Northeast and southwest cases assert only ranges (`0–90` and `180–270`).

The cardinal, London/Paris, and antimeridian cases distinguish the two numeric positions. A swapped pair can remain finite and geographically in range, but yields different absolute distance or bearing values.

## 3. Tuple type declarations and assignability

`packages/geo/src/coordinates/latlon/internal/normalize.ts` declares:

```ts
export type LatLonTuple = readonly [latitude: number, longitude: number];
export type LonLatTuple = readonly [longitude: number, latitude: number];
export type CoordinateTuple = LatLonTuple | LonLatTuple;
```

- The labels are editor/documentation metadata. Both tuple types are structurally the same `readonly [number, number]`.
- TypeScript therefore permits assignment between `LatLonTuple` and `LonLatTuple`; the labels do not create nominal or branded types.
- `isCoordinateTuple` verifies only an array of exactly two numeric values. It cannot infer tuple order and performs no range validation.
- `tupleToLatLon(format, tuple)` requires the caller to provide `LATLON` or `LONLAT`; it maps tuple positions accordingly and performs no range validation.
- There is no compile-time assignment test that expects cross-assignment to fail.

## 4. UTM/MGRS parts input, validation, and rendering

- `toUtmParts` and `toMgrsParts` both accept mutable `[number, number]` tuples documented as signed `[latitude, longitude]`.
- Both call the shared `isGridProjectable([lat, lon])` gate:
  - `isValidNumericCoordinate(lat, lon)` requires finite latitude/longitude within inclusive `[-90, 90]` / `[-180, 180]`.
  - `isWithinGridBand(lat)` requires inclusive `-80 <= lat <= 84`.
  - `isOnEasternAntimeridian(lon)` rejects exactly `+180`.
- Failed validation returns `{ ok: false, reason: 'out-of-range' }`; conversion exceptions are caught and mapped to the same result.
- `toUtmParts` reads the private UTM port’s fields and applies `Math.round` to easting and northing. Its successful value is:

```ts
{ zone, hemisphere: 'N' | 'S', easting, northing }
```

- `formatUtmParts` pads the zone to two digits and emits `"{zone}{hemisphere} {easting} {northing}"` without further rounding.
- `toMgrsParts` reads the private MGRS port’s fields without rounding them. Its successful value is:

```ts
{ zone, band, e100k, n100k, easting, northing }
```

- `formatMgrsParts` floors easting and northing, pads zone/easting/northing to two/five/five digits, and emits `"{zone}{band} {e100k}{n100k} {easting} {northing}"`.

## 5. Existing grid-parts regressions in `geo/src/index.test.ts`

`GRID_REGRESSION_CASES` covers direct parts conversion, legacy `Coordinate` rendering, parser tokens, and valid parsed Coordinates for:

| Coordinate `[lat, lon]` | MGRS | UTM |
| --- | --- | --- |
| `[38.8977, -77.0365]` | `18S UJ 23394 07395` | `18N 323394 4307396` |
| `[-72, -179]` | `01D DA 31030 09922` | `01S 431030 2009923` |
| `[-80, 0]` | `31C DM 41867 16915` | `31S 441868 1116915` |
| `[84, 33]` | `37X DP 30104 31736` | `37N 430105 9331737` |
| `[84, 39]` | `37X EP 00000 28093` | `37N 500000 9328094` |

The file also:

- Asserts exact UTM parts for Washington, D.C.: zone `18`, hemisphere `N`, easting `323394`, northing `4307396`.
- Asserts selected MGRS fields for Washington, D.C.: zone `18`, band `S`, e100k `U`, n100k `J`.
- Checks `toUtmParts` and `toMgrsParts` succeed for Svalbard longitude cases `[84, 9]`, `[84, 20]`, `[84, 33]`, and `[84, 39]`, but does not assert every resulting zone/band.
- Checks `84.0001`, `-80.0001`, and `+180` return the typed out-of-range result while `createCoordinate(...)(coordinate)` remains valid and its legacy `.mgrs()`/`.utm()` methods throw.
- Checks non-finite parts inputs fail, while `-180` and `179.999` remain projectable.
- Contains exact string and validity checks for the `84°N` and `80°S` legacy Coordinate renderers.

## 6. New York values in the two tuple orders

A direct execution against the current built geo output produced:

| Numeric tuple passed to grid parts | UTM result | MGRS result |
| --- | --- | --- |
| `[40.7128, -74.006]` | `{ ok: true, value: { zone: 18, hemisphere: 'N', easting: 583959, northing: 4507351 } }` | `{ ok: true, value: { zone: 18, band: 'T', e100k: 'W', n100k: 'L', easting: 83959, northing: 7350 } }` |
| `[-74.006, 40.7128]` | `{ ok: true, value: { zone: 37, hemisphere: 'S', easting: 552672, northing: 1786536 } }` | `{ ok: true, value: { zone: 37, band: 'C', e100k: 'E', n100k: 'T', easting: 52671, northing: 86535 } }` |

Both input tuples pass numeric and grid-band validation because each first position is a valid latitude and each second position is a valid longitude.

## 7. Geo consumer documentation, exports, and generated barrels

- The README documents:
  - `LatLonTuple`, `LonLatTuple`, and `CoordinateTuple`.
  - `createCoordinate` tuple input whose order follows its `LATLON` or `LONLAT` format argument.
  - Standard coordinate formatting and grid-part input as `[lat, lon]`.
  - Geodesy input as `[lon, lat]`.
  - Structured UTM/MGRS parts, grid-band limits, typed results, and map-toolkit-owned longitude normalization.
- `packages/geo/src/index.ts` is marked `THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY.` It exports coordinate parsers/formatters, parts helpers, validity functions, grid helpers, and `bearing`, `distance`, `greatCirclePoints`, and `midpoint`.
- `packages/geo/src/geodesy/index.ts` is a hand-maintained nested barrel exporting the four geodesy functions.
- `packages/geo/package.json` exposes the root entrypoint and explicit granular subpaths, including geodesy, coordinate modules, and `coordinates/latlon/internal/*` modules.
- The root `turbo.json` `index` task outputs `src/index.ts`; package `index` scripts invoke `indexer`. Repository instructions require `pnpm indexer` at the root or `pnpm index` inside a package, rather than hand-editing a root barrel.
- `tsdown.config.ts` builds source entries into `dist`, emits declarations, uses ESM and `unbundle: true`, and excludes tests, stories, benches, fixtures, and specified private geodesy-port implementation modules.

## 8. Map cursor `formatCoordinate` flow

`formatCoordinate(coord, format)` receives `[longitude, latitude]`.

1. It normalizes `coord[0]` through `normalizeLongitude`, which calls `wrap(-180, 180, lon)`.
2. It constructs `latLon` as `[coord[1], normalizedLon]`.
3. It passes that `[lat, lon]` tuple to:
   - `formatDecimalDegrees`
   - `formatDegreesDecimalMinutes`
   - `formatDegreesMinutesSeconds`
   using `{ withOrdinal: true, separator: ' / ', prefix: '', suffix: '' }`.
4. For MGRS, it calls `toMgrsParts(latLon)` and then `formatMgrsParts(result.value)`.
5. For UTM, it calls `toUtmParts(latLon)` and then `formatUtmParts(result.value)`.
6. A failed grid-parts result returns `DEFAULT_MGRS_UTM_COORDS`, equal to `--- -- ---- ----`.

It does not construct a `Coordinate` object or parse a formatted grid string.

## 9. Existing `format-coordinate.test.ts` coverage

- Exact San Francisco `[longitude, latitude]` output:
  - DD: `37.774900° N / 122.419400° W`
  - DDM: `37° 46.4940' N / 122° 25.1640' W`
  - DMS: `37° 46' 29.64″ N / 122° 25' 9.84″ W`
  - MGRS: `10S EG 51130 80998`
  - UTM: `10N 551131 4180999`
- Longitude wrapping:
  - `0 -> 0`
  - `180 -> -180`
  - `-180 -> -180`
  - `200 -> -160`
  - `-200 -> 160`
  - `540 -> -180`
  - `-540 -> -180`
  - `380 -> 20`
  - `-380 -> -20`
- Wrapped `237.5806` longitude produces the same MGRS result as San Francisco’s `-122.4194`.
- Exact grid boundary output:
  - `[0, 84]`: `31X DP 65005 29005` / `31N 465005 9329005`
  - `[0, -80]`: `31C DM 41867 16915` / `31S 441868 1116915`
  - `[9, 84]`: `33X VP 30104 31736` / `33N 430105 9331737`
  - `[33, 84]`: `37X DP 30104 31736` / `37N 430105 9331737`
- `[0, 84.001]` and `[0, -80.001]` return `--- -- ---- ----` for both grid formats.
- `[Number.NaN, 40]` returns the MGRS placeholder.

## 10. Cursor-coordinate origin, shape, and invocation frequency

- `BaseMap.handleHover` serializes deck.gl `PickingInfo` and emits `MapEvents.hover` with the map ID.
- `cursorCoordinateStore` filters hover events by map ID, passes `data.payload.info.coordinate` to `toLonLat`, and stores the resulting `[longitude, latitude] | null`.
- `CursorCoordinateState.coordinate` is explicitly typed as `[number, number] | null`, documented as `[longitude, latitude]`.
- `useCursorCoordinates`:
  - derives `{ longitude, latitude }` from stored coordinates with `useMemo`;
  - invokes the custom formatter if supplied;
  - otherwise invokes `formatCoordinate(state.coordinate, state.format)` in a second `useMemo`.
- The store calls `set({ coordinate })` for every matching hover event. There is no cursor-coordinate deduplication or throttle in this path. Formatting can therefore run after each matching hover-state update; `toLonLat` is documented as running on every hover and drag.

## 11. `toLonLat` behavior and callers

`toLonLat(value?: number[] | null)`:

- accepts a deck.gl-style array, `null`, or `undefined`;
- reads only the first two entries;
- requires both to be finite numbers;
- returns a fresh `[longitude, latitude]` tuple or `null`;
- drops any third z component.

Direct callers are:

- cursor-coordinate store, before storing hover coordinates;
- `BaseMap` drag start, drag, and drag-end event emission;
- `BaseGridLayer` pick handling;
- `MeasurementLayer.renderLayers`;
- `deriveMeasurement` in `use-measurement`.

The two callers that invoke geodesy after the guard are:

- `deriveMeasurement`, which calls `geoDistance(origin, destination)` and `geoBearing(origin, destination)`;
- `MeasurementLayer.renderLayers`, which calls `greatCirclePoints(pointA, pointB)` and, for its default label, distance and bearing functions.

## 12. Measurement drag-to-geodesy flow

- `BaseMap` receives a deck.gl drag `PickingInfo`, uses `toLonLat(info.coordinate)`, and emits plain-drag `map:dragStart` and `map:drag` payloads containing `[longitude, latitude]` and modifier state.
- `map:dragEnd` is emitted for a plain drag even when the coordinate cannot be normalized; its coordinate may be `null`.
- `measurementStore` owns subscriptions per map ID:
  - `dragStart` stores `pointA`, clears `pointB`, marks `isMeasuring`, emits `measurement:start`, disables pan, and claims measure mode.
  - `drag` stores `pointB` and emits `measurement:update`.
  - `dragEnd` completes the measurement, emits `measurement:complete` when both points exist, restores pan, and releases map mode.
- Store state types `pointA` and `pointB` as `[longitude, latitude] | null`.
- `useMeasurement` reads that state and calls `deriveMeasurement(pointA, pointB)` during each hook render.
- `deriveMeasurement` calls `toLonLat` again on both values. If either is missing or non-finite, it returns `{ distanceMeters: 0, bearingDeg: 0 }`; otherwise it passes the lon/lat tuples directly to `geoDistance` and `geoBearing`.
- `useMeasurement` returns `isMeasuring`, `pointA`, `pointB`, `distanceMeters`, and `bearingDeg`, `start`, and `clear`.

## 13. Measurement label, units, bearing, and rendered tuples

- `MeasurementLayer` defaults units to `['kilometers', 'nauticalmiles']`.
- A single valid `DistanceUnit` is preserved. Empty arrays and arrays with more than two units fall back to that dual-unit default.
- Its default label:
  1. calls `geoDistance(pointA, pointB)`;
  2. calls `geoBearing(pointA, pointB)`;
  3. calls `formatDistance(meters, units)`;
  4. calls `formatBearing(bearingDegrees)`;
  5. returns `"{distanceLabel} | BRG: {bearingLabel}"`.
- It validates incoming layer props through `toLonLat`; invalid points return no sublayers.
- It samples `greatCirclePoints(pointA, pointB)` with the default 64 segments, yielding 65 vertices.
- The `PathLayer` receives the sampled lon/lat vertices; the `ScatterplotLayer` receives the first and last vertices; `TextLayer` receives `vertices[Math.floor(vertices.length / 2)]`.
- `TextLayer` label data has the shape:

```ts
{
  position: [longitude, latitude],
  text: getLabel(pointA, pointB, units)
}
```

## 14. Measurement tests

- `use-measurement.test.tsx` uses `renderHook`, `act`, a singleton `Broadcast`, and `makeDragPayload(mapId, coordinate, modifiers)` to emit `MapEvents.dragStart`, `MapEvents.drag`, and `MapEvents.dragEnd`.
- It observes returned hook values directly:
  - London/Paris drag coordinates produce approximately `343556` m with `toBeCloseTo(..., -2)`.
  - `[0, 0]` to `[0, 1]` produces bearing `0`.
  - missing `pointB` and a non-finite stored `pointA` produce zero distance/bearing without throwing.
- `measurement-layer.test.ts` constructs `MeasurementLayer` directly and calls `renderLayers()`.
  - It checks `PathLayer`, `ScatterplotLayer`, and `TextLayer` classes and IDs.
  - It reads `TextLayer.props.data` to inspect the default-label regex, custom-label text, and midpoint position.
  - It checks 65 path vertices, endpoint tuples, antimeridian monotonicity ending at longitude `181`, and a label vertex whose latitude is close to `midpoint(newYork, tokyo)[1]`.
- `measurement-tool.test.tsx` renders `MeasurementTool`, emits the same bus payloads, and checks the rendered `measurementlayer` fiber intrinsic or its absence.

## 15. Bearing and distance formatter behavior

`@accelint/formatters/bearing`:

- `formatBearing(degrees)`:
  - rejects non-finite values with `RangeError`;
  - rounds to the nearest integer with `round(0, degrees)`;
  - wraps the integer into `[0, 360)`;
  - pads to three digits and appends `°`.
  - Examples asserted by tests: `45 -> 045°`, `0 -> 000°`, `-10 -> 350°`, `370 -> 010°`, `359.6 -> 000°`.
- `formatDistance(meters, units)`:
  - rejects non-finite meters with `RangeError`;
  - supports `kilometers`, `nauticalmiles`, `miles`, `meters`, and `feet`;
  - converts using `METERS_PER_UNIT`, rounds to one decimal with `round(1, ...)`, applies `.toFixed(1)`, and uses `DISTANCE_UNIT_SYMBOLS`;
  - accepts one unit or an array of one or two units;
  - joins dual values with ` / `;
  - rejects empty or over-two-element unit arrays and unsupported unit names.
  - Examples asserted by tests: `42300 m -> 42.3 km`, `22.8 NM` in the dual-unit example, and `0.0 km / 0.0 NM`.

## 16. CoordinateField public value and callback flow

- `CoordinateValue` is:

```ts
type CoordinateValue = {
  lat: number;
  lon: number;
};
```

- `CoordinateFieldProps.value` is `CoordinateValue | null | undefined`; `defaultValue` is `CoordinateValue`; `onChange` accepts either a React `Dispatch<SetStateAction<CoordinateValue | null>>` or a callback receiving `CoordinateValue | null`.
- `useCoordinateFieldState` holds:
  - controlled values from `value`,
  - uncontrolled values from `defaultValue`,
  - string segment values,
  - validation errors.
- When all segments are filled, input validation is debounced by 400 ms. Blur flushes a pending validation immediately.
- Successful validation:
  - calls `convertDisplaySegmentsToDD`,
  - produces `{ lat, lon }`,
  - clears errors,
  - sends the plain value to `onChange`.
- Incomplete input, invalid segments, or failed conversion send `null` to `onChange`. Invalid input also calls `onError('Invalid coordinate value', ...)`.
- A valid pasted result passes through `applyPastedCoordinate`, which converts it to the active display segments, clears validation errors, and calls `onChange(pastedValue)`.
- `useCoordinateField` schedules focus back to the first segment after a pasted value is applied.

## 17. CoordinateField conversion utilities

- `convertDisplaySegmentsToDD`:
  - converts segments to one complete coordinate string;
  - calls `createCoordinate(coordinateSystems[format], 'LATLON')`;
  - returns `{ lat: coord.raw.LAT, lon: coord.raw.LON }` only when `coord.valid` is true;
  - returns `null` for incomplete, invalid, or conversion-failing input.
- `convertDDToDisplaySegments`:
  - requires numeric, finite, axis-in-range `{ lat, lon }`;
  - DD returns signed strings, rounded to ten decimal positions, in plain decimal notation;
  - DDM/DMS map geo parts to ordered segment arrays;
  - MGRS/UTM call their `[lat, lon]` grid-parts functions and return `null` for an unavailable grid.
- Segment ordering is:
  - DD: `[lat, lon]`
  - DDM: `[latDeg, latMin, latDir, lonDeg, lonMin, lonDir]`
  - DMS: `[latDeg, latMin, latSec, latDir, lonDeg, lonMin, lonSec, lonDir]`
  - MGRS: `[zone, band, grid, easting, northing]`
  - UTM: `[zone, hemisphere, easting, northing]`
- `getAllCoordinateFormats` validates `{ lat, lon }` once and returns all five `CoordinateFormatResult` entries. DD/DDM/DMS remain valid at poles; grid failures use:

```ts
{
  value: 'MGRS and UTM unavailable for this coordinate',
  isValid: false
}
```

- It uses `toDdmParts`, `toDmsParts`, `toMgrsParts`, and `toUtmParts` for output formatting, while `parseCoordinateStringToSegments` remains a separate anchored-regex parser for strings.

## 18. CoordinateField paste detection, parsing, and application

- `isCompleteCoordinate` returns false for blank input and otherwise accepts:
  - coordinate separators or symbols,
  - two or more digit groups,
  - explicit MGRS `zone+band grid easting northing`,
  - explicit UTM `zone+hemisphere easting northing`.
- The paste hook uppercases all incoming text. It adds a leading zero only when the text begins with a one-digit MGRS zone followed immediately by a letter.
- For complete input, it prevents the browser’s default segment paste and calls `parseCoordinatePaste`.
- `parseCoordinatePaste` trims the string and tries all five geo `coordinateSystems` with `LATLON`; every valid parse creates:
  - the matching format,
  - `{ lat: LAT, lon: LON }`,
  - a display string from the corresponding `Coordinate` formatter.
- `deduplicateMatchesByLocation` retains the first match for locations equal within `COORDINATE_EPSILON` (`0.000001` on each axis).
  - One unique location is applied immediately.
  - More than one unique location opens the format-selection dialog.
  - Applying the selected dialog item sends its `{ lat, lon }` value to `applyPastedCoordinate`.
  - No matches calls `onError('Invalid coordinate format', { pastedText })`.

## 19. CoordinateField test specificity

`coordinate-field.test.tsx` and `coordinate-utils.test.ts` contain both exact and non-specific assertions.

- Exact segment-array assertions include:
  - DD, DDM, DMS, MGRS, and UTM parsing in `parseCoordinateStringToSegments`.
  - Geo-parts regression arrays for six values, including New York, `0/0`, Sydney, `84/0`, and `-80/0`.
  - New York all-format output:
    - DD: `40.7128 N / 74.006 W`
    - DDM: `40 42.768 N / 74 0.36 W`
    - DMS: `40 42 46.08 N / 74 0 21.6 W`
    - MGRS: `18T WL 83959 07350`
    - UTM: `18N 583959 4507351`
  - Carry behavior for `{ lat: 40.99999999, lon: 0 }`, producing degree `41` with zero minutes/seconds.
  - Exact generic unavailable-grid results for `{ lat: 89.999, lon: 179.999 }` and `{ lat: 0, lon: 180 }`.
- Callback-value tests:
  - DD input `40.71`, `-74.0` sends close-to lat/lon values after the 400 ms debounce.
  - Invalid DD sends `null`.
  - DD, DDM, and DMS complete-paste tests send values with explicit `toBeCloseTo` tolerances.
  - DD boundary tests assert `+90`, `-90`, `+180`, and `-180` on the callback value.
- Less-specific tests include:
  - MGRS conversion/paste commonly asserts segment count, zone/band, or truthiness of `lat` and `lon`, rather than exact values.
  - UTM paste is conditional: if `onChange` was called, it checks only truthiness; otherwise it asserts `onChange` was not called.
  - Utility UTM parse has the same conditional branch and an `expect(true).toBe(true)` fallback.
  - The generic ambiguous-input test only requires at least one match and truthy format/value/display fields.
  - Several component tests assert segment count and selected elements rather than entire arrays.

## 20. CoordinateField accessibility, keyboard, focus, and stories

`coordinate-field-integration.test.tsx` asserts:

- a field container with `role="group"`;
- forwarding of `aria-label`, `aria-describedby`, `aria-details`, `aria-required`, `aria-invalid`, `aria-disabled`, `id`, and arbitrary `data-*` attributes;
- merging custom `aria-describedby` with internal description IDs;
- label-to-group `aria-labelledby` relationships;
- description/error IDs included in `aria-describedby`;
- ref forwarding to the group div;
- `CoordinateFieldContext` prop/ref merging;
- `GroupContext`, `LabelContext`, `TextContext`, and `FieldErrorContext` wiring.

`coordinate-field.test.tsx` exercises keyboard and focus behavior:

- Tab and Shift+Tab between segments;
- Arrow Left/Right when at a segment boundary;
- Home to the first segment and End to the last;
- auto-advance at a segment’s maximum length;
- Backspace deletion and auto-retreat from an empty segment;
- select-all on focus;
- segment `aria-label` values such as `Latitude`, `Longitude`, and axis-specific segment labels;
- disabled input state and `aria-disabled`;
- format and copy buttons with accessible names.

The integration test’s “announces errors to screen readers” case asserts only that error text is rendered; it does not assert a live-region attribute or screen-reader announcement.

Stories document:

- DD/DDM/DMS/MGRS/UTM segment shapes and New York examples;
- lowercase MGRS normalization and one-digit-zone zero-padding;
- controlled/uncontrolled `{ lat, lon }` values;
- format conversions and the `+180` unavailable-grid case;
- complete-coordinate paste detection, conversion, disambiguation, and implementor-controlled paste errors;
- keyboard navigation: Tab, Shift+Tab, Arrow keys, Home, End, Backspace, and auto-advance;
- a form usage example that stores CoordinateField values in `{ lat, lon }` form.

## 21. Package dependencies, typechecking, and test environments

### `@accelint/geo`

- Has workspace development dependencies for TypeScript config and Vitest config, along with `fast-check`, `tsdown`, TypeScript, and Vitest.
- Current `package.json` has no `dependencies` or `peerDependencies` section.
- `pnpm typecheck` runs `tsc --noEmit -p tsconfig.dev.json`.
- `tsconfig.dev.json` includes all of `src`, including tests; `tsconfig.dist.json` excludes tests/stories/benches and describes shipped source.
- Architecture documentation identifies Vitest with the shared no-DOM configuration.

### `@accelint/map-toolkit`

- Declares `@accelint/geo`, `@accelint/formatters`, `@accelint/math`, `@accelint/bus`, `@accelint/constants`, `@accelint/core`, `@accelint/logger`, and related packages as workspace peers. Those packages are also development dependencies for local development/testing.
- deck.gl, MapLibre, Turf, NGA grid libraries, and related rendering dependencies are optional dependencies; React is a peer.
- `pnpm typecheck` runs `tsc --noEmit -p tsconfig.dist.json` for shipped source.
- `pnpm typecheck:dev` runs `tsc --noEmit -p tsconfig.dev.json` for tests, stories, `.storybook`, and benches.
- Vitest uses jsdom, Testing Library setup, and inlines `@deckgl-fiber-renderer` dependencies.

### `@accelint/design-toolkit`

- Declares `@accelint/geo` and its UI/foundation ecosystem packages as workspace peers and development dependencies; React 19, React Aria, and React Aria Components are peers.
- `pnpm typecheck` checks `tsconfig.dist.json`; `pnpm typecheck:dev` checks tests, stories, and Storybook through `tsconfig.dev.json`.
- Vitest uses jsdom, `vmThreads`, the package test setup, Tailwind’s Vite plugin, and `tsconfig.dev.json` for test typechecking.

## 22. Root workflow and repository requirements

- Root scripts use Turbo:
  - build: `pnpm turbo run build`
  - typecheck: `pnpm turbo run typecheck`
  - test: `pnpm turbo run test`
  - lint: `pnpm turbo run lint`
  - format: `pnpm turbo run format`
  - format check: `pnpm turbo run format:check`
  - dependency lint: `pnpm syncpack lint`
  - filesystem lint: `pnpm ls-lint`
  - package lint: `pnpm turbo run lint:package`
  - React Aria dependency lint: `pnpm zx scripts/rac-deps.ts`
  - script typecheck: `pnpm tsc --noEmit -p scripts`
- The root Turbo `build` task depends on `generate`, `index`, `^index`, and `^build`; root `index` depends on the indexer pre-build task and writes `src/index.ts`.
- CI installs dependencies, runs `pre-build`, build, typecheck, format check, lint, filesystem/dependency/React-Aria/package linting, script typechecking, and the repo test suite. Its Node 22 job builds with the development Node version first, then reruns tests on Node 22.
- `AGENTS.md` requires the verification order: build, typecheck, test, lint, format. It separately calls out `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, and `typecheck:scripts` for affected surfaces or review preparation.
- `AGENTS.md` says source changes require a changeset; docs-only, test-only, Storybook-only, and comment-only changes do not.
- `documentation/workflows.md` says work is done on a branch rather than directly on `main`, requires review/approval, and describes changesets for `src/*` or artifact-output configuration changes.
- The visual-regression and MemLab workflows run on pull requests touching `packages/design-toolkit/**`, `packages/design-foundation/**`, or `apps/next/**`.

## 23. Current OpenSpec requirements and archived coordinate changes

### Current specifications

`coordinate-formatting` requires:

- numeric DD/DDM/DMS parts functions with `'lat' | 'lon'` and hemisphere semantics, including `0 -> N/E`;
- carry after rounding, with DD/DDM/DMS defaults of `6`, `4`, and `2`;
- direct grid-parts conversion from signed `[lat, lon]`;
- UTM/MGRS result unions `{ ok: true, value } | { ok: false, reason: 'out-of-range' }`;
- no thrown grid-parts result at `+180`, while `-180` and values just below `+180` remain valid;
- inclusive `-80` and `84` grid-band edges;
- string-renderer output that remains byte-identical after composition over parts;
- map-toolkit’s `--- -- ---- ----` and design-toolkit’s unavailable-grid sentinel behavior;
- preserved CoordinateField public utility signatures and segment order;
- no new geo longitude normalization;
- plain-decimal rendering/parsing for sub-`1e-6` magnitudes.

Relevant current scenarios include Washington, D.C. UTM parts, MGRS square identifiers, `[85, 10]` out-of-range behavior, `[0, 180]` typed failure, `[-80, lon]`/`[84, lon]` success, `[84, 39]` MGRS success, and exact unchanged string output across DD/DDM/DMS/MGRS/UTM regressions.

The map-toolkit consumer scenario in this spec describes an in-band cursor position as signed `[lat, lon]`; the source declaration of `formatCoordinate` instead documents and accepts `[lon, lat]`, then creates `[lat, lon]` internally for geo formatters.

`coordinate-validity` requires:

- rejection of exactly one hemisphere letter for DD/DDM/DMS in both ordering modes;
- finite final decimal results within inclusive coordinate bounds after every string-system conversion;
- valid MGRS/UTM strings yielding finite, in-range raw values;
- zero minutes for degree-only DDM in both configured orders;
- unchanged public parser signatures/tuple return shapes and valid signed/boundary inputs.

`bearing-range-measurement` requires:

- drag measurement with great-circle meters and 0–360 initial bearing;
- raw hook values before formatter display;
- zero measurements for non-finite points;
- lifecycle events and BaseMap drag events carrying `[longitude, latitude]` coordinates;
- modifier handling, map-mode ownership, pan suppression, per-map isolation;
- default dual km/NM units, single-unit options, and zero-padded true-north bearing;
- controlled `MeasurementLayer` PathLayer/ScatterplotLayer/TextLayer composition, midpoint labels, antimeridian short-way rendering, and no output for non-finite points;
- a less-than-16.67 ms stated frame-budget scenario.

`barrel-generation` requires generated root `src/index.ts` output, excludes tests/stories and configured built-ins, type-only type re-exports, deterministic order and formatting, and byte-identical committed barrels for named repository packages.

### Archived changes

- `2026-09-16-bearing-range` introduced the original bearing/range requirements: drag lifecycle, formatting, per-map state, geodesy exports, and composite layer behavior.
- `2026-09-10-consolidate-coordinate-formatting-into-geo` introduced the structured parts layer, typed grid failure, inclusive grid boundary, direct consumer consumption, preserved segment arrays, and no geo longitude normalization.
- `2026-09-10-plain-decimal-coordinate-magnitudes` added the plain-decimal sub-`1e-6` parsing and rendering requirement.
- `2026-12-21-fix-geo-coordinate-validity` recorded one-sided hemisphere rejection, final string-result validation, degree-only DDM zero minutes, preserved invalid Coordinate shape, and a completed parser benchmark with approved valid-input throughput regressions of `2.4%` for DD and `2.7%` for DDM.
- `2026-12-21-unpatched-geo-mgrs-utm-output` recorded the private MGRS/UTM port, preserved tuple/result/fallback contracts, packed-consumer edge proof, removal of workspace patch material, and downstream map/design compatibility verification.
- `2026-12-21-fix-coordinate-tile-docs` contains no `specs/` delta directory; its research refers to preceding coordinate-formatting archives.

## 24. Epistemic-map and ADR evidence

- `documentation/adrs/002-em-423-coordinate-triage-decisions.md` is absent from the current checkout. `git log --all` for that path and its referenced evidence file returned no history.
- `EPISTEMIC-MAP.md` records EM-423 as resolved and split into EM-495 through EM-500 on 2026-12-20.
- EM-497 records the axis-order finding:
  - geodesy functions take `[lon, lat]`;
  - UTM/MGRS parts take `[lat, lon]`;
  - the tuple types are structurally identical;
  - London/Paris was recorded as `343556 m` and `148.1°` in lon/lat order versus `403584 m` and `313.1°` when swapped;
  - a reversed New York grid tuple was recorded as a successful zone `37 S` conversion.
- EM-497 states that branded tuples and object overloads remain deferred under the absent ADR’s reported Q7 decision, to be revisited if an external consumer calls both tuple families or another in-repository package needs an adapter. It identifies seam tests with duplicated golden values in geo, map-toolkit, and design-toolkit as its listed closure evidence.
- EM-501 states that the prior “no cross-package verification” claim was only partly true: map-toolkit tests use the real geo package with order-sensitive absolute assertions, but no test connects CoordinateField’s `{ lat, lon }` output to map-toolkit’s `[lon, lat]` input.
- EM-289 records the 400 ms CoordinateField validation debounce, blur flushing, and `null` behavior for incomplete/invalid edits.
- EM-495 and EM-496 describe historical parser-validity and workspace-patch risks. Their cited files and dependency descriptions predate the current package-private UTM/MGRS port:
  - the current `pnpm-workspace.yaml` has no `patchedDependencies`;
  - there is no current `patches/` directory;
  - `packages/geo/package.json` has no current `geodesy` dependency.
- EM-500 records the unresolved datum/model concern: geodesy distance/bearing/midpoint use a 6371 km spherical model, while grid conversion uses the private UTM/MGRS implementation, and no public datum parameter exists. It also records a deferred ellipsoidal-option ticket as not yet filed at that snapshot.
- EM-149 records the current policy split: `createCoordinate` rejects coordinate values outside signed bounds, grid parts reject exactly `+180`, and geodesy operations accept beyond-range longitude values because map callers can supply wrapped values.

## Semantic impact results

`sem` is available at `/Users/devin.davies/.cargo/bin/sem`. Source-qualified `sem impact` results reported:

| Entity | Definition | Direct dependencies / major dependents | Transitive impact |
| --- | --- | --- | --- |
| `distance` | `geo/src/geodesy/distance.ts:49` | `LonLatTuple`, `toSphericalPoints`, Earth radius; geo tests and barrels; MeasurementLayer at depth 2 | 23 entities, 20 tests |
| `bearing` | `geo/src/geodesy/bearing.ts:48` | `LonLatTuple`, `toSphericalPoints`; cardinal/known-coordinate tests and barrels | 19 entities, 17 tests |
| `midpoint` | `geo/src/geodesy/midpoint.ts:56` | `LonLatTuple`, `toSphericalPoints`; geodesy tests and MeasurementLayer label tests | 21 entities, 18 tests |
| `greatCirclePoints` | `geo/src/geodesy/great-circle-points.ts:59` | `LonLatTuple`, `toSphericalPoints`, segment/default/unwrap helpers; geodesy tests and barrels | 9 entities, 7 tests |
| `LatLonTuple` | `geo/src/coordinates/latlon/internal/normalize.ts:19` | Used by `CoordinateTuple`, coordinate normalization, generated/public barrels, and `createCoordinate` flow | 32 entities, 119 tests |
| `CoordinateTuple` | `geo/src/coordinates/latlon/internal/normalize.ts:25` | Depends on both tuple types; used by coordinate input, `isCoordinateTuple`, `tupleToLatLon`, and `createCoordinate` | 41 entities, 119 tests |
| `toUtmParts` | `geo/src/coordinates/utm/parts.ts:157` | `isGridProjectable`, result/value types; used by geo rendering, CoordinateField utility, and cursor formatter | 70 entities, 97 tests |
| `toMgrsParts` | `geo/src/coordinates/mgrs/parts.ts:57` | `isGridProjectable`, result/value types; used by geo rendering, CoordinateField utility, and cursor formatter | 65 entities, 97 tests |
| `formatCoordinate` | `map-toolkit/src/cursor-coordinates/format-coordinate.ts:84` | geo angular/grid formatters, normalizer, cursor constants/types; used by `useCursorCoordinates` and focused formatter tests | 64 entities, 59 tests |
| `toLonLat` | `map-toolkit/src/shared/coordinates.ts:43` | local finite check; used by cursor store, BaseMap, grid layer, measurement layer, and `deriveMeasurement` | 72 entities, 87 tests |
| `deriveMeasurement` | `map-toolkit/src/deckgl/measurement-layer/use-measurement.ts:57` | `toLonLat`; used by `useMeasurement` | 28 entities, 29 tests |
| `useCursorCoordinates` | `map-toolkit/src/cursor-coordinates/use-cursor-coordinates.ts:127` | `formatCoordinate`, cursor types, raw-coordinate builder, MapContext; used by cursor story and hook tests | 60 entities, 57 tests |
| `useMeasurement` | `map-toolkit/src/deckgl/measurement-layer/use-measurement.ts:151` | MapContext, modifier type, `deriveMeasurement`, shift zoom hook; used by MeasurementTool, stories, and tests | 29 entities, 29 tests |
| `MeasurementLayer` | `map-toolkit/src/deckgl/measurement-layer/measurement-layer.ts:163` | `MeasurementLayerProps`; used by measurement barrel and render tests | 15 entities, 13 tests |
| `formatBearing` | `formatters/src/bearing/index.ts:48` | rounding/wrapping helpers; exposed by formatter barrel and covered by formatter property tests | 4 entities, 2 tests |
| `formatDistance` | `formatters/src/bearing/index.ts:99` | `formatOne`; used by single/dual/validation tests and formatter barrel | 10 entities, 8 tests |
| `CoordinateField` | `design-toolkit/src/components/coordinate-field/index.tsx:157` | field contexts, utilities, segments, React Aria component family, copy/paste hooks | 25 entities |
| `convertDisplaySegmentsToDD` | `design-toolkit/src/components/coordinate-field/coordinate-utils.ts:602` | string formatter and `createCoordinate`; used by field state, utility tests, component tests, and exports | 45 entities, 28 tests |
| `getAllCoordinateFormats` | `design-toolkit/src/components/coordinate-field/coordinate-utils.ts:888` | format conversion helpers and numeric validator; used by CoordinateField, copy hook, tests, stories, and exports | 69 entities, 28 tests |
| `parseCoordinatePaste` | `design-toolkit/src/components/coordinate-field/coordinate-utils.ts:988` | `createCoordinate`; used by paste hook, utility tests, and exports | 29 entities, 13 tests |

<!-- qrspi:complete -->
