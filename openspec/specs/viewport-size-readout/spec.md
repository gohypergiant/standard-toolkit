---
related: []
last_touched_by: unify-tile-size-basis
last_touched_on: 2026-12-23
---

# viewport-size-readout Specification

## Purpose

Define a dependable ground-dimension readout that agrees with the active map's Web Mercator projection and preserves established operator-facing output behavior.

## Requirements

### Requirement: Viewport ground dimensions use the map tile basis
The viewport size readout SHALL calculate ground width and height from the same 512-pixel Web Mercator tile basis that defines the rendered map world at the reported zoom and latitude.

#### Scenario: Standard map viewport reports matching nautical miles
- **GIVEN** a viewport with bounds `[-82, 22, -71, 52]`, zoom `5`, width `800`, and height `600`
- **WHEN** the viewport size is displayed in nautical miles
- **THEN** it displays `844 x 633 NM`

#### Scenario: Fractional zoom retains the shared projection basis
- **GIVEN** a viewport with valid bounds, pixel dimensions, and a finite fractional zoom
- **WHEN** the viewport size is displayed
- **THEN** its ground dimensions use the same 512-pixel map world basis at that zoom

### Requirement: Viewport size readout preserves supported output options
The viewport size readout SHALL retain all supported distance units, integer rounding, localized numeric formatting, and custom CSS class forwarding while applying the corrected ground dimensions.

#### Scenario: A supported alternate unit is selected
- **GIVEN** a valid viewport and a supported distance unit
- **WHEN** the viewport size is displayed
- **THEN** it displays rounded dimensions using that unit's existing symbol and localized number formatting

### Requirement: Viewport size readout remains available only for valid state
The viewport size readout SHALL return its existing unavailable fallback when bounds are missing or invalid, zoom is invalid, latitude is outside the supported range, or either viewport dimension is zero.

#### Scenario: Viewport state is not yet available
- **GIVEN** a viewport event has not supplied valid bounds, zoom, width, and height
- **WHEN** the viewport size is displayed
- **THEN** it displays the existing unavailable fallback

#### Scenario: Crossed antimeridian bounds are valid
- **GIVEN** valid viewport bounds that cross the antimeridian and valid zoom and dimensions
- **WHEN** the viewport size is displayed
- **THEN** it returns a formatted ground-size readout rather than the unavailable fallback

## Related Specs
