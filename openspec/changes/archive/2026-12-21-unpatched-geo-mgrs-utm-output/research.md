Snapshot: 2026-12-21T17:38:23Z @ d46b109a

# Research Findings

## Current grid-parts and formatter behavior

### `toMgrsParts`

`packages/geo/src/coordinates/mgrs/parts.ts:57-84` accepts a typed `[latitude, longitude]` tuple. It calls `isGridProjectable([lat, lon])` before calling geodesy. A non-projectable tuple returns:

```ts
{ ok: false, reason: 'out-of-range' }
```

`isGridProjectable` uses `isValidNumericCoordinate`, so current implementation requires finite values, latitude in `[-90, 90]`, and longitude in `[-180, 180]`; it further requires latitude in the inclusive grid band `[-80, 84]` and rejects longitude exactly `180`.

On success, it constructs `new LatLon(lat, lon).toUtm().toMgrs()` from `geodesy/mgrs` and returns the direct fields:

```ts
{
  ok: true,
  value: {
    zone: mgrs.zone,
    band: mgrs.band,
    e100k: mgrs.e100k,
    n100k: mgrs.n100k,
    easting: mgrs.easting,
    northing: mgrs.northing,
  },
}
```

The `catch` maps every geodesy exception, including MGRS’s UTM-bound revalidation failures, to the same `{ ok: false, reason: 'out-of-range' }` result. `formatMgrsParts` floors easting/northing, pads the zone and metre components, and renders `ZZB SS EEEEE NNNNN`.

The current MGRS-parts source documents easting/northing as geodesy’s within-square values before truncation. The current canonical spec says grid easting/northing are rounded integers; the code returns the fields as received and rounds only during rendering.

### `toUtmParts` and grid validity helpers

`packages/geo/src/coordinates/utm/parts.ts` defines:

```ts
GRID_LATITUDE_MIN = -80
GRID_LATITUDE_MAX = 84

type GridPartsResult<Value> =
  | { ok: true; value: Value }
  | { ok: false; reason: 'out-of-range' }
```

- `isWithinGridBand(lat)` is `lat >= -80 && lat <= 84`.
- `isOnEasternAntimeridian(lon)` is `lon === 180`.
- `isGridProjectable([lat, lon])` requires:
  1. `isValidNumericCoordinate(lat, lon)`;
  2. latitude inside `[-80, 84]`;
  3. longitude other than exactly `+180`.

`isValidNumericCoordinate` is implemented in `coordinates/latlon/internal/validate.ts:124-133`; it rejects non-finite numbers and any longitude outside `[-180, 180]`. This is stricter than the JSDoc sentence in `isOnEasternAntimeridian` that says values beyond `±180` project normally; such values do not pass the shared gate.

`toUtmParts` calls `new LatLon(lat, lon).toUtm()` only after that gate. It returns:

```ts
{
  ok: true,
  value: {
    zone: utm.zone,
    hemisphere: utm.hemisphere as 'N' | 'S',
    easting: Math.round(utm.easting),
    northing: Math.round(utm.northing),
  },
}
```

Any exception maps to `{ ok: false, reason: 'out-of-range' }`. `formatUtmParts` pads only the zone and renders `ZZH easting northing`.

### Legacy MGRS/UTM systems and `Coordinate`

`systemMGRS.toFormat` and `systemUTM.toFormat` (`mgrs/system.ts:60-79`, `utm/system.ts:50-69`) derive `LAT` and `LON` from the requested `Format`, call their corresponding parts converter, and render with `formatMgrsParts` or `formatUtmParts`.

Unlike the parts APIs, both legacy systems throw a `RangeError` when the parts result is not `ok`:

```text
Coordinate [LAT, LON] cannot be represented in MGRS/UTM
(outside 80°S–84°N, on the +180° antimeridian, or not finite).
```

`createCoordinate` (`coordinates/coordinate.ts`) first normalizes string, tuple, or object input into decimal `{ LAT, LON }`:

- String input calls the selected system parser, converts parser tokens with `toFloat`, then validates the final decimal values with `validateNumericCoordinate`.
- Tuple and object input are validated directly with the same numeric validator.
- Parser failures and invalid numeric values produce `valid: false`, a non-empty `errors` array, `{}` for `raw`, and formatters that return `''`.
- A numerically valid `Coordinate` at latitude `85`, `-81`, or longitude `+180` remains `valid: true`, because those are valid geographic coordinates. Calling `.mgrs()` or `.utm()` then reaches the legacy system and throws its `RangeError`.
- Formatting is cached per coordinate system and ordering. The initial input is cached for MGRS; other systems cache normalized parser tokens.

`EPISTEMIC-MAP.md:956-970` records this as EM-134 and states that no current geo test directly asserts the legacy facade `RangeError`.

### MGRS parsing

`parseMGRS` (`mgrs/parser.ts:120-128`) attempts:

```ts
Mgrs.parse(input).toUtm().toLatLon()
```

It then passes `"lat / lon"` to the shared `parse(..., 'LATLON')` function. Any thrown conversion or parser error discards the original geodesy exception and calls `detailedErrors(input)`.

The fallback normalizes whitespace and validates:

