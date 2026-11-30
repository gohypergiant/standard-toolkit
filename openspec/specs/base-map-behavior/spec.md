---
related: [rubber-band-zoom]
last_touched_by: maplibre-v6-migration
last_touched_on: 2026-11-30
---

# base-map-behavior Specification

## Purpose

Defines the consumer-observable contract of `BaseMap`: rendering, camera sync, bus events, load timing, lifecycle safety and map isolation. The contract must hold regardless of the map and overlay libraries underneath, so a library upgrade can be verified against it in a real browser.

## Requirements

### Requirement: BaseMap SHALL initialise and render on maplibre-gl v6
The system SHALL create the map, draw deck layers on it and report load without unhandled errors on maplibre-gl v6, in mercator projection (`2D`, `2.5D`) and in globe projection (`3D`).

#### Scenario: Mercator map renders a layer
- **WHEN** `<BaseMap id="main" defaultView="2D">` renders a scatterplot layer at `[0, 0]` in a WebGL2 browser
- **THEN** exactly one `canvas.maplibregl-canvas` exists inside the map container
- **THEN** the layer's pixels are visible at the canvas center
- **THEN** no unhandled error or error-boundary fallback occurs

#### Scenario: Globe map renders a layer
- **WHEN** `<BaseMap id="main" defaultView="3D">` renders the same layer
- **THEN** the map projection is globe
- **THEN** the layer is drawn completely, with no missing patches
- **THEN** no unhandled error occurs

#### Scenario: Map errors are reported
- **WHEN** the map emits an `error` event (for example a tile or worker load failure)
- **THEN** the error is written to the console
- **THEN** the map keeps running

### Requirement: Camera state SHALL be controlled without echo loops
The system SHALL treat the camera store as the source of truth: each user movement is written to it, and a programmatic store update moves the map, without either direction re-triggering the other.

#### Scenario: User zoom is reflected in the store
- **WHEN** the user wheel-zooms the map from zoom `3` to zoom `5`
- **THEN** the camera store holds zoom `5`
- **THEN** the last `map:viewport` event reports zoom `5`

#### Scenario: Zoom stops at the configured maximum
- **WHEN** `mapLibreOptions={{ maxZoom: 18 }}` is set and the user wheel-zooms past the limit
- **THEN** the map zoom is `18`
- **THEN** the camera store and the last `map:viewport` event also report `18`, not a larger value

#### Scenario: Programmatic update moves the map once
- **WHEN** the camera store is set to `{ longitude: 10, latitude: 20, zoom: 5 }`
- **THEN** the map settles at that center and zoom
- **THEN** no further camera writes occur after the map is idle

#### Scenario: Pitch is clamped at 85 degrees
- **WHEN** the user tilts in `2.5D` past 85 degrees
- **THEN** pitch is `85`
- **THEN** no repeated move events or store writes occur at the limit

### Requirement: Tilt gestures SHALL NOT pan the map
The system SHALL tilt and rotate on right-drag or Ctrl+left-drag in `2.5D` without moving the map center.

#### Scenario: Ctrl+left-drag tilts only
- **WHEN** the user holds Ctrl and drags left from `(400, 300)` to `(400, 360)` in `2.5D` from center `[10, 20]`
- **THEN** pitch changes
- **THEN** the map center remains `[10, 20]`

#### Scenario: Right-drag tilts only
- **WHEN** the user right-drags from `(400, 300)` to `(460, 300)` in `2.5D`
- **THEN** bearing or pitch changes
- **THEN** the map center is unchanged

#### Scenario: 2D view keeps pitch at zero
- **WHEN** the user performs a tilt gesture in `2D`
- **THEN** pitch remains `0`

### Requirement: BaseMap SHALL emit pointer and viewport events on the bus
The system SHALL emit `map:click`, `map:hover` and `map:viewport` with the documented payloads, each carrying the emitting map's `id`.

#### Scenario: Click on a pickable object
- **WHEN** the user clicks a symbol drawn at the canvas center on map `main`
- **THEN** `map:click` is emitted with `{ info, event, id: 'main' }`
- **THEN** `info` identifies the picked object and layer

#### Scenario: Hover emits with the pointer event
- **WHEN** the pointer moves over map `main`
- **THEN** `map:hover` is emitted with `{ info, event, id: 'main' }`

