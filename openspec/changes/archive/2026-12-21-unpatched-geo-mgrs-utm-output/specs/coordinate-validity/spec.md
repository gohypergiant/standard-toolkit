# Spec Delta

## MODIFIED Requirements

### Requirement: String Coordinates validate final decimal values

After any supported coordinate string is converted to decimal latitude and
longitude, `createCoordinate` SHALL require both values to be finite and within
inclusive latitude `[-90, 90]` and longitude `[-180, 180]` bounds. A failed
check SHALL return `valid: false`, a non-empty `errors` list, and empty `raw`.
Valid MGRS and UTM strings representing positions in the inclusive `-80°`
through `84°` grid band SHALL satisfy this requirement when parsed from a
packed consumer installation.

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
