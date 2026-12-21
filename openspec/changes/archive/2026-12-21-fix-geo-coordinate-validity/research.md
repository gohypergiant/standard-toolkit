Snapshot: 2026-12-21T15:10:14Z @ 6e4d5dad

# Research Findings

## Decision, release, and benchmark records

- `tickets/em-423/` contains `PROJECT-002` through `PROJECT-008`; it has no `PROJECT-001` file. The owner-decision and evidence paths named by the tickets—`documentation/adrs/002-em-423-coordinate-triage-decisions.md` and `...-evidence.md`—are not present in the working tree or reachable Git history.
- The current secondary record, `EPISTEMIC-MAP.md:8735`, attributes these owner decisions to the missing decision record:
  - **Q2:** reject one-sided hemisphere letters.
  - **Q4:** ship the parsing behavior change as a **patch** release.
- `PROJECT-002` remains `Status: Not Started`. Its acceptance criteria say a one-sided letter must never flip the sign of the other coordinate; the selected Q2 outcome determines whether those inputs are rejected or supported. It also requires Q4 patch approval before merge. (`tickets/em-423/PROJECT-002-geo-parser-defects.md:14-32`)
- No numeric parser regression limit, baseline, after-result, or approval record exists. `PROJECT-002` explicitly says “the repo states no numeric limit today.” It specifies DD/DDM/DMS string parsing in both orders, typical valid inputs and defect inputs, before/after on the same machine/settings, with command and results in the PR. (`PROJECT-002-geo-parser-defects.md:30-32`)
- `packages/geo/AGENTS.md` requires parser/formatter hot-path changes to be benchmarked. Root `AGENTS.md` identifies geo parsing/formatting as a known hot path and requires the entry point, baseline metric and command, expected result, non-performance cost, regression limit, and approval to be recorded before accepting a performance trade-off.
- Repository semver guidance defines **patch** as a backward-compatible bug fix, **minor** as backward-compatible functionality, and **major** as an incompatible API change. (`documentation/workflows.md:51-73`)

## Current lat/lon parsing pipeline and hemisphere handling

`parse(input, format)` lexes the input, runs `pipesRunner`, and prefixes pipeline errors with `[ERROR]`. The pipe order is count/number/ambiguity checks, divider repair, then `fixBearings`. The DD/DDM/DMS system parsers split the normalized tokens at `/`, identify each half’s pieces, validate pieces, and match the normalized result against the requested `LATLON` or `LONLAT` pattern. (`packages/geo/src/coordinates/latlon/internal/parse.ts:57-73`, `internal/pipes/index.ts:85-98`, `internal/parse-format.ts:84-143`)

`fixBearings` behavior (`internal/pipes/fix-bearings.ts:58-112`):

| Input-bearing state | Behavior |
| --- | --- |
| Both halves have letters | Moves each letter to the head internally, then emits it after that half’s numeric tokens. Negative numeric signs are removed. |
| Left half only | Keeps the left letter and infers the right-axis letter from the **right half’s sign**. |
| Right half only | Keeps the right letter but incorrectly infers the left-axis letter from the **right half’s sign**, after removing the right letter. |
| Neither, with `format` | Infers positional letters from each numeric sign: `LATLON` means N/S then E/W; `LONLAT` means E/W then N/S. |
| Neither, without `format` | Returns the two token halves and divider unchanged, with no error. |

`moveBearingsToHead` puts any non-digit token at the front of its half. `bearingConflictsWithNumber` rejects a positive-side letter (`N` or `E`) paired with a negative number in the same half; `S` and `W` do not trigger that conflict. A pipeline caller receives an empty token list and, after `parse`, an error such as:

```text
[ERROR] Bearing (N) conflicts with negative number (-45).
```

The normalized token effects for representative inputs are:

