---
related: []
last_touched_by: fix-grid-layer-storybook-rendering
last_touched_on: 2026-12-17
---

# map-toolkit-storybook-stories Specification

## Purpose

Defines what a developer can rely on when opening `@accelint/map-toolkit` stories in Storybook: every story renders without a JSX-runtime error, the grid-layer stories draw their grids, and story files are typechecked.

## Requirements

### Requirement: Stories render without a missing-React error
Every story file under `packages/map-toolkit/src` SHALL compile in Storybook's build pipeline (dev server and production build) with the automatic JSX runtime, so its `render` function runs without a `React is not defined` error and without an explicit `React` import.

#### Scenario: Decorator story renders
- **GIVEN** the MGRS `Default` story, which uses the shared `withDeckGL` decorator at zoom 9
- **WHEN** a developer opens it in the Storybook dev server
- **THEN** the story function runs without throwing, and the basemap and the `<mgrsLayer>` element mount inside the map

#### Scenario: Story that renders its own map
- **GIVEN** the MGRS `Interactive` story, which renders its own `BaseMap` and has no decorator
- **WHEN** a developer opens it in the Storybook dev server or in a production Storybook build
- **THEN** Storybook shows the story and not its error display, and the story root has children

#### Scenario: Story that imports no React symbol
- **GIVEN** a story file that imports no default or namespace `React` and no `createElement`
- **WHEN** Storybook compiles it
- **THEN** the compiled output references the automatic JSX runtime and contains no `React.createElement` call

### Requirement: Grid-layer stories draw their grid
The MGRS and GARS stories SHALL draw grid lines and labels for the zoom levels they declare, using the layer's default zoom ranges unless the story passes its own `zoomRanges`.

#### Scenario: MGRS Default at zoom 9
- **GIVEN** the MGRS `Default` story centred on -77.0369, 38.9072 at zoom 9 in a 1280x720 viewport, with `showLabels` true
- **WHEN** the story has mounted
- **THEN** the GZD range draws 4 grid lines and 1 label, and the 10km range draws grid lines and labels (336 lines and 198 labels observed)
- **AND** the 100km range draws nothing at this zoom, and the 1km range is not active

#### Scenario: GARS Default at zoom 7
- **GIVEN** the GARS `Default` story centred on -77.0369, 38.9072 at zoom 7 in a 1280x720 viewport
- **WHEN** the story has mounted
- **THEN** the 30-minute range draws grid lines and labels (256 lines and 128 labels observed), and the 15-minute and 5-minute ranges are not active

#### Scenario: Interactive stories keep event routing
- **GIVEN** the MGRS or GARS `Interactive` story with `enableInteractivity` true and its own map id
- **WHEN** the pointer hovers a cell or the user clicks it
- **THEN** a `gridCell:hover` or `gridCell:click` event is emitted whose payload `mapId` equals that story's map id, so the story's own listener receives it

### Requirement: Story files are typechecked
Every story file under `packages/map-toolkit/src` SHALL belong to a TypeScript program that a package typecheck script checks, with the same JSX settings as the shipped source, so JSX element types such as `<mgrsLayer>` and `<garsLayer>` are validated.

#### Scenario: Unknown layer prop in a story
- **GIVEN** a story that passes a prop to `<mgrsLayer>` that is not in `MGRSLayerProps`
- **WHEN** a developer runs the package's `typecheck:dev` script
- **THEN** the script reports a type error on that story file

#### Scenario: Story excluded from the shipped build
- **WHEN** the package's `typecheck` script (shipped source) runs
- **THEN** story files are not part of that program, so a story type error never fails the shipped-source check