- non-empty input;
- zone number `1..60`;
- latitude band matching `[C-HJ-NP-X]`;
- 100 km square letters matching `[A-HJ-NP-Z]*`;
- positive easting and northing.

It returns a `ParseResults` tuple of `[[], ['[ERROR] …; expected format DDZ AA DDD DDD.']]`.

### UTM parsing

`parseUTM` (`utm/parser.ts:112-126`) first rewrites an adjacent zone/hemisphere with trailing whitespace, such as `18N 585628 4511644`, to `18 N 585628 4511644`. It then calls:

```ts
Utm.parse(normalized).toLatLon()
```

and passes `"lat / lon"` through the shared LATLON parser.

On any exception, `detailedErrors(input)` normalizes whitespace and validates:

- zone `1..60`;
- hemisphere `[NS]`;
- presence-style easting and northing checks.

The fallback returns `[[], ['[ERROR] …; expected format ZZ N|S DDD DDD.']]`. Both grid parsers retain `any` for their unused format parameter.

## Public API and publication surface

`packages/geo/src/index.ts` exports at the package root:

- `coordinateSystems`, `createCoordinate`;
- `parseMGRS`, `parseUTM`;
- `toMgrsParts`, `formatMgrsParts`, `MgrsParts`;
- `toUtmParts`, `formatUtmParts`, `UtmParts`, `GridPartsResult`;
- `GRID_LATITUDE_MIN`, `GRID_LATITUDE_MAX`;
- `isWithinGridBand`, `isOnEasternAntimeridian`, `isGridProjectable`;
- DD/DDM/DMS formatters, parsers, parts functions, numeric validation helpers, and geodesy helpers.

`packages/geo/package.json` has published subpath exports for:

```text
@accelint/geo/coordinates/coordinate
@accelint/geo/coordinates/mgrs/parser
@accelint/geo/coordinates/mgrs/parts
@accelint/geo/coordinates/mgrs/system
@accelint/geo/coordinates/utm/parser
@accelint/geo/coordinates/utm/parts
@accelint/geo/coordinates/utm/system
```

It also exports individual lat/lon formatter, parser, system, and internal built modules. The package publishes `dist/**`, `catalog-info.yaml`, `CHANGELOG.md`, `package.json`, and `README.md`; source, tests, `pnpm-workspace.yaml`, the lockfile, and `patches/geodesy@2.4.0.patch` are not in `files`.

`geodesy` is a runtime dependency declared as `^2.4.0`; `@types/geodesy` is also under `dependencies`. `@accelint/geo` is ESM-only, public, has `sideEffects: false`, and targets Node `>=22`.

`packages/geo/tsdown.config.ts` emits ESM declarations and source maps with `unbundle: true`, `platform: 'neutral'`, and no explicit `external` setting. Existing built files retain bare geodesy specifiers:

```text
dist/coordinates/mgrs/parser.js  -> geodesy/mgrs
dist/coordinates/mgrs/parts.js   -> geodesy/mgrs
dist/coordinates/utm/parser.js   -> geodesy/utm
dist/coordinates/utm/parts.js    -> geodesy/utm
dist/geodesy/to-spherical-points.js -> geodesy/latlon-spherical
```

The installed `geodesy@2.4.0` package is ESM and has no `exports` map. Native Node ESM does not append `.js` to bare extensionless subpaths: direct `import('geodesy/utm')` failed with `ERR_MODULE_NOT_FOUND`, while `import('geodesy/utm.js')` succeeded. Existing Vitest/Vite resolution handles the source imports; `pnpm --dir packages/geo exec vitest run src/index.test.ts --coverage.enabled=false --reporter=dot` passed one test file with 878 tests. No independent Node-consumer or non-Vite bundler test was found.

A `pnpm pack --dry-run` inspection found the package contents listed above plus the automatically included license. A clean consumer receives the external `geodesy: "^2.4.0"` dependency declaration and unbundled bare imports, but no pnpm patch-registration material.

## Current test coverage

### Geo parts and formatting

`packages/geo/src/index.test.ts:64-172` covers:

| Input / condition | Expected behavior |
|---|---|
| `84 N / 0 E` | `31X DP 65005 29005`; `31N 465005 9329005` |
| `80 S / 0 E` | `31C DM 41867 16915`; `31S 441868 1116915` |
| `toUtmParts([38.8977, -77.0365])` | `{ ok: true, value: { zone: 18, hemisphere: 'N', easting: 323394, northing: 4307396 } }` |
| `toMgrsParts([38.8977, -77.0365])` | checks zone `18`, band `S`, `e100k: U`, `n100k: J` |
| `[84, 0]`, `[-80, 0]`, `[84, 9]`, `[84, 20]`, `[84, 33]` | both parts APIs return `ok: true` |
| `[84.0001, 0]`, `[-80.0001, 0]` | both parts APIs return `{ ok: false, reason: 'out-of-range' }` |
| `[NaN, 0]`, `[0, Infinity]` | respective parts result has `ok: false` |
| `[0, 180]` | both parts APIs return `{ ok: false, reason: 'out-of-range' }` |
| `[0, -180]`, `[0, 179.999]` | both parts APIs return `ok: true` |

