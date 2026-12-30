# Spec Delta

## MODIFIED Requirements

### Requirement: Grid parts formatters for MGRS/UTM read geodesy fields directly

`@accelint/geo` SHALL expose free functions `toMgrsParts` and `toUtmParts`
that accept a signed `[lat, lon]` tuple and return the grid parts read
directly from the geodesy `Mgrs`/`Utm` objects, without formatting to a
string and re-parsing it.

- `toMgrsParts` SHALL return `{ zone, band, e100k, n100k, easting, northing }`.
- `toUtmParts` SHALL return `{ zone, hemisphere, easting, northing }`.

`easting` and `northing` SHALL be the rounded integers geodesy yields.
Non-finite input SHALL be rejected via the existing
`validateNumericCoordinate` path used by the grid formatters. The documented
success behavior SHALL be available in a packed consumer installation that
resolves only the package's declared production dependencies.

#### Scenario: UTM parts for Washington, D.C.

- **GIVEN** the signed tuple `[38.8977, -77.0365]`
- **WHEN** `toUtmParts([38.8977, -77.0365])` is called
- **THEN** it returns `{ ok: true, value }` where `value` carries a numeric
  `zone`, a `hemisphere`, and integer `easting`/`northing`

#### Scenario: MGRS parts expose the grid-square identifiers

- **GIVEN** a valid in-band `[lat, lon]` tuple
- **WHEN** `toMgrsParts([lat, lon])` is called
- **THEN** it returns `{ ok: true, value }` where `value` carries `zone`,
  `band`, `e100k`, `n100k`, and integer `easting`/`northing`

#### Scenario: Packed consumers convert supported edge coordinates

- **GIVEN** `@accelint/geo` is packed and installed into a clean consumer
  project, with its declared production dependencies resolved normally
- **WHEN** the consumer calls `toMgrsParts([-72, -179])`,
  `toUtmParts([-80, 0])`, and `toMgrsParts([84, 39])`
- **THEN** each call returns `{ ok: true, value }` without an unhandled
  dependency-conversion exception

### Requirement: 80°S–84°N inclusive boundary checked once in geo

The grid parts functions SHALL treat `-80 ≤ lat ≤ 84` as valid, inclusive
at both edges. This boundary SHALL be the single definition; consumers SHALL
NOT keep their own stricter guards. The boundary behavior SHALL be identical
in a packed consumer installation and SHALL NOT rely on workspace-only
transitive-dependency modifications.

#### Scenario: Both band edges are inclusive

- **GIVEN** the boundary latitudes `-80` (80°S) and `84` (84°N) with a valid
  longitude
- **WHEN** `toUtmParts([-80, lon])` and `toUtmParts([84, lon])` are called
- **THEN** both return `{ ok: true, value }`

#### Scenario: Just outside the south edge is out-of-range

- **GIVEN** a latitude just below `-80` (e.g. `-80.0001`)
- **WHEN** `toUtmParts([-80.0001, lon])` is called
- **THEN** it returns `{ ok: false, reason: 'out-of-range' }`

#### Scenario: A northern extended zone is valid at the grid edge

- **GIVEN** the signed tuple `[84, 39]`, within a northern extended UTM zone
- **WHEN** `toMgrsParts([84, 39])` is called
- **THEN** it returns `{ ok: true, value }` rather than an out-of-range
  result or a thrown conversion error
