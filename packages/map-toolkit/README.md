# @accelint/map-toolkit

A collection of components and utilities to simplify visualizing and working with geospatial data. This toolkit provides ready-to-use map components and layers for deck.gl and MapLibre, making it easier to build interactive mapping applications.

## What is Map Toolkit?

Map Toolkit is a comprehensive library that provides:

- **Deck.gl Components**: Pre-configured layers and components for rendering geospatial data, including symbol layers for military symbology (MIL-STD-2525)
- **MapLibre Integration**: Components and utilities for working with MapLibre GL JS
- **React Support**: React-friendly components with hooks and utilities via `@deckgl-fiber-renderer`
- **Shapes System**: Draw, display, and edit geometric shapes (circles, ellipses, polygons, rectangles, lines, points) on the map with built-in styling, selection, and duplication
- **Layer Extensions**: GPU-based visual effects like coffin corner selection/hover indicators, drawn via SDF shaders with no sprite sheet dependencies
- **Measurement Tools**: Drag-to-measure bearing and great-circle distance between two points (`MeasurementTool`, `useMeasurement`, `MeasurementLayer`), driven by the `map:dragStart` / `map:drag` / `map:dragEnd` bus events
- **Geospatial Utilities**: Helper functions and decorators for common mapping tasks

The package is organized by technology (e.g., `deckgl/`, `maplibre/`) with feature-specific exports, allowing you to import only what you need.

## Installation

```sh
pnpm add @accelint/map-toolkit
```

### Peer Dependencies

Map Toolkit does not install its `@accelint/*` peers for you. Install all of them alongside the package (`react` 19 is also a peer):

```sh
pnpm add @accelint/bus @accelint/constants @accelint/core @accelint/formatters @accelint/geo @accelint/hotkey-manager @accelint/logger @accelint/math @types/geojson
```

### Optional Dependencies

To minimize bundle size, Map Toolkit uses optional dependencies. Install only the technologies you need:

```sh
# For deck.gl features
pnpm i --save-optional @deck.gl/core @deck.gl/layers @deck.gl/extensions

# For React/deck.gl features
pnpm i --save-optional react @deckgl-fiber-renderer/dom

# For BaseMap and MapLibre features
pnpm add --save-optional @deck.gl/maplibre@~9.4 maplibre-gl@~6.19.0

# For military symbology
pnpm i --save-optional milsymbol
```

## Usage

Import components from their technology-specific paths:

```ts
// Deck.gl components
import { SymbolLayer } from '@accelint/map-toolkit/deckgl';

// MapLibre components
import { /* components */ } from '@accelint/map-toolkit/maplibre';

// Layer extensions
import { CoffinCornerExtension, useCoffinCorner } from '@accelint/map-toolkit/deckgl';

// React/Fiber components
import { /* components */ } from '@accelint/map-toolkit/deckgl/fiber';

// React util function
import { createSavedViewport } from '@accelint/map-toolkit/deckgl/saved-viewports';

// Measurement tools (not part of the deckgl barrel; import from the feature path)
import { MeasurementTool, useMeasurement } from '@accelint/map-toolkit/deckgl/measurement-layer';
```

For detailed examples and interactive demos, see the [Storybook documentation](https://map-toolkit.accelint.io/?path=/docs/deckgl-symbol-layer--docs).

## Running Locally

To work on Map Toolkit locally:

```bash
# Install dependencies
pnpm i

# Run Storybook development server
pnpm --filter=@accelint/map-toolkit preview

# Build the package
pnpm --filter=@accelint/map-toolkit build
```

If you encounter errors, try running `pnpm build` after installing dependencies, then run the preview command again.

## Testing

Run the test suite:

```bash
# Run tests once
pnpm --filter=@accelint/map-toolkit test

# Run tests in watch mode
pnpm --filter=@accelint/map-toolkit test:watch

# Run benchmarks
pnpm --filter=@accelint/map-toolkit bench
```

## Documentation

- **[Storybook](https://map-toolkit.accelint.io/?path=/docs/deckgl-symbol-layer--docs)** - Interactive component documentation and examples
- **[Changelog](./CHANGELOG.md)** - Release notes and version history

## Package Structure

```
packages/map-toolkit/
  src/
    deckgl/           # Deck.gl layers and components
      extensions/     # Layer extensions (coffin corners, etc.)
      measurement-layer/  # Drag-to-measure bearing and distance (layer, hook, tool)
      shapes/         # Shape drawing, display, editing, and utilities
    maplibre/         # MapLibre utilities and components
    decorators/       # Shared decorators and utilities
```

Each technology folder exports its components via barrel files, and individual features are also exported via `package.json` for granular imports.

## License

Apache-2.0
