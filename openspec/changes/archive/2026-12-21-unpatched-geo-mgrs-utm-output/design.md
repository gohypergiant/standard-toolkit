---
change: unpatched-geo-mgrs-utm-output
created_at: "2026-12-21T18:02:42Z"
started_at: "2026-12-21T18:11:04Z"
specs_touched: [coordinate-formatting, coordinate-validity]
decisions:
  - id: D1
    choice: "Use the existing port as a private MGRS/UTM implementation boundary"
    rationale: "Ship documented behavior without installer patches, a new dependency, a fork, or public API changes."
    alternatives: ["Retain the pnpm patch", "Use a smaller private wrapper", "Upgrade upstream", "Publish a fork or dependency"]
  - id: D2
    choice: "Keep established external contracts and conservative failures"
    rationale: "Map Toolkit and Design Toolkit depend on the current result, parser, formatter, and tuple-order contracts."
    alternatives: ["Expand grid validity", "Normalize longitude", "Add a second result type"]
  - id: D3
    choice: "Remove the workspace patch only after package-level proof"
    rationale: "The required regression and consumer evidence must demonstrate that the port replaces the patch."
    alternatives: ["Remove the patch first", "Keep the patch indefinitely"]
---

# Design

## Current State

See `proposal.md` for the motivation and the change-local deltas for the
behavior contract. Today, `packages/geo` imports `geodesy/mgrs` and
`geodesy/utm` in its MGRS/UTM parts and parser modules. The workspace patch
changes three `geodesy@2.4.0` behaviors: latitude-band rounding, the northern
UTM northing limit, and the southern UTM northing limit.

`toUtmParts` and `toMgrsParts` first share `isGridProjectable`, then obtain
geodesy fields directly. They catch conversion errors and map them to the
existing typed out-of-range result. `parseMGRS` and `parseUTM` retain their
system-specific validation and map geodesy conversion failures to ordinary
parse errors before `createCoordinate` applies final geographic validity.

An uncommitted TypeScript port of the MGRS/UTM dependency chain already exists
under `packages/geo/src/geodesy`. The parsers point to it, but the parts
functions still import stock `geodesy`. Its `9,329,006` northern validation
limit also rejects required Svalbard rows near `9,331,737`, and its staged root
barrel additions would expose unrelated port internals publicly. It therefore
cannot meet the documented contract unchanged.

```text
Current workspace                    Packed consumer
[lat, lon] / grid string              [lat, lon] / grid string
        |                                      |
  geo parts/parser                       geo parts/parser
        |                                      |
patched geodesy@2.4.0                  stock geodesy@2.4.0
        |                                      |
  documented edge result              edge conversion may fail
```

`tsdown` leaves the changed bare imports unbundled. Native Node ESM does not
resolve those extensionless `geodesy` subpaths, although Vitest/Vite does.
`@accelint/map-toolkit` formats cursor coordinates through these parts
functions; `@accelint/design-toolkit` converts their successful fields into
CoordinateField segments. Neither consumer owns the grid-validity boundary.

## Desired End State

A packed `@accelint/geo` package routes its MGRS/UTM conversion and parsing
through a package-private port of the required geodesy chain and preserves all
documented MGRS/UTM conversion, rendering, parsing, and `Coordinate` validity
behavior at `-80°` through `84°`, including Svalbard extended zones. Existing
public exports, tuple order, error/result shapes, consumer segment arrays, and
fallback strings remain unchanged.

```text
[lat, lon] --> isGridProjectable --> private geo port --> parts --> renderer
                                  |                         |
                                  +-- typed out-of-range     +-- published package source

grid string --> existing lexical validation --> private decode --> lat/lon --> Coordinate validity
```

## Goals / Non-Goals

**Goals:**

- Own the three boundary corrections in a package-private `@accelint/geo`
  port rather than in a workspace-only transitive-dependency patch.
- Exercise numeric conversion, legacy rendering, direct parsing, and
  `createCoordinate` through a packed clean consumer running in Vitest or a
  bundler.
- Remove the workspace patch only after the replacement proves equivalent at
  normal, boundary, antimeridian, and extended-zone inputs.

**Non-Goals:**

- Upgrade or fork `geodesy`; change grid limits; normalize grid longitude;
  alter public types or output formats; or change map/design consumer UI.
- Export port internals, broadly repair extensionless Node ESM imports, or
  change unrelated `geodesy` paths outside the MGRS/UTM dependency chain.
- Add CoordinateField stories or change React Aria behavior.

## Patterns to Follow

- `packages/geo/src/coordinates/utm/parts.ts`: keep
  `isGridProjectable` as the single numeric grid gate and preserve the total
  `GridPartsResult` union.
- `packages/geo/src/coordinates/mgrs/parts.ts`: continue returning direct grid
  fields and rendering parts without a formatted-string parse-back.
- `packages/geo/src/coordinates/mgrs/parser.ts` and `utm/parser.ts`: retain
  conservative lexical validation and the established parse-result error shape
  while routing conversion through the package-private port.
- `packages/geo/src/geodesy/mgrs.ts` and `utm.ts`: preserve upstream license
  attribution, restrict the port to private implementation use, and add the
  missing edge coverage before changing its validation limits.
- `packages/geo/src/index.test.ts`: extend the existing `it.each` boundary and
  extended-zone matrix instead of introducing an incompatible test style.

## Patterns to Avoid

- Do not expose geodesy exceptions, return an empty grid string from a parts
  function, or duplicate the grid gate in map-toolkit or design-toolkit.