| Format and input | Normalized tokens | Decimal result |
| --- | --- | --- |
| `LATLON`, `45 N / -122` | `45 N / 122 W` | LAT `45`, LON `-122` |
| `LATLON`, `45 S / 122` | `45 S / 122 E` | LAT `-45`, LON `122` |
| `LATLON`, `-45 / 122 W` | `45 N / 122 W` | LAT `45`, LON `-122` |
| `LATLON`, `45 / -122 W` | `45 S / 122 W` | LAT `-45`, LON `-122` |
| `LONLAT`, `122 W / -45` | `122 W / 45 S` | LON `-122`, LAT `-45` |
| `LONLAT`, `-122 / 45 N` | `122 E / 45 N` | LON `122`, LAT `45` |
| `LATLON`, `-45 / 122` | `45 S / 122 E` | LAT `-45`, LON `122` |
| `LONLAT`, `-122 / 45` | `122 W / 45 N` | LON `-122`, LAT `45` |

The one-sided-bearing branch is shared by DD, DDM, and DMS. With explicit minute/second components, the same sign behavior applies: for example, DDM `-45 30 / 122 15 W` is normalized with a north latitude bearing and converts to `LAT: 45.5`; DMS follows the same pipeline before its own conversion.

`BEARINGS` and positional `LIMITS` define the axis order: `LATLON` maps positions to latitude then longitude; `LONLAT` reverses them. (`internal/index.ts`)

## History of one-sided hemisphere notation