The same test file covers valid MGRS parsing of `30U WB 85358 69660`, valid UTM parsing of `30 N 585358 5669660` and `18 N 585628 4511322`, MGRS/UTM fallback errors, and malformed 50,000-digit MGRS/UTM inputs that must return empty tokens in under 500 ms.

`packages/geo/src/coordinates/mgrs/system.test.ts` includes six successful two-digit-zone MGRS parse cases, including:

```text
30U WB 85358 69660
46T BQ 63553 87329
31N AA 66021 00000
33T WN 08400 78900
15S WC 80800 17500
10S EG 57219 43918
```

It asserts that `4Q FJ 12345 67890` fails with an invalid latitude-band fallback error; stock geodesy 2.4.0 does not accept single-digit MGRS zones.

### Distinct current error forms

- Structured grid conversion failure is asserted as `{ ok: false, reason: 'out-of-range' }` in `index.test.ts`.
- Invalid parser results are asserted as an empty token array plus a detailed `[ERROR]` string.
- Invalid `Coordinate` values are asserted with `valid: false`, `raw: {}`, non-empty errors, and empty `dd()`, `ddm()`, `dms()`, `mgrs()`, and `utm()` strings.
- `RangeError` is implemented by the legacy MGRS/UTM `toFormat` methods for a valid geographic coordinate outside the grid range, but no current test calls `.mgrs()` or `.utm()` in that case and asserts the exception.
- No current grid-specific test asserts an empty formatted grid string for a geographically valid but unprojectable coordinate. The empty-string assertions apply to already-invalid `Coordinate` values.
- `RangeError` tests in `packages/geo/src/geodesy/*.test.ts` cover the separate spherical helpers’ non-finite `[longitude, latitude]` inputs, not MGRS/UTM formatting.

### Parameterized and generated-coordinate patterns

- Grid-edge coverage is table-driven through `it.each` in `index.test.ts`.
- Cursor longitude normalization is table-driven for `180`, `-180`, `200`, `-200`, `540`, `-540`, `380`, and `-380`.
- `fast-check` occurs in the spherical geodesy tests only. Fixtures generate finite longitude in `[-180, 180]`, finite latitude in `[-90, 90]`, and `[longitude, latitude]` tuples.
- Properties cover bearing range, distance symmetry and longitude-plus-360 invariance, midpoint equidistance/range, and great-circle segment spacing. No fast-check property generates or round-trips MGRS/UTM values, exercises latitude-band transitions, or verifies Norway/Svalbard grid zones.

## Map Toolkit consumer

`formatCoordinate` accepts `[longitude, latitude]`, normalizes longitude with `wrap(-180, 180, longitude)`, and sends `[latitude, normalizedLongitude]` to geo.

- DD/DDM/DMS use geo’s string formatters with ordinal output options.
- MGRS calls `toMgrsParts` and then `formatMgrsParts`.
- UTM calls `toUtmParts` and then `formatUtmParts`.
- Any failed grid result becomes `DEFAULT_MGRS_UTM_COORDS`, the literal:

```text
--- -- ---- ----
```

The current map formatter has no independent latitude-band guard.

`format-coordinate.test.ts` asserts these San Francisco outputs for `[-122.4194, 37.7749]`:

```text
DD:   37.774900° N / 122.419400° W
DDM:  37° 46.4940' N / 122° 25.1640' W
DMS:  37° 46' 29.64″ N / 122° 25' 9.84″ W
MGRS: 10S EG 51130 80998
UTM:  10N 551131 4180999
```

It also pins:

| `[longitude, latitude]` | MGRS | UTM |
|---|---|---|
| `[0, 84]` | `31X DP 65005 29005` | `31N 465005 9329005` |
| `[0, -80]` | `31C DM 41867 16915` | `31S 441868 1116915` |
| `[9, 84]` | `33X VP 30104 31736` | `33N 430105 9331737` |
| `[33, 84]` | `37X DP 30104 31736` | `37N 430105 9331737` |

`[0, 84.001]`, `[0, -80.001]`, and `[NaN, 40]` use the grid placeholder. The hook tests preserve raw coordinates when grid display falls back, check the inclusive `-80` and `84` UTM boundaries, and check MGRS/UTM regex shapes.

## Design Toolkit consumer

`coordinate-utils.ts` imports geo’s MGRS/UTM parts modules through direct published subpaths.

- `formatSegmentsToCoordinateString` constructs:
  - MGRS: `[zone, band, grid, easting, northing]` to `zone+band grid easting northing`;
  - UTM: `[zone, hemisphere, easting, northing]` to `zone+hemisphere easting northing`.
- `convertDisplaySegmentsToDD` sends that string into `createCoordinate(coordinateSystems[format], 'LATLON')` and returns `{ lat: raw.LAT, lon: raw.LON }` only when `Coordinate.valid` is true.
- `validateCoordinateSegments` follows the same parse path and collapses any invalid coordinate to `['Invalid coordinate value']`.
- `parseCoordinateStringToSegments` is a local anchored regex splitter. It does not call geo parsing; MGRS accepts a one- or two-digit zone in its display regex and UTM accepts optional space between zone and hemisphere.
- `convertDDToDisplaySegments` calls `toMgrsParts`/`toUtmParts`; it returns `null` on `ok: false`. It pads MGRS zones and floors MGRS metres, while padding UTM zones and using UTM’s rounded metres.
- `getAllCoordinateFormats` independently formats all five systems. Failed MGRS/UTM results are:

```ts
{ value: 'Not available at poles', isValid: false }
```

The regression table in `coordinate-utils.test.ts:1267-1357` pins exact segment arrays for New York, a precision value, zero, Sydney, `84/0`, and `-80/0`. It also verifies:

```ts
convertDDToDisplaySegments({ lat: 89.999, lon: 179.999 }, 'mgrs') === null
convertDDToDisplaySegments({ lat: 89.999, lon: 179.999 }, 'utm') === null
```

and maps the same coordinate to the `Not available at poles` result in `getAllCoordinateFormats`.

## Dependency impact (`sem impact`)

`sem` is installed at `/Users/devin.davies/.cargo/bin/sem`.

| Symbol | Definition | Direct dependencies | Direct dependents | Transitive entities |
|---|---|---|---:|---:|
| `toMgrsParts` | `mgrs/parts.ts:57-84` | `MgrsParts`, `isGridProjectable`, `GridPartsResult` | 10 | 64 |
| `toUtmParts` | `utm/parts.ts:157-182` | `isGridProjectable`, `GridPartsResult`, `UtmParts` | 15 | 69 |
| `isGridProjectable` | `utm/parts.ts:126-129` | numeric validity, band check, eastern-antimeridian check | 9 | 21 |
| `isWithinGridBand` | `utm/parts.ts:73-74` | grid min/max constants | 8 | 10 |
| `isOnEasternAntimeridian` | `utm/parts.ts:98` | none | 8 | 10 |
| `parseMGRS` | `mgrs/parser.ts:120-128` | shared parser/result type, `detailedErrors` | 5 | 5 |
| `parseUTM` | `utm/parser.ts:112-126` | shared parser/result type, `detailedErrors` | 4 | 4 |
| `Coordinate` type | `coordinate.ts:48-62` | none | 2 | 31 |
| `formatCoordinate` | `map-toolkit/.../format-coordinate.ts:84-122` | five geo render/conversion functions, default sentinel, normalizer, type | 5 | 64 |
| `convertDDToDisplaySegments` | `coordinate-utils.ts:470-572` | DD/DDM/DMS/grid parts and numeric validation | 49 | 53 |
| `getAllCoordinateFormats` | `coordinate-utils.ts:889-921` | format dispatcher and coordinate validators | 45 | 70 |
| `parseCoordinateStringToSegments` | `coordinate-utils.ts:432-445` | none reported | 34 | 34 |

The principal non-test dependents reported for the grid parts functions are the geo legacy systems, `map-toolkit`’s `formatCoordinate`, `design-toolkit`’s `convertDDToDisplaySegments`, public barrels, and the cursor/coordinate-field flows.

## `geodesy@2.4.0` and the local patch

### Stock behavior

Published `geodesy@2.4.0` was released on 2022-03-22. Its npm metadata identifies source commit `8f4ef33d3a2e6b7127b5fa619a0b98042dbd0745`, dated 2022-03-16.

Stock `LatLon.toUtm()`:

- accepts latitude inclusively in `[-80, 84]`;
- calculates the ordinary zone with `floor((longitude + 180) / 6) + 1`;
- produces invalid zone `61` at exactly `+180`;
- applies Norway and Svalbard exceptions;
- represents UTM with a zone and an `N`/`S` hemisphere, not an MGRS latitude band.

Stock `Utm` construction validates zone `1..60`, hemisphere `[NS]`, easting `0..1,000,000`, and—when `verifyEN` is true—northing:

```text
Northern: 0 <= northing < 9,328,094
Southern: 1,118,414 < northing <= 10,000,000
```

`Utm.parse()` splits whitespace into exactly four tokens and constructs a validated UTM object.

Stock `Mgrs` construction validates zone, band, zone-dependent grid-square letters, numeric easting/northing, and datum. `Mgrs.parse()` accepts separated or compact syntax and expands shorter metre components with trailing zeroes. `Mgrs.toUtm()` derives the band’s lower latitude, projects that baseline at longitude `3`, adds northing cycles until it reaches the baseline, and constructs a UTM object. MGRS rendering accepts precisions `2, 4, 6, 8, 10` and truncates metre components.

The band sequence is:

```text
CDEFGHJKLMNPQRSTUVWXX
```

and the stock band index is:

```js
Math.floor(latitude / 8 + 10)
```

At exact mathematical eight-degree boundaries, that formula chooses the later/northerly band: for example `-48 -> G`, `8 -> P`, and `16 -> Q`. A reverse projection just below such a boundary can select the preceding band. At exact `-80`, a reverse-projected `-80.00000000000001` produces an invalid negative index and an empty band in stock code.

### Norway and Svalbard

The special-zone behavior in stock `utm.js` is:

- Norway: latitude band V, normal zone 31, longitude `>=3` becomes zone 32.
- Svalbard band X:
  - zone 32 becomes 31 below `9`, otherwise 33;
  - zone 34 becomes 33 below `21`, otherwise 35;
  - zone 36 becomes 35 below `33`, otherwise 37.

