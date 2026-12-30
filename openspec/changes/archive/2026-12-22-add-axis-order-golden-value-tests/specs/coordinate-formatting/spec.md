# Spec Delta

## MODIFIED Requirements

### Requirement: Signed input contract; no longitude normalization added

The parts functions SHALL accept finite signed numbers (per-axis) or a
signed `[lat, lon]` tuple (grid). This change SHALL NOT add longitude
normalization to `@accelint/geo`; `normalizeLongitude` SHALL remain in
`@accelint/map-toolkit`. Bearing/azimuth (compass) formatting is out of
scope.

#### Scenario: No normalization is applied to longitude input

- **GIVEN** a longitude already outside `[-180, 180)` such as `190`
- **WHEN** a parts function is called
- **THEN** geo does not wrap or normalize the value; normalization remains
the caller's responsibility via map-toolkit's `normalizeLongitude`

#### Scenario: Grid parts preserve latitude-first tuple meaning

- **GIVEN** New York as `[40.7128, -74.006]` and the position-swapped tuple
  `[-74.006, 40.7128]`, with both tuples numerically valid and in the grid band
- **WHEN** each tuple is converted to UTM and MGRS parts
- **THEN** the New York tuple returns UTM `18N 583959 4507351` and MGRS
  `18T WL 83959 07350`
- **THEN** the position-swapped tuple returns distinct, successful grid parts
  in UTM zone `37S` and MGRS zone `37`, band `C`, proving the first grid tuple
  element is latitude and the second is longitude