- Do not depend on a package-manager patch being applied in a consumer.
- Do not expose ported DMS, vector, datum, or projection helpers from the
  `@accelint/geo` public barrel.
- Do not use a formatter-to-parser round trip to obtain grid fields.
- Do not accept a performance regression in these parser/formatter hot paths
  without recorded measurement and approval.

## Resolved Decisions

### Decision 1: Use the existing port as a private MGRS/UTM implementation boundary

**Choice:** Complete and use the existing package-private port of the required
MGRS/UTM geodesy chain. Route both parts conversion and parser conversion
through it, retain no new root-barrel exports, and limit port changes to stable
band selection plus validated UTM northing bounds for the documented grid band.

**Rationale:** The port makes the package's documented behavior independent of
installer workspace settings without adding a dependency or requiring a
published fork. It can preserve existing public contracts while concentrating
maintenance and regression coverage in the package that owns the behavior.

**Alternatives Considered:** Retain the pnpm patch (not included in packed
consumers); use a smaller private compatibility wrapper over stock geodesy
(still requires duplicating the affected internals); upgrade to upstream (the
needed fixes are unreleased and their northern-limit behavior requires separate
validation); or publish a fork/new dependency (adds dependency and maintenance
surface).

### Decision 2: Keep the current external contract and conservative failures

**Choice:** Preserve `[lat, lon]` input order, inclusive `-80 ≤ lat ≤ 84`,
`+180°` typed failure, parts field shapes, legacy `RangeError` formatter
behavior, parser error tuples, and final `Coordinate` validation. The
compatibility boundary must not normalize or infer input.

**Rationale:** map-toolkit and design-toolkit already rely on these contracts;
the deltas require an implementation correction, not consumer migration.

**Alternatives Considered:** Expand validity beyond the grid band, normalize
longitude in geo, or add a second success/error type (all change established
consumer behavior without addressing the publication defect).

### Decision 3: Remove the workspace patch only after package-level proof

**Choice:** First add failing regressions against stock behavior, complete the
private port and redirect all affected parts/parser paths, then remove
`patchedDependencies`, the patch file, and its lockfile identity. Add a patch
changeset for `@accelint/geo`.

**Rationale:** The order prevents the workspace patch from masking a gap and
makes package publication, not local linking, the acceptance environment.

**Alternatives Considered:** Remove the patch first (breaks the existing suite
before a replacement exists) or keep it indefinitely (retains divergent
consumer behavior).

## Accessibility and Consumer Compatibility

No design-toolkit component or map-toolkit presentation code changes. The
existing CoordinateField segment order, React Aria field wiring, keyboard
operation, focus order, labels, screen-reader output, and unavailable-value
behavior remain unchanged. No Storybook story is needed; compatibility tests
must verify the existing segment arrays and map fallback strings where the new
geo behavior reaches those consumers.

## Performance Implications

MGRS/UTM conversion and parsing are known hot paths and can run from map cursor
formatting. The design adds no consumer-side work and must keep the normal path
bounded and allocation-comparable to the current direct conversion path.

| Constraint | Validation |
| --- | --- |
| Map interaction frame budget | No direct map code change; geo work remains suitable for the 16.67 ms 60 fps budget. |
| Measurement | Record before/after `pnpm` Vitest benchmark results for representative normal, `-80°`, `84°`, and Svalbard cases after routing the parts and parser paths through the private port. |
| Acceptance | No unapproved regression; if results show a measurable trade-off, obtain approval before accepting it. |

## Risks / Trade-offs

- **Private port drifts from upstream behavior** → Keep it private, preserve
  upstream license attribution, limit it to the required dependency chain, and
  cover ordinary, exact-band, near-band, antimeridian, and Svalbard cases.
- **The port's northing bound still rejects supported Svalbard rows** → Derive
  and prove the replacement limit with the exact extended-zone regression matrix
  before removing the workspace patch.
- **Removing the workspace patch alters other workspace resolution** → Reinstall
  to update the lockfile and run the repository verification gate after removal.
- **Port redirection leaves a stock import in an affected path** → Assert both
  parts and parser edge behavior from the packed package in Vitest or a bundler.
- **A tarball test falsely uses workspace linking or patched dependencies** →
  Install the generated package into a new temporary project and assert the
  resolved production dependency before running the smoke cases.

## Migration Plan

1. Obtain implementation approval for the root workspace patch-config change
   and tracked patch-file removal; create failing stock-runtime regressions.
2. Complete the private MGRS/UTM port, remove its staged public-barrel exports,
   and redirect all affected parts and parser paths without changing public
   signatures or error mapping.
3. Verify direct parts, legacy renderers, parsers, and Coordinates, including
   the exact extended-zone northing matrix and latitude-band boundaries.
4. Pack `@accelint/geo`, install it in a clean temporary consumer, and run
   normal, `-80°`, `84°`, Svalbard, and `[-72, -179]` smoke cases through Vitest
   or a supported bundler. Leave plain Node ESM subpath resolution to its
   separate issue.
5. Remove the workspace patch registration and patch material, refresh the
   lockfile through pnpm, run benchmarks, add the patch changeset, and run the
   required verification gate.
6. Before publishing, rollback by restoring the patch configuration and
   lockfile only if package proof fails. After publishing, issue a corrective
   patch release rather than relying on consumer patch configuration.

## Open Questions

No unresolved questions.

## Illustration

[View the published-runtime boundary illustration](./design-illustration.html).