Svalbard northing near 84° N reaches roughly `9,331,736.9 m`, above stock’s `9,328,094` northern validation maximum. Default forward `LatLon.toUtm()` suppresses easting/northing verification when no zone override is requested, but the MGRS conversion path re-wraps as a validated UTM object; that makes the stock bound relevant to MGRS conversion and MGRS-to-UTM parsing.

### Patch registration and execution paths

`pnpm-workspace.yaml:28-30` registers:

```yaml
patchedDependencies:
  geodesy@2.4.0: patches/geodesy@2.4.0.patch
```

The patch changes three executable statements:

| File | Stock | Patched |
|---|---|---|
| `mgrs.js` band selection | `Math.floor(latlong.lat / 8 + 10)` | `Math.floor(latlong.lat.toFixed(12) / 8 + 10)` |
| `utm.js` northern bound | `< 9328094` | `< 9331738` |
| `utm.js` southern bound | `1118414 < northing` | `1116914 < northing` |

The band calculation runs through `Utm.toMgrs()`, which is reached by `toMgrsParts`, MGRS legacy formatting, map formatting, and design-toolkit parts conversion. It corrects the reverse-projection behavior at the `-80` edge.

The northing-bound comparisons execute where `verifyEN` is enabled, including `Utm.parse()` used by `parseUTM` and MGRS’s validated UTM conversion used by `parseMGRS` and `toMgrsParts`. The local MGRS and UTM renderers format already-derived parts; they do not invoke upstream `Utm.toString()`.

`pnpm-lock.yaml` records:

```yaml
specifier: ^2.4.0
version: 2.4.0(patch_hash=ac775cf42f387c5fca70215e6977370ea5e317592b85ca7a5b6e49d2d7075080)
```

It separately records the stock registry integrity, the exact patch key/hash, and the patched virtual-store package identity. No unpatched virtual-store `geodesy@2.4.0` entry is present in this installation.

The range `^2.4.0` permits a future compatible `2.x` release, but the configured patch applies only to the exact resolution key `geodesy@2.4.0`.

## Upstream status

Npm’s current `latest` dist-tag remains `2.4.0`. Published versions end at `2.4.0`; GitHub’s Releases API currently reports zero releases. The current repository is public, not archived, uses `master`, and reported recent general activity, but the most recent `utm.js` changes are from 2022-09-26 and the most recent `mgrs.js` changes are from 2022-10-03.

Relevant unreleased upstream commits after 2.4.0 include:

- `a1e0835` — correct UTM northing validation at the 84°N extremity;
- `3f56302` — correct UTM-to-MGRS rounding at `80°S, 0°E`;
- `2260860` — correct `Mgrs.toUtm()` zone-boundary behavior;
- `ecbb123` — validate MGRS metres inside a 100 km square;
- `3851fa7` — truncate MGRS metre values to metre precision;
- `cb5e347` — accept single-digit MGRS zones;
- `761587c` — follow-up MGRS parser refactor.

These are listed under upstream “Unreleased” and are not in npm’s published `2.4.0`.

Relevant upstream sources:

- https://registry.npmjs.org/geodesy
- https://raw.githubusercontent.com/chrisveness/geodesy/8f4ef33d3a2e6b7127b5fa619a0b98042dbd0745/utm.js
- https://raw.githubusercontent.com/chrisveness/geodesy/8f4ef33d3a2e6b7127b5fa619a0b98042dbd0745/mgrs.js
- https://github.com/chrisveness/geodesy/issues/104
- https://github.com/chrisveness/geodesy/issues/117

## Specs of record

### `coordinate-formatting`

`openspec/specs/coordinate-formatting/spec.md` currently requires:

1. Per-axis DD/DDM/DMS parts functions returning numeric non-negative values plus hemisphere, without axis-range validation; zero is N/E.
2. Carry after rounding so seconds/minutes never reach 60, using default precisions DD 6, DDM 4, DMS 2 unless overridden.
3. `toMgrsParts` and `toUtmParts` as direct geodesy-field readers.
4. A total grid result union, no grid exception propagation or empty-string signaling, including at `+180`.
5. Inclusive grid latitude bounds `-80 <= lat <= 84`, checked once in geo.
6. String formatters composed over parts with byte-identical legacy output and unchanged public signatures.
7. Map and design consumers using parts while retaining their distinct sentinels and segment shapes.
8. Signed inputs with no geo longitude normalization.
9. Plain-decimal rendering/parsing below `1e-6`, with an exported `toPlainDecimalString`.

Its scenarios explicitly cover:

- DDM `12.5760 -> { degrees: 12, minutes: 34.56, hemisphere: 'N' }`;
- DMS negative longitude with non-negative magnitude and `W`;
- zero hemisphere behavior;
- carry from seconds into minutes and minutes into degrees;
- valid UTM/MGRS parts for `[38.8977, -77.0365]`;
- `[85, 10]` returning `{ ok: false, reason: 'out-of-range' }`;
- `[0, 180]` failing without a throw while `[0, -180]` and values just below `180` succeed;
- `[-80, lon]` and `[84, lon]` succeeding, while `[-80.0001, lon]` fails;
- map’s `--- -- ---- ----` fallback;
- design-toolkit’s stable segment order and public return shapes;
- `0.0000001 N / 0 E` parsing and rendering in plain notation.

