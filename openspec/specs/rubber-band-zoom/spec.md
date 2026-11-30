---
related: [base-map-behavior]
last_touched_by: maplibre-v6-migration
last_touched_on: 2026-11-30
---

# rubber-band-zoom Specification

## Purpose

Defines rubber-band zoom (RBZ), the Shift-armed drag-to-zoom gesture on `BaseMap`. The behaviour must stay the same across maplibre-gl major versions, because consumers and the measurement tool depend on its arming, cancel and suppression rules.

## Requirements

### Requirement: RBZ SHALL arm on Shift for the active map only
With `enableRbz` set, the system SHALL arm the gesture when Shift is pressed and the map is the active (most recently hovered) map. While armed, the drag SHALL draw a selection rectangle instead of panning.

#### Scenario: Shift then drag draws a rectangle
- **WHEN** `enableRbz` is set, the pointer has hovered map `main`, and the user presses Shift and drags from `(400, 300)` to `(800, 500)`
- **THEN** a selection rectangle follows the pointer
- **THEN** the map center does not change during the drag

#### Scenario: Drag without Shift pans
- **WHEN** `enableRbz` is set and the user drags without Shift
- **THEN** the map pans and no rectangle is drawn

#### Scenario: Map never hovered does not arm
- **WHEN** Shift is pressed before the pointer has ever hovered map `main`
- **THEN** RBZ does not arm and a drag pans the map

#### Scenario: Only the hovered map arms
- **WHEN** maps `alpha` and `beta` both have `enableRbz` and the pointer last hovered `beta`
- **WHEN** Shift is pressed
- **THEN** only `beta` arms

#### Scenario: Held Shift arms once
- **WHEN** Shift is held and the browser sends repeated key events
- **THEN** the gesture arms once and is not re-armed by the repeats

### Requirement: RBZ SHALL zoom to the rectangle on release
On mouse release, the system SHALL animate the map to fit the selected rectangle, so that the whole rectangle is visible, and then return the map to normal pan behaviour.

#### Scenario: Zoom into a region
- **WHEN** the user Shift-drags a rectangle around `[10, 20]` to `[11, 21]` on a world view at zoom `3` and releases
- **THEN** the map animates to a zoom above `3`
- **THEN** both `[10, 20]` and `[11, 21]` are visible after the animation
- **THEN** the map is not left in a stuck zoom or pan state

#### Scenario: Shift released disarms
- **WHEN** the user releases Shift without dragging
- **THEN** pan is available again on the next drag

### Requirement: RBZ SHALL ignore tiny drags and support Escape cancel
The system SHALL NOT zoom when the drag is shorter than 3 px, and SHALL cancel an in-progress rectangle when Escape is pressed with the map container focused.

#### Scenario: Click without a real drag
- **WHEN** the user Shift-presses at `(400, 300)` and releases at `(401, 301)`
- **THEN** the map does not zoom and no rectangle remains

#### Scenario: Escape cancels
- **WHEN** a rectangle is being drawn and the user presses Escape with the map container focused
- **THEN** the rectangle is removed
- **THEN** releasing the mouse does not zoom the map

### Requirement: RBZ SHALL honour its configuration options
The system SHALL apply the documented `rbzOptions`: `origin`, `constrainAspectRatio`, `buffer`, `style` and `shouldActivate`.

#### Scenario: Center origin grows symmetrically
- **WHEN** `rbzOptions={{ origin: 'center' }}` and the user drags `+100 px` right and `+50 px` down from `(400, 300)`
- **THEN** the rectangle is centered on `(400, 300)` and measures `200 x 100 px`

#### Scenario: Aspect ratio constrained
- **WHEN** `rbzOptions={{ constrainAspectRatio: true }}` in a `1280 x 720` container and the user drags freely
- **THEN** the rectangle's width-to-height ratio equals `1280:720`

#### Scenario: Geographic buffer
- **WHEN** `rbzOptions={{ buffer: { amount: 10, unit: 'nauticalmiles' } }}`
- **THEN** the final view contains the rectangle plus a margin of about 10 NM on each side

#### Scenario: Default and custom style
- **WHEN** no `style` is given
- **THEN** the rectangle uses border `#39b7fa`, width `2 px`, fill `rgba(57, 183, 250, 0.1)`
- **WHEN** `style={{ borderColor: '#ff0000' }}` is given
- **THEN** only the border color changes

#### Scenario: shouldActivate refuses
- **WHEN** `shouldActivate` returns `false` as Shift is pressed
- **THEN** RBZ does not arm

### Requirement: RBZ SHALL respond to bus zoom control events
The system SHALL stop arming on `map:disableZoom` and resume arming on `map:enableZoom`, for the named map only.

#### Scenario: Measurement with Shift suppresses RBZ
- **WHEN** `useMeasurement('main', 'shift')` is mounted and Shift is pressed, so `map:disableZoom` `{ id: 'main' }` is emitted
- **THEN** Shift-drag does not draw a zoom rectangle
- **WHEN** Shift is released and `map:enableZoom` `{ id: 'main' }` is emitted
- **THEN** RBZ can arm again

#### Scenario: Control events target one map
- **WHEN** `map:disableZoom` is emitted with `{ id: 'alpha' }`
- **THEN** RBZ still arms on map `beta`

### Requirement: RBZ SHALL be the only Shift-drag zoom when enabled
The system SHALL ensure that exactly one zoom gesture responds to Shift+drag. With `enableRbz` the native box zoom is off unless `boxZoom` is set explicitly. Without it, the native box zoom works.

#### Scenario: RBZ enabled, native box zoom off by default
- **WHEN** `enableRbz` is set and `boxZoom` is not set, and the user Shift-drags
- **THEN** a single RBZ zoom animation runs

#### Scenario: RBZ disabled, native box zoom works
- **WHEN** `enableRbz` is not set and the user Shift-drags from zoom `3`
- **THEN** the native box zoom runs and the map zooms in (for example from `3` to `6`)

### Requirement: RBZ SHALL clean up with its map
The system SHALL remove the selection rectangle and every window-level listener when the map is removed, and SHALL NOT throw on later key presses.

#### Scenario: Unmount removes listeners
- **WHEN** a map with `enableRbz` unmounts
- **THEN** no Shift listener remains on the window
- **THEN** pressing Shift afterwards throws no error and affects no map

#### Scenario: Unmount during a drag
- **WHEN** the map unmounts while a rectangle is being drawn
- **THEN** the rectangle element is removed and no error is thrown

## Related Specs

- [base-map-behavior](../base-map-behavior/spec.md) - Defines the consumer-observable contract of `BaseMap`: rendering, camera sync, bus events, load timing, lifecycle safety and map isolation.