- Commit `6c23f3150badcec2959791087a562add42f24105`, merged as PR [#88](https://github.com/gohypergiant/standard-toolkit/pull/88) on 2024-12-02, introduced `fix-bearings.ts` as part of “add coordinate parsing and validation” and cites issue [#70](https://github.com/gohypergiant/standard-toolkit/issues/70).
- The introduced JSDoc states that it normalizes numeric signs and bearing placement and “fill[s] in any missing bearings if only one is provided.”
- The commit’s right-only branch already used `right[0]` to infer `leftBearing`. No subsequent commit modifies that file’s logic; later changes were formatter/docs/formatting-related.
- PR #88’s body only says `closes #70`. Issue #70 describes deterministic capture groups, independent latitude/longitude capture, and normalization to floats. Its discussion raises ambiguous-input questions but records no resolution for one-sided letters.
- No local Git, PR, issue, or ticket evidence gives a documented semantic intent for one-sided hemisphere notation beyond the implementation’s generic “fill in” JSDoc. `PROJECT-002` explicitly describes the branch as untested and its intent as undocumented. (`tickets/em-423/PROJECT-002-geo-parser-defects.md:38-42`)

## DDM, DMS, and component validation

### DDM degrees-only behavior

`degrees-decimal-minutes/parser.ts` accepts one through three tokens per coordinate half. `identifyPieces` initializes:

```ts
{ bear: '', deg: '', min: '' }
```

A degree-only half such as `45 N` is represented as `{ bear: 'N', deg: '45', min: '' }`. `identifyErrors` defaults only nullish values:

```ts
deg ??= '0';
min ??= '0';
```

An empty minute string remains empty. `inRange('Minutes', '', 59.999999999)` returns `undefined`, so DDM can return successful parse tokens with `min: ''`; `systemDegreesDecimalMinutes.toFloat` then applies `Number.parseFloat('')`, producing `NaN`. The string path in `createCoordinate` does not revalidate that result.

DDM’s local tests cover degree-only pieces, two-token pieces, nullish degree/minute defaulting, signed-degree hemisphere inference, and `undefined` arguments. (`degrees-decimal-minutes/parser.test.ts:17-91`)

### DDM and DMS defaulting differences

| Field state | DDM | DMS |
| --- | --- | --- |
| `deg === undefined` | Defaults to `'0'` | Defaults to `'0'` |
| `min === undefined` | Defaults to `'0'` | Defaults to `'0'` |
| `min === ''` | Preserved as `''` | Defaults to `'0'` |
| `sec === undefined` | Not applicable | Defaults to `'0'` |
| `sec === ''` | Not applicable | Defaults to `'0'` |

DMS uses:

```ts
deg ??= '0';
min ||= '0';
sec ||= '0';
```

Its tests explicitly cover degree-only, degree-plus-minute, and full DMS pieces, plus nullish-or-empty defaulting. (`degrees-minutes-seconds/parser.ts:78-110`, `parser.test.ts:17-117`)

### Per-component limits and final magnitudes

- **DD:** degree text is parsed as a float and rejected only when it exceeds the positional axis limit; minute and second indicators are rejected.
- **DDM:** degrees must not contain a decimal and must not exceed the positional limit; minutes must be `0..59.999999999`; seconds indicators are rejected.
- **DMS:** degrees must not contain a decimal and must not exceed the positional limit; minutes must be `0..59`; seconds must be `0..59.999999999`.

The DDM and DMS checks validate components independently. They do not validate the post-conversion aggregate magnitude. Consequently, components can individually pass while the converted coordinate exceeds an axis limit:

- DDM `90 30 N / 122 15 W` converts latitude to `90.5`.
- DDM `45 30 N / 180 30 W` converts longitude to `-180.5`.
- DMS `90 0 1 N / 122 0 0 W` converts latitude above `90`.

The standalone parsers return `[tokens, errors]`; they do not call `toFloat` or `validateNumericCoordinate`. `createCoordinate` calls `toFloat` for successful strings but likewise does not subsequently call numeric validation. (`coordinate.ts:217-250`)

## `inRange` behavior

`inRange(label, value, limit)` uses `Number.parseFloat(value)`:

- `''` returns `undefined`; the function explicitly avoids treating it as invalid.
- Fully nonnumeric values such as `'abc'` and `'xyz'` return `<label> value (<value>) is not a valid number.`
- Mixed strings such as `'12abc'` parse as `12` and return `undefined` when `12` is within the limit.
- Negative parsed values return `<label> value (<value>) must be positive.`
- A parsed value greater than `limit` returns `<label> value (<value>) exceeds max value (<limit>).`
- Equality with the supplied limit is accepted.

`in-range.test.ts` has named cases for each behavior, including an explicit valid row for `Minutes | '' | 59`. (`internal/in-range.ts:41-59`, `internal/in-range.test.ts:18-80`)

## `createCoordinate`, validation, and caches

`createCoordinate` defaults to `coordinateSystems.dd` and `LATLON`. It returns a frozen object with `dd`, `ddm`, `dms`, `mgrs`, `utm`, `errors`, `raw`, and `valid`. (`coordinate.ts:126-133`, `212-316`)

| Input form | Normalization | Validation and result |
| --- | --- | --- |
| String | Calls `initSystem.parse(initFormat, input)`. On parser errors or throws, returns invalid. Otherwise splits tokens at `/`, calls `initSystem.toFloat` on each side, and assigns the returned numbers to keys derived from `initFormat`. | No call to `validateNumericCoordinate` occurs after `toFloat`. Successful parser tokens produce `valid: true`, including `NaN` or final out-of-range values from DDM/DMS conversion. |
| Tuple | `isCoordinateTuple` accepts a two-element number array. `tupleToLatLon` maps the values using the configured order. | Calls `normalizeNumeric`, which calls `validateNumericCoordinate`. |
| Object | `normalizeObjectToLatLon` accepts case-insensitive `lat`/`latitude` and `lon`/`longitude`. Object names make it independent of `initFormat`. | Calls `normalizeNumeric`; invalid/missing names return a coordinate-object error. |
| Other | — | Returns `[ERROR] Invalid coordinate input; expected a string, [lat, lon] tuple, or { lat, lon } object.` |

On a successful string parse, the initial formatter cache is a `Map` containing the parser system and `createCache(initFormat, ...)`; MGRS caches its original input, while other systems cache normalized tokens joined with spaces. Formatter strings are lazily computed and cached by system and requested order. Invalid results are frozen with `valid: false`, the error list, `raw: {}`, and formatter methods that return `''`.

`validateNumericCoordinate` applies latitude then longitude validation, preserving both errors:

- A finite number is required.
- Latitude is valid inclusively in `[-90, 90]`.
- Longitude is valid inclusively in `[-180, 180]`.
- Non-finite errors use `[ERROR] Invalid latitude|longitude value (<value>); expected a finite number.`
- Range errors use `[ERROR] Latitude|Longitude value (<value>) is outside valid range (-<limit> to <limit>).`

`isValidNumericCoordinate` is the allocating-free boolean equivalent, short-circuiting on non-finite or range failure. (`internal/validate.ts:31-33`, `61-78`, `108-159`)

## Coordinate-system parser and conversion behavior

| System | `parse` behavior | `toFloat` behavior |
| --- | --- | --- |
| DD | Shared parser plus DD component checks; rejects degree components above the positional limit and DD-incompatible minute/second indicators. | `parseFloat(number) × hemisphere sign`; a direct malformed token can yield `NaN`, a direct non-finite numeric token can yield infinity, and no validation occurs inside `toFloat`. |
| DDM | Checks integer degree text, component degree limit, minute limit, and no seconds indicator. Final aggregate latitude/longitude is not checked. | `(degrees + minutes / 60) × hemisphere sign`, rounded through `toFixed(9)`, then parsed. Empty minutes produce `NaN`. |
| DMS | Checks integer degree text, component degree limit, minute limit, and second limit. Final aggregate latitude/longitude is not checked. | `(degrees + minutes / 60 + seconds / 3600) × hemisphere sign`, rounded through `toFixed(9)`, then parsed. |
| MGRS | Calls `Mgrs.parse(input).toUtm().toLatLon()`, then feeds the resulting decimal string back through generic `LATLON` parsing. Any exception is caught and mapped to `detailedErrors`. | Same `parseFloat × bearing sign` implementation as DD. |
| UTM | Normalizes `18N` to `18 N`, calls `Utm.parse(normalized).toLatLon()`, then feeds the decimal string through generic `LATLON` parsing. Any exception is caught and mapped to `detailedErrors`. | Same `parseFloat × bearing sign` implementation as DD. |

MGRS detailed fallback errors validate zone `1..60`, a C–X latitude band excluding I/O, the 100 km square letters, and positive easting/northing. UTM fallback errors validate zone `1..60`, hemisphere N/S, and the presence-style easting/northing conditions. Both include an expected-format suffix.

`systemMGRS.toFormat` and `systemUTM.toFormat` call the parts layer. When the parts result is not `ok`, they throw a `RangeError` describing the unsupported grid conditions: outside 80°S–84°N, exactly `+180°`, or non-finite input. (`mgrs/system.ts:60-78`, `utm/system.ts:50-68`)

## Public contracts and documentation

- The generated root barrel exports `createCoordinate`, `coordinateSystems`, `parseDecimalDegrees`, `parseDegreesDecimalMinutes`, `parseDegreesMinutesSeconds`, `parseMGRS`, `parseUTM`, numeric validation functions, and the coordinate-parts APIs. (`packages/geo/src/index.ts:17-69`)
- `package.json` exposes root exports and explicit subpaths for the coordinate facade, each DD/DDM/DMS parser, MGRS/UTM parser, and internal modules. (`packages/geo/package.json`)
- The actual standalone parser contract is `(format, input) => [tokens, errors]`. DDM and DMS generated API pages document that order. The DD API page instead documents `(input, format)`, which differs from its implementation and tests.
- `createCoordinate(system?, format?)` accepts strings, configured-order tuples, and case-insensitive coordinate objects. Its documented result shape contains:
  ```ts
  {
    dd(format?): string;
    ddm(format?): string;
    dms(format?): string;
    mgrs(format?): string;
    utm(format?): string;
    errors: string[];
    raw: { LAT: number; LON: number };
    valid: boolean;
  }
  ```
- The README says `valid` means successfully parsed, `errors` holds errors, and `raw` exposes decimal LAT/LON values; it shows checking `coord.valid` before reading `coord.raw`. It separately documents `isValidNumericCoordinate` and `validateNumericCoordinate` as finite, normal-axis-range validation. (`packages/geo/README.md:116-132`, `136-211`, `293-307`)
- `packages/geo/ARCHITECTURE.md` describes the package as a published, inline coordinate parsing/formatting library with transient strings, tuples, normalized coordinate objects, and in-memory formatter caches. It does not add a separate `valid`/`raw` behavioral guarantee.

## Existing test coverage

`pnpm --filter @accelint/geo test -- --run` passed: **23 files, 1,208 tests**.

Current tests establish:

- Cross-system coordinate creation for DD, DDM, DMS, MGRS, and UTM, asserting all formatter outputs from each successful input. (`packages/geo/src/index.test.ts:26-83`)
- DD signed values, `+27.5916 , -099.4523`, exact `±90` and `±180`, LONLAT ordering, range errors, malformed dividers, and format mismatches. (`index.test.ts:261-285`)
- DDM compact/spaced forms, omitted letters/dividers, seconds rejection, ambiguous grouping, negative component rejection, signed degrees, and limits. (`index.test.ts:287-316`)
- DMS degrees-only input (`1 N 1`, `1 E 1`), omitted minute/second components, compact/spaced forms, ambiguity, component limits, sign/bearing conflicts, and signed degrees. (`index.test.ts:318-362`)
- Valid MGRS and UTM strings; malformed grid inputs; malformed 50,000-digit input must reject in under 500 ms. (`index.test.ts:364-449`)
- Plain-decimal magnitudes, including `0.0000001 N / 0 E`, raw LAT/LON assertions, DD/DDM/DMS round trips, and plain formatted output. (`index.test.ts:215-258`)
- Exact tuple/object boundaries, out-of-range values, `NaN`, positive/negative infinity, readonly tuples, object-key aliases, invalid input shapes, and empty raw values for invalid coordinates. (`index.test.ts:515-753`)
- MGRS/UTM grid-parts behavior: valid inputs, exact `84°N` and `80°S`, values just outside the grid band, non-finite inputs, `+180°` rejection, and `-180°`/`179.999°` success. (`index.test.ts:85-172`)
- `validateNumericCoordinate` directly tests finite checks, inclusive extrema, range failures, and both-axis error accumulation. (`internal/validate.test.ts:130-255`)

There are no literal parser test cases for one-sided-bearing defect inputs such as `-45 / 122 W`; `PROJECT-002` states those cases had no tests at its drafting point.

## Consumer behavior

The only non-geo production source file found that directly calls `createCoordinate` and uses the specified `coord` members is:

```text
packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts
```

| Function | Invalid result | Valid result |
| --- | --- | --- |
| `convertDisplaySegmentsToDD` | Returns `null` for incomplete input, invalid `coord`, or caught error. | Reads `coord.raw.LAT`/`.LON` and returns `{ lat, lon }`. |
| `validateCoordinateSegments` | Returns `[]` while any segment is incomplete. A bad string, `coord.valid === false`, or caught error yields `['Invalid coordinate value']`. | Returns `[]`. |
| `parseCoordinatePaste` | Excludes failed parser attempts; logs exceptions and continues; returns `[]` when no system parses. | Reads `raw`, then uses `.dd()`, `.ddm()`, `.dms()`, `.mgrs()`, or `.utm()` for a display string. |

`convertDDToDisplaySegments` and `getAllCoordinateFormats` no longer call `createCoordinate` for display conversion. They first require `isValidNumericCoordinate`, use geo’s parts functions, and map grid `ok: false` to `Not available at poles`. (`coordinate-utils.ts:470-548`, `603-681`, `703-769`, `989-1030`)

Design-toolkit evidence includes:

- Utility tests for valid/invalid segment conversion, range validation, DDM/DMS minute/second limits, all-format output, poles, copy formatting, geo-parts output compatibility, sub-`1e-6` round trips, and carry. (`coordinate-utils.test.ts`)
- Component tests that invalid completed coordinates call `onChange(null)`, show generic `Invalid coordinate value`, and invalid full-coordinate paste calls `onError('Invalid coordinate format', { pastedText })`. (`coordinate-field.test.tsx`)
- React Aria integration tests for `aria-invalid`, label/description/error relationships, and field-error rendering.
- Storybook stories for all five coordinate formats, validation, error state, controlled values, format conversion, and paste handling. The stories state internal normalization to DD.
- `coordinate-field.docs.mdx` says validation delegates to `@accelint/geo`, `onChange` receives `null` for invalid or incomplete input, validation waits for all segments, grid rows outside 80°S–84°N show `Not available at poles`, and paste error presentation is controlled by the integrator.

## Current OpenSpec requirements and related changes

The current relevant specification of record is `coordinate-formatting`; `bearing-range-measurement` also handles finite map points but does not govern coordinate-string parsing. `coordinate-grid-layers` contains no `createCoordinate`, `valid`, `raw`, or DD/DDM/DMS parser requirement.

`coordinate-formatting` requires:

1. `toDecimalDegreesParts`, `toDdmParts`, and `toDmsParts` accept a signed scalar plus `lat`/`lon`, return non-negative numeric parts and an N/S/E/W hemisphere, and map zero to N/E. They do not range-check per-axis values.
2. Carry occurs after rounding and keeps minutes/seconds under 60; default precisions are DD 6, DDM 4, and DMS 2, with an optional override.
3. `toMgrsParts` and `toUtmParts` return structured geodesy-derived grid fields.
4. Grid conversion returns `{ ok: true, value } | { ok: false, reason: 'out-of-range' }`, never throws, and treats `[0, 180]` as out of range.
5. `-80 <= lat <= 84` is inclusive for the grid parts APIs.
6. String formatters compose over parts and preserve byte-identical existing output; existing `format*` and `parse*` signatures do not change.
7. Map-toolkit preserves `--- -- ---- ----`; design-toolkit preserves its public utilities and segment ordering.
8. Geo does not normalize longitude; that remains map-toolkit behavior.
9. Lexing and lossless `Coordinate.dd()`/`.ddm()`/`.dms()` use plain decimal notation; the scenario for `0.0000001 N / 0 E` requires valid `raw: { LAT: 0.0000001, LON: 0 }`, while DD’s parser precision cap remains unchanged.

Relevant current scenarios include positive DDM parts (`12.5760` becomes `{ degrees: 12, minutes: 34.56, hemisphere: 'N' }`), negative longitude DMS parts, zero hemispheres, 60-second/minute carry, UTM/MGRS structured results, both inclusive grid edges, the eastern antimeridian failure, byte-identical strings, preserved design-toolkit segment arrays, and the plain-decimal round trip. (`openspec/specs/coordinate-formatting/spec.md`)

`bearing-range-measurement` requires non-finite map points to produce no measurement (`distanceMeters: 0`, `bearingDeg: 0`) and requires BaseMap drag-start/drag coordinates to be finite `[longitude, latitude]` pairs, with drag-end allowed to carry `coordinate: null`. It does not specify `createCoordinate` parsing or `Coordinate.raw` semantics.

Related archived changes:

- **`2026-09-10-consolidate-coordinate-formatting-into-geo`** introduced geo’s parts APIs, typed grid failures, inclusive grid bounds, parts-based map/design consumers, byte-identical string guarantees, and preserved CoordinateField public shapes.
- **`2026-09-10-plain-decimal-coordinate-magnitudes`** recorded the negative-exponent lexer/round-trip issue and required `toPlainDecimalString`; it retained DD’s existing 10-decimal parser cap.
- **`2026-09-16-bearing-range`** added geo `bearing`/`distance` behavior for map measurement but did not change coordinate-string parsing.
- **`2026-12-11-coordinate-turbo-generation-tasks`** concerns generated source task orchestration, not geographic coordinate parsing.

The active `fix-geo-coordinate-validity` change currently has only its questions file. The other active changes—`table-option-passthrough`, `beta-experimental-releases`, `refactor-light-dark-css`, and `add-select-cascade`—do not cover geo parsing, validation, or CoordinateField consumers.

## Verification, benchmark, and changeset conventions

- Root/package guidance requires a failing test before production-code changes for bug fixes; multi-file or behavioral changes use QRSPI/OpenSpec planning.
- Geo-specific instructions require reading its README and architecture before a package change, preserving input/order contracts, preferring errors for ambiguous parsing, and benchmarking parser/formatter hot paths.
- Geo scripts are:
  ```json
  {
    "bench": "pnpm vitest bench --run --dir src",
    "build": "pnpm tsdown",
    "format": "pnpm biome format . --write --verbose",
    "format:check": "pnpm biome format . --verbose",
    "lint": "pnpm biome lint . --verbose",
    "lint:package": "pnpm publint",
    "test": "pnpm vitest --dir=src",
    "typecheck": "pnpm tsc --noEmit -p tsconfig.dev.json"
  }
  ```
- The required repository verification order is:
  ```text
  pnpm run build
  pnpm run typecheck
  pnpm run test
  pnpm run lint
  pnpm run format
  ```
  CI also runs `pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, and `typecheck:scripts`. (`.github/workflows/ci.yml`)
- `turbo.json` defines `bench` with `dependsOn: ["^build"]`. No CI workflow invokes a benchmark script.
- `packages/geo` has no `*.bench.ts` file. The existing benchmark files are in `packages/predicates`.
  - `is-number/index.bench.ts` creates named benches, stores handles, and runs `await bench.compare(...benches)`.
  - `is-string/index.bench.ts` runs a single `bench(...).run()`.
  - `is-noyes/index.bench.ts` warns not to call `bench()` inside a loop because it causes heap-allocation errors.
- Installed Vitest is `5.1.2`. Its v5.1.2 documentation states:
  - benchmark files default to `*.bench.*` / `*.benchmark.*`;
  - `vitest bench` runs benchmark files only;
  - `bench.compare()` interleaves iterations to reduce environmental bias and reports `hz`, min/max/mean, percentiles, relative margin of error, and samples;
  - `writeResult` persists JSON results and `bench.from()` replays them, while result files must be generated in a designated environment because machines/OS/CPU load vary;
  - benchmark files and tests run sequentially;
  - imported function calls can include Vite module-runner export-getter overhead, so source and built-artifact benchmarks measure different things.
- `.changeset/config.json` sets public access, `main` as the base branch, and patch updating of internal dependencies. No current `.changeset` file mentions `@accelint/geo`.
- Historical geo changesets include:
  - the original parsing feature as a minor change;
  - sub-`1e-6` parsing/formatting as a patch explaining the previous lexer/conflict behavior;
  - parts APIs as a minor change while explicitly preserving `format*`, `parse*`, and `createCoordinate(...).mgrs()`/`.utm()` behavior;
  - UTM behavior correction and geodesy bearing/range additions as minor changes.
- `PROJECT-002` specifies that a future geo patch changeset must state that some formerly `valid: true` inputs now produce errors and name one-sided hemisphere input, DDM/DMS aggregate out-of-range input, and degrees-only DDM no longer producing `NaN`.

## Semantic impact analysis

`sem` is available at `/Users/devin.davies/.cargo/bin/sem`. Baseline-format impact commands were run with file qualification where entity names were ambiguous.

| Entity | Definition | Direct dependency / dependent facts | Transitive impact |
| --- | --- | --- | --- |
| `fixBearings` | `internal/pipes/fix-bearings.ts:58-112` | Depends on format, bearing/symbol constants, tokens, pipe result, and local helper functions; used by the `pipes` list, then `pipesRunner`. | 2 entities at depth 2; 9 affected test entities. |
| `createCoordinate` | `coordinates/coordinate.ts:212-316` | Depends on normalization, formatter/cache/error helpers, coordinate systems, input types, and default format. Direct dependents include CoordinateField conversion/validation/paste functions, root exports, and geo tests. | 132 entities at depth 2; 104 affected test entities. |
| `validateNumericCoordinate` | `internal/validate.ts:108-122` | Depends on `validateSignedRange`, LAT/LON limits; used by normal numeric input and grid projectability. | 25 entities at depth 2; 202 affected test entities. |
| `isValidNumericCoordinate` | `internal/validate.ts:150-159` | Used by CoordinateField display conversion and all-format generation, root/internal exports, and grid projectability. | 88 entities at depth 2; 210 affected test entities. |
| `parseDecimalDegrees` | `decimal-degrees/parser.ts:179-183` | Depends on its parser type/config and `createParser`; used by root export plus raw-parsing and DD test suites. | 3 entities; 2 affected test suites. |
| `parseDegreesDecimalMinutes` | `degrees-decimal-minutes/parser.ts:196-201` | Same structural dependency on `createParser`; used by root export plus raw-parsing and DDM test suites. | 3 entities; 2 affected test suites. |
| `parseDegreesMinutesSeconds` | `degrees-minutes-seconds/parser.ts:198-203` | Same structural dependency on `createParser`; used by root export plus raw-parsing and DMS test suites. | 3 entities; 2 affected test suites. |
| `coordinateSystems` | `coordinates/coordinate.ts:126-133` | Contains DD, DDM, DMS, MGRS, and UTM systems; referenced by the facade, root export, tests, and CoordinateField consumers. | `sem` reports 136 affected entities and 104 affected test entities. |

<!-- qrspi:complete -->