### `coordinate-validity`

`openspec/specs/coordinate-validity/spec.md` requires:

- reject one-sided hemisphere notation for DD/DDM/DMS;
- validate final parsed decimal values as finite and inside latitude `[-90, 90]` and longitude `[-180, 180]`;
- treat degrees-only DDM as zero minutes;
- retain public parsing compatibility for valid boundaries and signed input.

Its scenarios include rejection of `45 N / -122` and `-122 15 / 45 N`, valid complete/sign-only notation, rejection of aggregate DDM latitude `90 30 N / 122 15 W` and DMS longitude `180 0 1 W / 45 0 0 N`, valid MGRS/UTM strings that convert to in-range decimal values, valid degrees-only DDM in both orders, and valid signed `-90 / 180` and `+27.5916 , -099.4523`.

### `coordinate-grid-layers`

`openspec/specs/coordinate-grid-layers/spec.md` covers map grid rendering rather than the geo conversion API. It currently requires:

- GARS rendering at 30-, 15-, and 5-minute levels with configured zoom ranges, and no rendering outside all ranges;
- MGRS GZD, 100 km, 10 km, and 1 km grids, with all levels visible at high zoom and fine-to-coarse draw order;
- label rendering controlled by `showLabels` and label zoom thresholds;
- viewport-intersecting geometry only, with empty results for unavailable bounds;
- one reusable GARS `Grids` instance and one reusable MGRS `Grids` instance;
- MGRS zone-range lookup through `GridZones.getGridRange`;
- MGRS longitude wrapping, while GARS may retain antimeridian gaps;
- custom zoom ranges, descriptive invalid-range errors, and delayed labels;
- per-grid style overrides, multiple supported color forms, and label typography/background options;
- deduplicated hover events, click events, and interactivity opt-out;
- React Fiber registration;
- export of layer props, grid types, events, zoom constants, and definitions.

## Archived decisions, documentation, and project records

`2026-09-10-consolidate-coordinate-formatting-into-geo` recorded these decisions:

- free `to*Parts` functions rather than `Coordinate` methods;
- existing string formatters compose over parts;
- numeric parts with carry at the parts layer;
- discriminated grid failure rather than throwing or returning `''`;
- a single inclusive grid boundary in geo;
- signed `[lat, lon]` input and no geo longitude normalization;
- byte-identical regression coverage;
- unchanged public map/design consumer contracts and consumer-specific sentinels.

Its proposal records the geo parts API as an additive minor release, while downstream map/design corrections were patch releases if their public contracts remained unchanged.

`packages/geo/README.md` documents the no-throw grid-parts result, the `[-80, 84]` band, `+180` failure, `Coordinate` validity, and the distinction between grid result failures and spherical-helper `RangeError`s. It does not document the geodesy patch or whether it ships to consumers.

`packages/geo/CHANGELOG.md` version `0.7.0` explicitly states that the workspace-only geodesy patch does not ship and that grid parts map edge failures to `{ ok: false }`. It classifies the parts API as a minor addition and the plain-decimal correction under patch changes. Version `0.8.1` is a patch for MGRS/UTM error-detail regex backtracking.

The map-toolkit cursor docs and source use the actual sentinel `--- -- ---- ----`; `apps/docs/content/docs/toolkits/map-toolkit/cursor-coordinates.mdx` currently names `-- / --` for that fallback.

`EPISTEMIC-MAP.md` records:

- **EM-016, confirmed:** patch is workspace-only, package output is unbundled, and consumer installs resolve unpatched geodesy.
- **EM-128, inferred:** the empirical northing limits and `toFixed(12)` guard lack upstream derivation/removal criteria; it also records an observed widened parse range near `84.02N`.
- **EM-423, confirmed and superseded:** a broader coordinate-consistency risk split into EM-495 through EM-500 on 2026-12-20.
- **EM-496, confirmed:** stock versus patched test measurement was `1201/1208` versus `1208/1208`; all seven stock failures were edge cases, approximately 3.6 km inside 84°N and 1.5 km inside 80°S. Its recorded closure criteria include passing after removal of `patchedDependencies`, `toMgrsParts([-72, -179])` rendering `01D`, and successful `84N`/`80S` parts results under PROJECT-003.

No primary `PROJECT-001` record or coordinate-triage ADR was found. The only ADR file is `documentation/adrs/001-documentation-tool.md`. Q5/Q6 are present as secondary assertions in EM-496: geo owns the behavior, the workspace patch is intended to be removed later, and no tarball smoke test was recorded.

The active `openspec/changes/unpatched-geo-mgrs-utm-output/` directory contains only the supplied `questions.md`; no proposal, design, specs, tasks, or research artifact exists.

## Workflow, validation, benchmark, and release facts

For a change in `packages/geo`:

- Root policy requires a failing test before production bug-fix code changes and a QRSPI proposal for non-trivial work.
- Changing published APIs, public exports, shared contracts, dependencies, root configuration—including `pnpm-workspace.yaml`—or a hot-path performance trade-off requires prior approval.
- Geo-specific instructions require preserving tuple/order contracts, conservative parser behavior, and benchmarking parser/formatter hot paths.
- Root verification order is:

