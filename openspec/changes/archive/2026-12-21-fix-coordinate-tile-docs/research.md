Snapshot: 2026-12-21T19:19:58Z @ da0922b1

# Research Findings

## Repository snapshot

- `openspec list --json` reports two active changes: `fix-coordinate-tile-docs` (no tasks) and `beta-experimental-releases` (54/91 tasks complete).
- The worktree already contained the untracked `openspec/changes/fix-coordinate-tile-docs/` directory. No files were changed during this research.
- `sem` is available at `/Users/devin.davies/.cargo/bin/sem`.

## `zxyToBbox` implementation, types, and usage

`packages/converters/src/zxy-to-bbox/index.ts` declares:

```ts
/** [z, x, y] */
export type ZxyTuple = [number, number, number];

/** [left, bottom, right, top] */
export type BoundingBoxTuple = [number, number, number, number];

export const zxyToBbox = (tile: ZxyTuple): BoundingBoxTuple => {
  const [x, y, z] = tile;
  // ...
};
```

- The `ZxyTuple` type comment says `[z, x, y]`, while the function destructures and its JSDoc describes `[x, y, z]` — column, row, zoom.
- `BoundingBoxTuple` is interpreted as `[left/west, bottom/south, right/east, top/north]`.
- The function JSDoc example uses `[71, 96, 8]` and yields:
  ```ts
  [-80.15625, 39.909736234537185, -78.75, 40.97989806962013]
  ```
- It implements OpenStreetMap Slippy Map/Web Mercator coordinates:
  - `west = x / 2 ** z * 360 - 180`
  - `east = (x + 1) / 2 ** z * 360 - 180`
  - `north = tileToLat(y, z)`
  - `south = tileToLat(y + 1, z)`
- `tileToLat` uses the inverse Web Mercator formula. `y = 0` is the northern edge, so this is top-origin XYZ addressing; there is no TMS row inversion.
- It has no runtime validation for finite or integral coordinates, zoom bounds, or the expected `0 <= x, y < 2 ** z` range. Out-of-range values are calculated rather than rejected; the repository’s epistemic record gives `x = 5, z = 2` as producing longitude bounds `270` through `360`.

### Existing tests

`packages/converters/src/zxy-to-bbox/index.test.ts` passes tile tuples in actual `[x, y, z]` order.

The parameterized zoom-8 assertions use `expect(bbox).toStrictEqual(expected)`:

| Input | Expected bounding box |
|---|---|
| `[71, 96, 8]` | `[-80.15625, 39.909736234537185, -78.75, 40.97989806962013]` |
| `[71, 97, 8]` | `[-80.15625, 38.82259097617712, -78.75, 39.909736234537185]` |
| `[71, 98, 8]` | `[-80.15625, 37.71859032558813, -78.75, 38.82259097617712]` |
| `[71, 99, 8]` | `[-80.15625, 36.5978891330702, -78.75, 37.71859032558813]` |
| `[72, 96, 8]` | `[-78.75, 39.909736234537185, -77.34375, 40.97989806962013]` |
| `[72, 97, 8]` | `[-78.75, 38.82259097617712, -77.34375, 39.909736234537185]` |

Other test cases:

- `[0, 0, 0]`: west `-180`, east `180`, south/north use `toBeCloseTo(..., 3)` around `-85.051` and `85.051`.
- `[0, 0, 1]`: west `-180`, east `0`, north near `85.051` at precision `3`.
- `[512, 512, 10]`: only asserts a four-element result and `east > west`; it does not assert exact bounds.
- `[1, 0, 1]`: west `0`, east `180`, north near `85.051` at precision `3`.

The test file does not test the documented `[z, x, y]` tuple order, TMS addressing, invalid tiles, or out-of-range tiles.

### Converter documentation

`packages/converters/README.md` describes this API as:

```ts
zxyToBbox(tile: ZxyTuple): BoundingBoxTuple
```

It says:

- map tile order: `(z, x, y)`;
- `ZxyTuple`: `[z, x, y]`;
- `BoundingBoxTuple`: `[west, south, east, north]`.

Its typed example is:

```ts
const tile: ZxyTuple = [8, 71, 96];
const bbox: BoundingBoxTuple = zxyToBbox(tile);
// [west, south, east, north]
```

The README gives no numeric output for the example. It documents `@accelint/converters/zxy-to-bbox` as a public subpath and links to the OSM Slippy Map naming convention.

`apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx` consistently documents `[z, x, y]`:

- Signature:
  ```ts
  function zxyToBbox(tile: ZxyTuple): BoundingBoxTuple
  type ZxyTuple = [z: number, x: number, y: number]
  ```
- Parameter table: `[z, x, y]`.
- Examples: `zxyToBbox([8, 71, 96])`, `zxyToBbox([zoom, tileX, tileY])`, and batches such as `[8, 71, 96]`.
- It describes the OSM slippy-map convention and a top-left tile origin.
- It states the bounding box uses bottom-left/south-west geographic coordinates.
- It has no example with numeric output values.

The docs page frontmatter currently identifies source `packages/converters/src/zxy-to-bbox/index.ts`, has `updated: 2026-07-14`, and contains stored source/doc hashes. The current git-object hashes differ from those stored hashes.

`EPISTEMIC-MAP.md` records both observed outcomes:

```ts
zxyToBbox([8, 71, 96])
// approximately [-180, 85.05, -180, 85.05]

zxyToBbox([71, 96, 8])
// [-80.15625, 39.909736234537185, -78.75, 40.97989806962013]
```

It also records that the function JSDoc was changed to `[x, y, z]` on 2026-12-10, while the standalone tuple comment, README, and docs page remain `[z, x, y]`; it records no in-repository production caller.

### Public entrypoints, callers, and semantic impact

Public surface:

```ts
// packages/converters/src/index.ts
export { zxyToBbox } from './zxy-to-bbox';
export type { BoundingBoxTuple, ZxyTuple } from './zxy-to-bbox';
```

`packages/converters/package.json` also publishes `./zxy-to-bbox` as a subpath.

Repository references:

- Production code: no imports or invocations outside the converter implementation.
- Tests: `packages/converters/src/zxy-to-bbox/index.test.ts`.
- Documentation:
  - `packages/converters/README.md`
  - `apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx`
  - `apps/docs/content/docs/packages/converters/index.mdx`

File-qualified semantic impact:

- `zxyToBbox` is defined at `packages/converters/src/zxy-to-bbox/index.ts:54`.
- It depends on `tileToLat`, `tileToLon`, `ZxyTuple`, and `BoundingBoxTuple`.
- Its direct dependents are the root export and six test entities; `sem` reports **7 transitively affected entities** and **6 affected tests**.
- `ZxyTuple` is at line 18; `sem` reports the root type exports, test fixture, and function as direct dependents; **11 transitively affected entities**.
- `BoundingBoxTuple` is at line 21; `sem` reports root type exports, all six expected-bbox test fixtures, the parameter table, and function as direct dependents; **17 transitively affected entities**.

## Docs index registration and applicable conventions

`apps/docs/.index.json` has this dedicated entry:

```json
{
  "source": "packages/converters/src/zxy-to-bbox/index.ts",
  "doc": "apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx",
  "entities": ["zxyToBbox"],
  "source_sha": "b901230c108c3798f91ecddcb71470b3bad99a8a",
  "doc_sha": "e94eae2be5d200039f1bef8438d81f9c733a9029",
  "updated": "2026-07-14T20:00:00.000Z"
}
```

The index top level has `version`, `generated`, and `entries`.

`scripts/validate-docs-index.js` verifies:

1. every indexed source exists;
2. every indexed document exists, except a `doc_sha: "pending"` entry;
3. every `.md` or `.mdx` below `apps/docs/content` has an index entry.

It does not compare stored hashes against current content, validate `entities` against exports, or validate page content.

Applicable documentation conventions:

- Root `AGENTS.md` requires checking `apps/docs/.index.json` before creating or moving docs and prohibits parallel documentation trees.
- `api-doc-generation` requires index entries to carry source path, document path, entity names, source SHA, document SHA, and update timestamp.
- It requires MDX frontmatter fields: `title`, `description`, `source`, `source_sha`, `doc_sha`, `deprecated` when applicable, and `updated`.
- Its scenarios require full type signatures, JSDoc-derived parameter/return/example content, language-tagged fences, and Fumadocs-compatible extensionless internal links.
- Existing API-page conventions use an exact export name for a single-export page title, begin the MDX body at `##`, and use language-tagged code fences.

## Geo validation and longitude behavior

`packages/geo/src/coordinates/utm/parts.ts` declares:

```ts
export const GRID_LATITUDE_MIN = -80;
export const GRID_LATITUDE_MAX = 84;
```

Both are inclusive. The shared grid gate is:

```ts
isGridProjectable([lat, lon])
```

It applies, in order:

1. `isValidNumericCoordinate(lat, lon)`;
2. `isWithinGridBand(lat)`, requiring `-80 <= lat <= 84`;
3. `!isOnEasternAntimeridian(lon)`, requiring `lon !== 180`.

`isValidNumericCoordinate` requires finite latitude and longitude, latitude in inclusive `[-90, 90]`, and longitude in inclusive `[-180, 180]`.

`toUtmParts` and `toMgrsParts` both use this gate and return:

```ts
{ ok: true, value: ... } | { ok: false, reason: 'out-of-range' }
```

They map both failed gates and caught conversion exceptions to `ok: false`.

Longitude behavior:

| Longitude | Geographic validation | Grid conversion behavior |
|---|---|---|
| `-180` | Valid | Projectable when latitude is in the grid band |
| `179.999` | Valid | Projectable when latitude is in the grid band |
| `+180` | Geographically valid | `{ ok: false, reason: 'out-of-range' }` |
| `190` or another outside-range value | Invalid | Rejected by numeric validation before projection |

The `+180` rejection exists because UTM zone calculation would yield nonexistent zone 61. `isOnEasternAntimeridian` is exactly `lon === 180`.

The JSDoc on `isOnEasternAntimeridian` says values beyond `±180°` “project normally,” but the current control flow rejects them earlier through `isValidNumericCoordinate`; the archived unpatched-runtime research also records that discrepancy.

`@accelint/geo` does not normalize longitude. The `coordinate-formatting` spec assigns normalization to map-toolkit; `formatCoordinate` in map-toolkit normalizes `[lon, lat]` before sending `[lat, lon]` to geo.

## Geo behavior at 84°N and historical geodesy patching

At exactly `84°N`, both direct parts APIs accept an in-range longitude:

```ts
toUtmParts([84, lon])
toMgrsParts([84, lon])
```

Current assertions include:

| Input | MGRS | UTM |
|---|---|---|
| `[84, 0]` | `31X DP 65005 29005` | `31N 465005 9329005` |
| `[84, 33]` | `37X DP 30104 31736` | `37N 430105 9331737` |
| `[84, 39]` | `37X EP 00000 28093` | `37N 500000 9328094` |

The tests also cover Svalbard longitudes `9`, `20`, `33`, and `39`.

The current MGRS and UTM parts modules import package-private implementations:

```ts
import { LatLon } from '@/geodesy/mgrs';
import { LatLon } from '@/geodesy/utm';
```

The local port:

- accepts `-80 <= lat <= 84`;
- permits Northern Hemisphere northings below `9,331,738`;
- permits Southern Hemisphere northings above `1,116,914`;
- preserves Norway/Svalbard zone exceptions;
- selects MGRS latitude bands after `Number(latlong.lat.toFixed(12))`.

Historical behavior recorded in `unpatched-geo-mgrs-utm-output`:

- Earlier code used stock `geodesy` and a workspace `geodesy@2.4.0` patch.
- The patch adjusted MGRS latitude-band rounding, northern UTM northing bounds from `9,328,094` to `9,331,738`, and southern bounds from `1,118,414` to `1,116,914`.
- Workspace-patched tests could pass while a packed consumer resolving stock `geodesy` failed at supported boundary cases.
- Current `pnpm-workspace.yaml` has no `patchedDependencies` section, the patch file is absent, and commit `da0922b1` redirected the grid conversion path to the private port.

The legacy `Coordinate` renderers retain different failure behavior from direct parts calls:

- `systemUTM.toFormat` and `systemMGRS.toFormat` call parts APIs.
- A failed result causes a `RangeError`.
- Therefore geographic coordinates at `[84.0001, 0]`, `[-80.0001, 0]`, and `[0, 180]` can be geographically valid `Coordinate` values while `.utm()` and `.mgrs()` throw; direct parts calls return the typed failure instead.

## CoordinateField grid validity and errors

`packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts` declares:

```ts
export const COORDINATE_ERROR_MESSAGES = {
  INVALID: 'Invalid coordinate',
  CONVERSION_FAILED: 'Conversion failed',
  NOT_AVAILABLE_AT_POLES: 'Not available at poles',
} as const;
```

### Grid conversion paths

`convertDDToDisplaySegments`:

- calls `toMgrsParts([lat, lon])` for MGRS and `toUtmParts([lat, lon])` for UTM;
- returns `null` for either `ok: false` result;
- produces MGRS segments with floored, zero-padded five-digit easting/northing;
- uses the geo parts’ rounded integer UTM easting/northing.

`getAllCoordinateFormats` obtains MGRS and UTM copy-popover values via `convertToGridResult`:

```ts
{
  value: COORDINATE_ERROR_MESSAGES.NOT_AVAILABLE_AT_POLES,
  isValid: false,
}
```

This is returned for every `ok: false` grid-parts result. It applies to out-of-grid latitude, exact `+180°`, non-finite input, and conversion exceptions mapped by geo to typed failure.

Other selection paths:

- `INVALID` is used for null, non-numeric, or axis-invalid input in `getAllCoordinateFormats`, and in a defensive default branch.
- `CONVERSION_FAILED` is used in `convertToFormat`’s exception catch.
- Typed MGRS/UTM input is parsed through `createCoordinate`; failure becomes `null` or literal `"Invalid coordinate value"` during field validation, rather than the popover grid-unavailable sentinel.

UI behavior:

- `packages/design-toolkit/src/components/coordinate-field/index.tsx` disables a copy button when `formatResult.isValid` is false.
- `use-coordinate-copy.ts` repeats the validity guard before clipboard writing.
- `use-coordinate-field-state.ts` emits literal `"Invalid coordinate value"` for typed validation/conversion failure.
- `useCoordinateField` prioritizes a supplied `errorMessage` prop over state validation text.

### `COORDINATE_ERROR_MESSAGES` exports and consumers

- It is defined at `coordinate-utils.ts:89`.
- It is root-exported from `packages/design-toolkit/src/index.ts`.
- There are no in-repository imports of `COORDINATE_ERROR_MESSAGES` by name outside the utility module/root barrel.
- All current message-key uses are inside `coordinate-utils.ts`.
- `sem impact` reports root-barrel exposure and **14 transitively affected entities**, all root-barrel exports in the available depth-two graph.

### CoordinateField test evidence

`coordinate-utils.test.ts` includes:

- DD-to-MGRS and DD-to-UTM segment conversion.
- MGRS and UTM round trips.
- At `+90` and `-90`, DD/DDM/DMS remain valid; MGRS/UTM return `"Not available at poles"` with `isValid: false`.
- At `+180` and `-180`, assertions only require that MGRS/UTM do not return `"Conversion failed"`; the test comments say behavior “may vary.”
- Inclusive grid-boundary cases:
  - `[84, 0]` → `31X DP 65005 29005`, `31N 465005 9329005`;
  - `[-80, 0]` → `31C DM 41867 16915`, `31S 441868 1116915`.
- `[89.999, 179.999]` returns `null` grid segments and grid copy rows with `"Not available at poles"`.

`coordinate-field.test.tsx` includes:

- five available copy buttons in the valid-coordinate popover;
- DD input acceptance at `+180` and `-180`.

No component-level test opens the popover for a grid-invalid coordinate and asserts that MGRS/UTM copy buttons are disabled.

CoordinateField documentation and stories:

- `coordinate-field.docs.mdx` documents MGRS/UTM availability through inclusive `80°S` to `84°N`, `"Not available at poles"` outside that band, and a disabled copy action.
- The docs do not state that exact `+180°` takes the same unavailable grid-output path.
- MGRS story documentation covers normalization and leading zeros.
- UTM story documentation covers format and segment constraints.
- The generic `WithError` story uses `"Invalid coordinate format"` rather than an error-message constant value.

## Map grid viewport bounds

`packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` defines module-level:

```ts
EMPTY_BOUNDS = Bounds.bounds(0, 0, 0, 0, Unit.DEGREE)
```

`getViewportBounds(viewport)`:

1. Returns `[-180, -80, 180, 84]` when `width >= 512 * 2 ** zoom`.
2. Otherwise unprojects `[0, 0]` and `[width, height]` as the NW and SE viewport corners.
3. Returns the same `EMPTY_BOUNDS` object if either point is null/undefined or if unprojection throws.
4. Detects antimeridian crossing when `nwLon > seLon`; it temporarily increases the east side by 360.
5. Uses full longitude bounds when the expanded span is at least 360° or bounds exceed `±180`.
6. Clamps latitude with literals `-80` and `84`.

The map-toolkit viewport utility does not import `GRID_LATITUDE_MIN` or `GRID_LATITUDE_MAX`.

Consumers:

- `BaseGridLayer.renderLayers()` calls `getViewportBounds` and supplies the result to each visible grid renderer.
- `mgrsDefinition` uses `createMGRSRenderer`, sets `wrapLongitude: true`, and marks zones as required.
- `garsDefinition` uses `createGARSRenderer`, sets `wrapLongitude: false`.
- The MGRS renderer calls `GridZones.getZones(bounds)` and then `grid.getLines`/`grid.getLabels`.
- The GARS renderer calls `grid.getLines`/`grid.getLabels`.

Tests in `viewport-utils.test.ts` cover:

- a world-width viewport;
- ordinary NW/SE bounds;
- null, undefined, and throwing unprojection;
- antimeridian/full longitude bounds;
- polar corner clamping to `[-80, 84]`;
- identity reuse of `EMPTY_BOUNDS`.

`coordinate-grid-layers` requires an empty layer array when bounds cannot be determined. Current `getViewportBounds` returns the zero-area `EMPTY_BOUNDS` object for unprojection failure, and `BaseGridLayer` still invokes visible renderers with that object; it returns an empty array only when `this.context.viewport` is absent.

`sem impact getViewportBounds --file .../viewport-utils.ts` reports:

- definition: `viewport-utils.ts:36`;
- dependency on `EMPTY_BOUNDS`;
- direct consumer: `BaseGridLayer.renderLayers`;
- eight direct viewport utility tests;
- **9 transitively affected entities** and **8 affected tests**.

Map docs state:

- MGRS supports zone-based geometry and antimeridian wrapping.
- GARS has a documented antimeridian-rendering limitation.
- Default MGRS and GARS stories initialize at zooms 9 and 7 respectively.

## Current OpenSpec requirements

### `coordinate-formatting`

This specification requires:

- direct grid-parts functions `toMgrsParts` and `toUtmParts`, with MGRS fields `{ zone, band, e100k, n100k, easting, northing }` and UTM fields `{ zone, hemisphere, easting, northing }`;
- a typed result `{ ok: true, value } | { ok: false, reason: 'out-of-range' }`;
- no thrown parts conversion at `+180°`;
- `[0, -180]` and longitudes below `+180°` to remain successful;
- inclusive `-80 <= lat <= 84`, including `[-80, lon]`, `[84, lon]`, and extended-zone `[84, 39]`;
- just-below-`-80` failure;
- packed consumers to convert `[-72, -179]`, `[-80, 0]`, and `[84, 39]` without unhandled dependency-conversion errors;
- legacy string renderers to compose over parts while preserving their output and established failure behavior;
- map-toolkit to use the parts APIs and its own `--- -- ---- ----` sentinel;
- design-toolkit to use geo parts while preserving public helper signatures, segment-array shapes, focus order, and screen-reader labels;
- no longitude normalization in geo.

Relevant explicit scenarios include:

- `[85, 10]` returns `{ ok: false, reason: 'out-of-range' }`;
- `[0, 180]` returns typed failure for both MGRS and UTM;
- `[-80, lon]` and `[84, lon]` return success;
- `[84, 39]` returns MGRS success;
- map-toolkit produces its sentinel outside the band;
- design-toolkit preserves helper output shapes.

### `coordinate-validity`

This specification requires:

- valid normalized coordinates to have finite, inclusive latitude `[-90, 90]` and longitude `[-180, 180]`;
- inclusive `-90 / 180` signed DD input to be valid;
- valid MGRS/UTM strings to convert into finite, in-range valid Coordinates;
- one-sided hemisphere notation to be invalid;
- degrees-only DDM to treat omitted minutes as zero.

### `coordinate-grid-layers`

This specification requires:

- GARS and MGRS geometry to be generated only for the current viewport;
- an empty layer array when viewport bounds cannot be determined;
- MGRS antimeridian wrapping;
- GARS’s known antimeridian limitation;
- MGRS GZD/100 km/10 km/1 km visibility ranges and GARS 30/15/5-minute visibility ranges;
- layer labels at configured zoom thresholds;
- public grid types and constants.

### Documentation specifications

`api-doc-generation` requires:

- generated API docs under `apps/docs/content`;
- MDX output;
- typed signatures, JSDoc content, and fenced examples;
- structured `.index.json` source/document mappings;
- staleness information from stored source hashes.

`docs-content-structure` requires:

- documentation organized under `toolkits`, `packages`, and `tooling`;
- `meta.json` navigation;
- package overview pages;
- separate API and guides subdirectories.

The current converters documentation resides under `apps/docs/content/docs/packages/converters/`, and the existing `.index.json` maps to that location.

## Package guidance and release conventions

Package guidance:

- **Converters:** read package architecture and README before changes; utilities remain pure representation-to-representation conversion; semantics changes require README examples and tests.
- **Geo:** preserve coordinate order and input shapes; keep parsing conservative; benchmark parser/formatter hot-path changes.
- **Design Toolkit:** read architecture, README, and local docs/stories for behavior changes; preserve published entrypoints and React Aria/CSS semantics.
- **Map Toolkit:** read architecture, README, and relevant docs/stories; preserve feature-scoped/subpath public APIs, optional-runtime boundaries, per-map state, and serialized event payloads; profile rendering-heavy changes and update tests/stories/docs for visible behavior.

Root policy:

- Source changes require a changeset.
- Docs-only, tests-only, Storybook-only, and comment-only changes do not require a changeset.
- Changes to public exports or published contracts require approval, stated semver impact, and a migration path.
- `.changeset/config.json` sets `access: "public"` and `baseBranch: "main"`.
- Existing geo examples use patch changesets for observable coordinate-validity and packaged MGRS/UTM-runtime behavior.
- The archived grid-storybook change records no changeset for Storybook/type-configuration-only work.

## Related active and archived OpenSpec work

Active overlap:

- `fix-coordinate-tile-docs` currently contains only the supplied research questions.
- `beta-experimental-releases` mentions coordinate packages only within its broad release workflow context; its proposal does not specify coordinate conversion, tile documentation, or grid viewport behavior.

Archived coordinate-related changes:

- `2026-12-21-fix-geo-coordinate-validity`
  - corrected one-sided hemisphere handling, final numeric validation, DDM zero-minute handling, and invalid Coordinate results;
  - explicitly excluded MGRS/UTM conversion semantics and longitude normalization.
- `2026-12-21-unpatched-geo-mgrs-utm-output`
  - moved boundary behavior from a workspace patch to package-private geo implementations;
  - preserved grid limits, tuple ordering, typed parts failures, map/design consumer behavior, and no geo normalization.
- `2026-09-10-consolidate-coordinate-formatting-into-geo`
  - introduced the geo parts-layer direction used by map-toolkit and CoordinateField.
- `2026-12-17-fix-grid-layer-storybook-rendering`
  - overlaps grid layers only through Storybook/runtime rendering.
- `2026-07-13-remove-api-subdirectory-from-docs-paths`
  - overlaps API documentation path conventions.

<!-- qrspi:complete -->
