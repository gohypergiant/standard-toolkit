---
related: [coordinate-formatting]
last_touched_by: unpatched-geo-mgrs-utm-output
last_touched_on: 2026-12-21
---

# coordinate-validity Specification

## Purpose

Defines which coordinate strings produce a trustworthy normalized Coordinate and
ensures a valid result always contains finite, in-range latitude and longitude.

## Requirements

### Requirement: One-sided hemisphere notation is rejected

A DD, DDM, or DMS coordinate string supplied to `createCoordinate` SHALL be
invalid when exactly one coordinate half includes an `N`, `S`, `E`, or `W`
hemisphere letter. The unmarked half SHALL NOT have its hemisphere, numeric
sign, or value inferred from the marked half.

#### Scenario: A left-only hemisphere is rejected in latitude-first order

- **GIVEN** DD input `45 N / -122` in `LATLON` order
- **WHEN** it is converted to a Coordinate
- **THEN** `valid` is `false`, `raw` is empty, and `errors` is non-empty

#### Scenario: A right-only hemisphere is rejected in longitude-first order

- **GIVEN** DDM input `-122 15 / 45 N` in `LONLAT` order
- **WHEN** it is converted to a Coordinate
- **THEN** `valid` is `false`, `raw` is empty, and `errors` is non-empty

#### Scenario: Complete and sign-only notation retain their meaning

- **GIVEN** DD inputs `45 N / 122 W` and `45 / -122` in `LATLON` order
- **WHEN** each is converted to a Coordinate
- **THEN** each result is valid with raw latitude `45` and longitude `-122`

### Requirement: String Coordinates validate final decimal values

After any supported coordinate string is converted to decimal latitude and
longitude, `createCoordinate` SHALL require both values to be finite and within
inclusive latitude `[-90, 90]` and longitude `[-180, 180]` bounds. A failed
check SHALL return `valid: false`, a non-empty `errors` list, and empty `raw`.

#### Scenario: DDM aggregate latitude beyond the boundary is invalid

- **GIVEN** DDM input `90 30 N / 122 15 W` in `LATLON` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is invalid rather than exposing latitude `90.5` in `raw`

#### Scenario: DMS aggregate longitude beyond the boundary is invalid

- **GIVEN** DMS input `180 0 1 W / 45 0 0 N` in `LONLAT` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is invalid rather than exposing longitude below `-180` in `raw`

#### Scenario: A valid grid coordinate remains a valid Coordinate

- **GIVEN** a valid MGRS or UTM string that converts to finite, in-range latitude and longitude
- **WHEN** it is converted to a Coordinate
- **THEN** `valid` is `true` and `raw` contains the converted latitude and longitude

#### Scenario: Packed consumers parse grid-boundary strings

- **GIVEN** a clean consumer installation of packed `@accelint/geo`, MGRS
  input `31X DP 65005 29005`, and UTM input `31 S 441868 1116915`
- **WHEN** each input is converted to a Coordinate with its corresponding
  coordinate system
- **THEN** each result has `valid: true`, finite `raw` latitude and longitude
  values, and no dependency-conversion error

### Requirement: Degrees-only DDM uses zero minutes

DDM input with a degree and optional hemisphere but no minute token SHALL treat
the missing minute value as zero. A successful degrees-only DDM conversion
SHALL produce finite decimal values and retain the configured coordinate order.

#### Scenario: Latitude-first degrees-only DDM is valid

- **GIVEN** DDM input `45 N / 122 W` in `LATLON` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is valid with raw latitude `45` and longitude `-122`

#### Scenario: Longitude-first degrees-only DDM is valid

- **GIVEN** DDM input `122 W / 45 N` in `LONLAT` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is valid with raw latitude `45` and longitude `-122`

### Requirement: Existing public parsing contracts remain compatible

The public DD, DDM, and DMS parser signatures and tuple return shapes SHALL
remain unchanged. Correctly formed strings at inclusive axis boundaries and
well-formed signed input without hemisphere letters SHALL continue to produce
valid Coordinates and existing formatter output.

#### Scenario: Inclusive signed boundaries remain valid

- **GIVEN** DD input `-90 / 180` in `LATLON` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is valid with raw latitude `-90` and longitude `180`

#### Scenario: Signed decimal input remains valid

- **GIVEN** DD input `+27.5916 , -099.4523` in `LATLON` order
- **WHEN** it is converted to a Coordinate
- **THEN** the result is valid with raw latitude `27.5916` and longitude `-99.4523`

## Related Specs

- [coordinate-formatting](../coordinate-formatting/spec.md) - Structured, per-part coordinate formatting (DD/DDM/DMS/MGRS/UTM) in `@accelint/geo` — the parts data model, carry/precision rules, boundary handling, and out-of-range signaling that string formatters compose over.