```text
pnpm run build
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run format
```

- Source changes require a changeset unless the change is docs-, tests-, Storybook-, or comments-only.
- Root barrels are generated and must not be manually edited.
- CI runs install, `pre-build`, build, typecheck, format check, lint, filesystem/dependency/RAC/package checks, script typecheck, and test. CI does not run `pnpm bench`.
- Geo scripts include `bench`, `build`, `format`, `format:check`, `index`, `lint`, `lint:package`, `test`, and `typecheck`.
- The current geo benchmark is `coordinates/coordinate.bench.ts`. It compares valid and rejected one-sided-hemisphere DD/DDM/DMS parse cases. No MGRS/UTM format/parse benchmark or persisted benchmark-result file was found.
- The archived coordinate-validity design records an approved valid-input throughput regression of 2.4% for DD and 2.7% for DDM; it records no general parser/formatter threshold.
- Historical runtime corrections without TypeScript signature changes are commonly released as patches: MGRS/UTM regex backtracking in `0.8.1`, DDM/DMS carry in `0.6.1`, DD ordinal formatting in `0.5.1`, and plain-decimal parsing/formatting in `0.7.0`.

## Slice 1 baseline evidence (2026-12-21)

The clean-consumer smoke harness packs a selected `packages/geo` directory,
installs the tarball into a temporary non-workspace project with only the
packed `@accelint/geo` dependency, disables workspace linking, and records
native Node ESM separately from the Vite SSR conversion-path run. It can target
a clean detached `HEAD` checkout with `--package-dir`, leaving this worktree
unchanged.

Against clean detached `HEAD`, the bundled consumer resolved stock
`geodesy@2.4.0` without workspace patch material. It showed these failures:

- `toMgrsParts([-72, -179])` rendered latitude band `C`, rather than the
  required `D`;
- `toMgrsParts([-80, 0])` returned the typed out-of-range result and the
  legacy MGRS formatter threw `RangeError`;
- `parseMGRS('31X DP 65005 29005')` and the corresponding `createCoordinate`
  call returned parser/validity failures;
- `parseUTM('31 S 441868 1116915')` and the corresponding `createCoordinate`
  call returned parser/validity failures.

Native Node ESM also failed before conversion with `ERR_MODULE_NOT_FOUND` for
the existing extensionless `geodesy/mgrs` import. That separate known issue is
recorded by the harness but is outside this change; the temporary Vite SSR
bundle resolves those extensionless paths solely to exercise the production
conversion behavior.

`pnpm --filter @accelint/geo exec vitest bench --run --dir src --reporter=verbose`
recorded this pre-port baseline (mean time in milliseconds):

| Case | MGRS parts | UTM parts | MGRS parse | UTM parse |
| --- | ---: | ---: | ---: | ---: |
| Normal `[38.8977, -77.0365]` | 0.0025 | 0.0011 | 0.0047 | 0.0050 |
| `-80°` `[-80, 0]` | 0.0027 | 0.0011 | 0.0051 | 0.0049 |
| `84°` `[84, 0]` | 0.0025 | 0.0011 | 0.0047 | 0.0049 |
| Svalbard `[84, 39]` | 0.0023 | 0.0010 | 0.0041 | 0.0043 |

Vitest reported module-runner export-getter overhead warnings for this suite;
compare post-port results under the same command and environment rather than
using these numbers as an absolute performance claim.

## Slice 4.2 post-port benchmark evidence (2026-12-21)

Executed the recorded baseline command from the repository root after 4.1
removed the patch:

```sh
pnpm --filter @accelint/geo exec vitest bench --run --dir src --reporter=verbose
```

The command passed: one benchmark file and two benchmark tests completed in
29.29 seconds. Vitest again emitted its module-runner export-getter-overhead
warnings for both benchmark groups, so the figures below are only comparable to
the recorded baseline from this same command; they are not absolute timing
claims.

### Raw post-port MGRS/UTM case data

All times are milliseconds per operation as emitted by Vitest.

