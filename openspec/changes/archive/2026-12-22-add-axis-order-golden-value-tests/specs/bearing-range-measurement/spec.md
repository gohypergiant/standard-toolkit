# Spec Delta

## MODIFIED Requirements

### Requirement: Geo package SHALL export bearing and distance functions

The system SHALL provide `bearing(pointA, pointB)` and `distance(pointA, pointB)` functions in `@accelint/geo` built on the existing geodesy dependency.

#### Scenario: Bearing calculation

- **WHEN** pointA is `[0.0, 0.0]` and pointB is `[1.0, 1.0]`
- **THEN** `geo.bearing(pointA, pointB)` returns initial bearing in degrees (0-360)

#### Scenario: Distance calculation

- **WHEN** pointA is `[0.0, 0.0]` and pointB is `[1.0, 0.0]`
- **THEN** `geo.distance(pointA, pointB)` returns great-circle distance in meters

#### Scenario: Antipodal points

- **WHEN** pointA is `[0.0, 0.0]` and pointB is `[180.0, 0.0]` (antipodal)
- **THEN** `geo.distance(pointA, pointB)` returns half Earth's circumference (~20,000 km)
- **THEN** `geo.bearing(pointA, pointB)` returns a valid bearing (90° or 270°)

#### Scenario: Antimeridian crossing

- **WHEN** pointA is `[179.0, 0.0]` and pointB is `[-179.0, 0.0]`
- **THEN** `geo.distance(pointA, pointB)` calculates shortest great-circle path across antimeridian
- **THEN** `geo.bearing(pointA, pointB)` returns correct bearing (~90°)

#### Scenario: Geodesic midpoint

- **WHEN** pointA is `[0.0, 0.0]` and pointB is `[10.0, 0.0]`
- **THEN** `geo.midpoint(pointA, pointB)` returns the point halfway along the great-circle path (`[5.0, 0.0]`)

#### Scenario: Known locations use longitude-first geodesy tuples

- **GIVEN** London `[-0.1278, 51.5074]` and Paris `[2.3522, 48.8566]`, where each
  tuple is `[longitude, latitude]`
- **WHEN** `geo.distance` and `geo.bearing` calculate the trip from London to Paris
- **THEN** the distance is approximately `343556` meters and the initial bearing is
  approximately `148.1°`
- **THEN** passing the same numeric values as `[latitude, longitude]` produces
  different finite values rather than the London-to-Paris result
