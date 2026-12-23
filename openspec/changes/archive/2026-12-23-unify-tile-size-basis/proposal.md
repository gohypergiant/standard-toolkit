# Proposal

## Why

Research for `unify-tile-size-basis` found that the public `ViewportSize` readout uses a 256-pixel Web Mercator world basis while the Deck, math.gl, MapLibre, and grid viewport paths use 512 pixels. This makes the readout roughly twice the measured ground extent at ordinary map zooms, so its calculation must align with the map's actual projection convention.

## What Changes

- Align `getViewportSize` with the 512-pixel tile and world-width convention used by Deck, math.gl, MapLibre, and grid viewport bounds.
- Use one internal tile-size basis where the viewport readout and grid-bound calculations need that shared projection invariant, without changing public exports or event payloads.
- Add behavior-focused tests that compare the readout with real `WebMercatorViewport` geometry and cover grid bounds at world-width thresholds.
- Correct package and documentation-site viewport formulas and examples so published guidance matches runtime output.
- Preserve existing distance-unit choices, localized integer formatting, fallback validation, `MapEvents.viewport` payload shape, and public subpath exports.

Out of scope:

- Changing the public signatures or exports of `getViewportSize`, `ViewportSize`, viewport state APIs, or grid layers.
- Adding dependencies or changing Deck, math.gl, MapLibre, or optional-dependency packaging.
- Redesigning map event dispatch, grid rendering behavior, or viewport component accessibility.
- Replacing the existing integer-rounding or localized output conventions.

## Capabilities

### New Capabilities

- `viewport-size-readout`: Calculate and display map viewport ground dimensions from the same Web Mercator tile-size basis as the active map projection.

### Modified Capabilities

- None. `coordinate-grid-layers` already requires geometry limited to viewport bounds; sharing its existing 512-pixel convention is an implementation alignment, not a change to that capability's requirements.

## Impact

- **Affected workspace packages:** `@accelint/map-toolkit` (runtime calculation, grid viewport utility, tests, package-local docs, and Storybook evidence) and `@apps/docs` (viewport documentation).
- **Known monorepo downstream dependents:** `@apps/docs` publishes the map-toolkit viewport guidance. The research identified no other workspace package consumer of this readout.
- **Public API:** No exported symbol, subpath, or input contract changes. Corrected formatted dimensions are observable behavior, but this is a bug fix rather than a breaking API change.
- **Dependencies:** No additions or upgrades; existing optional Deck and math.gl development dependencies provide the real-viewport test fixture.
- **Versioning:** Add a patch changeset for `@accelint/map-toolkit` because its public `getViewportSize` and `ViewportSize` output is corrected.