#### Scenario: Viewport emitted after load and resize
- **WHEN** map `main` finishes loading in a `1280 x 720` container
- **THEN** `map:viewport` is emitted with `{ bounds: [minLon, minLat, maxLon, maxLat], latitude, longitude, zoom, width: 1280, height: 720, id: 'main' }`
- **WHEN** the container is resized to `800 x 600`
- **THEN** `map:viewport` is emitted with `width: 800` and `height: 600`

#### Scenario: Bounds absent before the viewport exists
- **WHEN** a viewport event is emitted before the viewport is initialised
- **THEN** `bounds` is `undefined` and the other fields are present

### Requirement: onLoad SHALL fire once, after projection is applied
The system SHALL call a consumer `onLoad` exactly once per map instance, after the map has loaded and the projection for the current view has been applied.

#### Scenario: Globe applied before onLoad
- **WHEN** `<BaseMap defaultView="3D" onLoad={fn}>` finishes loading
- **THEN** `fn` is called once
- **THEN** the map projection is already globe when `fn` runs

#### Scenario: Re-render does not call onLoad again
- **WHEN** a loaded map re-renders with a new `onLoad` function
- **THEN** the new function is not called

#### Scenario: Picking tracks the map after load
- **WHEN** `onLoad` is supplied and the map then moves to `[10, 20]` at zoom `5`
- **THEN** picking at the canvas center returns the object drawn at `[10, 20]`

### Requirement: Mount, unmount and remount SHALL be safe
The system SHALL start, stop and restart a map without throwing, including a React StrictMode double mount, an `id` change, and hide then show of the host tree.

#### Scenario: StrictMode double mount
- **WHEN** `BaseMap` mounts under React StrictMode
- **THEN** exactly one live map and one live canvas exist after settling
- **THEN** no error is thrown

#### Scenario: Unmount before load completes
- **WHEN** `BaseMap` unmounts while the style is still loading
- **THEN** no error is thrown and no listeners remain on the window

#### Scenario: id change remounts
- **WHEN** the `id` prop changes from `alpha` to `beta`
- **THEN** a new map starts with fresh camera and mode state
- **THEN** state for `alpha` is cleaned up

#### Scenario: Hide then show
- **WHEN** the host tree is hidden and shown again
- **THEN** no error is thrown during the hide or the show
- **THEN** the map is interactive and emits `map:viewport` after the show

### Requirement: Maps SHALL be isolated by id
The system SHALL keep camera, mode and control state separate per `id`, and SHALL apply control events only to the map whose `id` they name.

#### Scenario: Pan disabled on one map
- **WHEN** maps `alpha` and `beta` are mounted and `map:disablePan` is emitted with `{ id: 'alpha' }`
- **THEN** dragging `alpha` does not pan
- **THEN** dragging `beta` pans

#### Scenario: Control events are last-wins
- **WHEN** `map:disablePan` is emitted twice and `map:enablePan` once, all with `{ id: 'alpha' }`
- **THEN** pan on `alpha` is enabled

### Requirement: Container and options SHALL behave as documented
The system SHALL apply the consumer `className` to the outermost element, resize the map with its container, apply updatable `mapLibreOptions` when they change, and strip locked keys.

#### Scenario: className and sizing
- **WHEN** `<BaseMap className="absolute inset-0">` renders in a parent of `1000 x 500`
- **THEN** the outermost element has that class
- **THEN** the map canvas fills `1000 x 500`

#### Scenario: Updatable option changes after mount
- **WHEN** `mapLibreOptions.maxZoom` changes from `18` to `10` after the map has loaded
- **THEN** the map's maximum zoom becomes `10`

#### Scenario: Locked keys are stripped
- **WHEN** `mapLibreOptions` contains `zoom`, `pitch` or `maxPitch`
- **THEN** those keys have no effect on the map

### Requirement: Style changes SHALL preserve camera and projection
The system SHALL switch the base style at runtime when `styleUrl` changes, without remounting the map or resetting the camera or the current view's projection.

#### Scenario: Style swap in 2D
- **WHEN** `styleUrl` changes from the dark to the light preset at center `[10, 20]`, zoom `5`
- **THEN** the new style loads
- **THEN** the center and zoom are unchanged and no new canvas is created

#### Scenario: Style swap in 3D
- **WHEN** `styleUrl` changes while `defaultView="3D"`
- **THEN** the map projection is still globe after the new style loads

## Related Specs

- [rubber-band-zoom](../rubber-band-zoom/spec.md) - Defines rubber-band zoom (RBZ), the Shift-armed drag-to-zoom gesture on `BaseMap`.