| Case | Hz | Min | Max | Mean | P75 | P99 | P99.5 | P99.9 | RME | Samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MGRS parts normal | 403,675.08 | 0.0021 | 0.2505 | 0.0025 | 0.0025 | 0.0033 | 0.0033 | 0.0132 | ±0.14% | 396,360 |
| UTM parts normal | 903,059.61 | 0.0009 | 0.4976 | 0.0011 | 0.0011 | 0.0015 | 0.0016 | 0.0057 | ±0.17% | 881,612 |
| MGRS parse normal | 211,658.92 | 0.0040 | 0.3147 | 0.0048 | 0.0048 | 0.0066 | 0.0087 | 0.0277 | ±0.23% | 206,242 |
| UTM parse normal | 208,432.86 | 0.0041 | 0.5111 | 0.0049 | 0.0048 | 0.0076 | 0.0092 | 0.0180 | ±0.22% | 204,484 |
| MGRS parts 80°S | 397,650.38 | 0.0022 | 0.3578 | 0.0026 | 0.0025 | 0.0033 | 0.0035 | 0.0094 | ±0.16% | 391,960 |
| UTM parts 80°S | 900,166.74 | 0.0009 | 0.5326 | 0.0011 | 0.0011 | 0.0015 | 0.0016 | 0.0050 | ±0.19% | 882,398 |
| MGRS parse 80°S | 192,116.46 | 0.0045 | 0.4406 | 0.0053 | 0.0052 | 0.0086 | 0.0108 | 0.0277 | ±0.24% | 187,427 |
| UTM parse 80°S | 202,852.84 | 0.0042 | 0.2119 | 0.0050 | 0.0049 | 0.0071 | 0.0087 | 0.0227 | ±0.20% | 199,003 |
| MGRS parts 84°N | 395,599.53 | 0.0022 | 0.5382 | 0.0026 | 0.0025 | 0.0034 | 0.0061 | 0.0190 | ±0.33% | 382,984 |
| UTM parts 84°N | 892,986.06 | 0.0009 | 0.4394 | 0.0012 | 0.0011 | 0.0015 | 0.0016 | 0.0070 | ±0.23% | 868,637 |
| MGRS parse 84°N | 204,063.33 | 0.0041 | 0.5737 | 0.0050 | 0.0049 | 0.0078 | 0.0090 | 0.0251 | ±0.23% | 199,149 |
| UTM parse 84°N | 199,644.03 | 0.0043 | 0.4082 | 0.0051 | 0.0050 | 0.0077 | 0.0089 | 0.0259 | ±0.23% | 194,849 |
| MGRS parts Svalbard [84, 39] | 420,863.92 | 0.0020 | 0.2781 | 0.0024 | 0.0024 | 0.0032 | 0.0033 | 0.0124 | ±0.12% | 413,202 |
| UTM parts Svalbard [84, 39] | 929,761.66 | 0.0009 | 0.9726 | 0.0011 | 0.0011 | 0.0014 | 0.0015 | 0.0036 | ±0.30% | 908,437 |
| MGRS parse Svalbard [84, 39] | 233,415.64 | 0.0037 | 0.7621 | 0.0044 | 0.0043 | 0.0057 | 0.0073 | 0.0302 | ±0.29% | 227,263 |
| UTM parse Svalbard [84, 39] | 215,467.29 | 0.0040 | 0.3325 | 0.0048 | 0.0053 | 0.0061 | 0.0080 | 0.0233 | ±0.24% | 209,384 |

### Baseline-to-post-port mean comparison

The baseline only retained four-decimal mean values, so percentages below are
calculated from those recorded values and are necessarily rounded. `+` means
slower; `-` means faster.

| Case | Operation | Baseline mean (ms) | Post-port mean (ms) | Delta (ms) | Delta |
| --- | --- | ---: | ---: | ---: | ---: |
| Normal `[38.8977, -77.0365]` | MGRS parts | 0.0025 | 0.0025 | 0.0000 | 0.0% |
| Normal `[38.8977, -77.0365]` | UTM parts | 0.0011 | 0.0011 | 0.0000 | 0.0% |
| Normal `[38.8977, -77.0365]` | MGRS parse | 0.0047 | 0.0048 | +0.0001 | +2.1% |
| Normal `[38.8977, -77.0365]` | UTM parse | 0.0050 | 0.0049 | -0.0001 | -2.0% |
| `-80°` `[-80, 0]` | MGRS parts | 0.0027 | 0.0026 | -0.0001 | -3.7% |
| `-80°` `[-80, 0]` | UTM parts | 0.0011 | 0.0011 | 0.0000 | 0.0% |
| `-80°` `[-80, 0]` | MGRS parse | 0.0051 | 0.0053 | +0.0002 | +3.9% |
| `-80°` `[-80, 0]` | UTM parse | 0.0049 | 0.0050 | +0.0001 | +2.0% |
| `84°` `[84, 0]` | MGRS parts | 0.0025 | 0.0026 | +0.0001 | +4.0% |
| `84°` `[84, 0]` | UTM parts | 0.0011 | 0.0012 | +0.0001 | +9.1% |
| `84°` `[84, 0]` | MGRS parse | 0.0047 | 0.0050 | +0.0003 | +6.4% |
| `84°` `[84, 0]` | UTM parse | 0.0049 | 0.0051 | +0.0002 | +4.1% |
| Svalbard `[84, 39]` | MGRS parts | 0.0023 | 0.0024 | +0.0001 | +4.3% |
| Svalbard `[84, 39]` | UTM parts | 0.0010 | 0.0011 | +0.0001 | +10.0% |
| Svalbard `[84, 39]` | MGRS parse | 0.0041 | 0.0044 | +0.0003 | +7.3% |
| Svalbard `[84, 39]` | UTM parse | 0.0043 | 0.0048 | +0.0005 | +11.6% |

### Determination and approval status

A measurable hot-path regression exists in the recorded means: all four
Svalbard operations are slower (+4.3% to +11.6%), and the 84°N operations are
also slower (+4.0% to +9.1%). The normal parts path is unchanged, but the
boundary and Svalbard parser/formatter-path results do not meet the design's
"no unapproved regression" acceptance condition.

The user explicitly approved acceptance of this measured boundary/Svalbard
trade-off on 2026-12-21. No behavior or benchmark implementation was changed,
and task 4.3 was not started.

<!-- qrspi:complete -->
