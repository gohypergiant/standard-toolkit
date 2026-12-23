Snapshot: 2026-12-21T20:27:33Z @ a014048a

# Research Findings

## Research Findings

### 1. Recorded evidence for `ViewportSize` and `PROJECT-001`

`EPISTEMIC-MAP.md` contains two tile-size-basis records:

- **EM-263** — first seen **2026-12-03**, status **INFERRED**. It records that `ViewportSize` uses `156543.03392` meters per pixel at zoom zero, derived from a **256-pixel** tile, while grid code uses `512 * 2 ** zoom`. It also says then-existing viewport-size tests matched formatted-number patterns rather than fixed values.  
  Evidence: `EPISTEMIC-MAP.md:6297–6313`.

- **EM-498** — first seen **2026-12-20**, status **CONFIRMED**. It records that `ViewportSize` uses a 256-pixel basis while deck.gl, math.gl, and MapLibre use 512. A real `deck.gl 9.2.11` `WebMercatorViewport`, 800×600 at zoom 5 centered at latitude 37, measured **844 × 631 NM** by Vincenty while `ViewportSize` showed **1,692 × 1,269 NM**: ratios **2.006×** and **2.013×**. Four more zoom/latitude cases had ratios from **1.99× to 2.13×**. The record says a 512 basis matched within **0.6%** at zoom 5 and above.  
  Evidence: `EPISTEMIC-MAP.md:8767–8780`.

The same EM-498 record states:

- MapLibre **5.24.1** uses 512-pixel tiles.
- The map forwards view-state zoom from `map.getZoom()` through `@deck.gl/mapbox` without an offset.
- The documented `612 × 459 NM` example matches neither the 256- nor 512-based calculation.
- The recorded conclusion is “go for `PROJECT-005` with the 512 basis.”
- Recorded closure conditions are a real-viewport tolerance match, one shared tile-size constant for viewport/grid code, and an absolute-value test.
- The cited primary evidence location is `documentation/adrs/002-em-423-coordinate-triage-evidence.md`, section 2; that file is absent from the current checkout.

Historical viewport commits:

| Commit | Date | Recorded change |
|---|---:|---|
| `e8535c4874e4c56f994b5276a66873abdd4bff8e` | 2025-11-20 | Introduced the viewport feature and documented `156543.03392 × cos(lat) / 2^zoom`; added width and height to `MapViewportPayload`. |
| `ec031291d6d6619f73a1c8a316b433037169bc34` | 2025-11-19 | “swap to web mercator projection calculation and pull in viewport width and height to smooth out the calcs.” |
| `eae5dafff12d` | 2025-11-14 | Added zoom to the viewport calculation. |

There is no primary `PROJECT-001` record in the current checkout:

- `documentation/adrs/` contains only `001-documentation-tool.md`, which is unrelated to `ViewportSize` or `PROJECT-001`.
- `tickets/em-423/` exists but contains no ticket records.
- Git history has no record for `tickets/em-423/PROJECT-001`, `002-em-423-coordinate-triage-decisions.md`, or `002-em-423-coordinate-triage-evidence.md`.
- Archived research for `fix-geo-coordinate-validity` and `unpatched-geo-mgrs-utm-output` independently records the same absence.

Secondary assertions in `EPISTEMIC-MAP.md`, attributed to the missing decision ADR, record decisions to reject one-sided hemisphere letters, retain latitude-reflection behavior, ship a geo parsing change as patch-level, keep geo behavior ownership, defer branded/object tuple overloads without a known consumer, and note no tarball smoke test. No owner identity for these decisions is present in the current workspace. `packages/map-toolkit/package.json` names the package owner as `default/pathfinder`.

`EM-497` separately records a coordinate-order seam: geodesic APIs use `[longitude, latitude]`, while MGRS/UTM parts APIs use `[latitude, longitude]`.  
Evidence: `EPISTEMIC-MAP.md:8752–8765`.

---

### 2. `MapEvents.viewport` production and payload

`MapEvents.viewport` is the event name `map:viewport`.

```ts
export const MapEventsNamespace = 'map';

export const MapEvents = {
  viewport: `${MapEventsNamespace}:viewport`,
  // ...
} as const;
```

Evidence: `packages/map-toolkit/src/deckgl/base-map/events.ts:16,50–64`.

Its payload shape is:

```ts
type MapViewportPayload = {
  bounds?: [minLon: number, minLat: number, maxLon: number, maxLat: number];
  latitude: number;
  longitude: number;
  zoom: number;
  width: number;
  height: number;
  id: UniqueId;
};
```

Evidence: `packages/map-toolkit/src/deckgl/base-map/types.ts:250–284`.

`BaseMap` creates the emitter with:

```ts
const emitViewport = useEmit<MapViewportEvent>(MapEvents.viewport);
```

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:532–538`.

`handleViewStateChange`:

1. Calls the consumer-provided `onViewStateChange`, if present.
2. Reads `viewId`, `latitude`, `longitude`, and `zoom` from `params.viewState`.
3. Reads private Deck state through `deckglInstance._deck?.getViewports()`.
4. Locates a viewport using `viewports.find((vp) => vp.id === viewId)`.
5. Returns without emitting when Deck or the matching viewport is unavailable.
6. Emits:
   - `id` from the `BaseMap` prop;
   - `bounds` from `viewport.getBounds()`;
   - `latitude`, `longitude`, and `zoom` from the callback `viewState`;
   - `width` and `height` from the selected Deck viewport, defaulted to `0`.

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:696–726`.

The handler is used by:

- Deck’s `onViewStateChange`;
- a 200 ms debounced resize path that loops all current Deck viewports;
- the post-load path after Deck reports initialized.

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:730–755,771–790,865–866`.

The resize path constructs a `ViewStateChangeParameters` object containing resize dimensions, but `handleViewStateChange` emits the reselected Deck viewport’s `.width` and `.height`, not the constructed callback object’s dimensions.

The package-local viewport docs describe viewport events on initial load, pan, zoom, and programmatic viewport changes.  
Evidence: `packages/map-toolkit/src/viewport/viewport.docs.mdx:232–236`.

---

### 3. Per-map viewport state and `ViewportSize` rendering

`viewportStore` is a per-map store backed by the typed `Broadcast` singleton.

```ts
const bus = Broadcast.getInstance<MapEventType>();
```

It registers a `MapEvents.viewport` listener for a subscribed map ID. The listener compares `payload.id` to its store map ID and calls `replace(payload)` only when they match.  
Evidence: `packages/map-toolkit/src/viewport/store.ts:81–105`.

The per-map state is a `MapViewportPayload`. Before a map receives an event, the effective state is:

```ts
{
  id: mapId,
  bounds: undefined,
  latitude: Number.NaN,
  longitude: Number.NaN,
  zoom: Number.NaN,
  width: 0,
  height: 0,
}
```

Evidence: `packages/map-toolkit/src/viewport/store.ts:63–71,84–91,131–138`.

`createMapStore` registers the bus subscription for the first subscriber to an instance and removes it after the final subscriber unmounts. Its `replace` operation assigns the payload as the instance state and notifies subscribers without cloning that state.  
Evidence: `packages/map-toolkit/src/shared/create-map-store.ts:300–323,364–382`.

`ViewportSize`:

```tsx
export function ViewportSize({
  instanceId,
  unit = 'NM',
  ...rest
}: ViewportSizeProps): ReactElement {
  const { bounds, zoom, width, height } = useMapViewport(instanceId);

  return (
    <span {...rest}>
      {getViewportSize({ bounds, unit, zoom, width, height })}
    </span>
  );
}
```

Evidence: `packages/map-toolkit/src/viewport/viewport-size.tsx:49–61`.

The component therefore recalculates its string during React render when the subscribed instance state changes.

---

### 4. Current `getViewportSize` behavior

`getViewportSize` imports:

```ts
DISTANCE_UNIT_BY_SYMBOL
DISTANCE_UNIT_SYMBOLS
METERS_PER_UNIT
```

from `@accelint/constants/units`, and defaults to `unit = 'NM'` and a module-level `Intl.NumberFormat('en-US')`.  
Evidence: `packages/map-toolkit/src/viewport/utils.ts:13–24,56–63`.

Its current constant is:

```ts
const METERS_PER_PIXEL_AT_ZOOM_0 = 156543.03392;
```

The source comment documents it as Earth circumference `40075016.686m` divided by tile size `256`.  
Evidence: `packages/map-toolkit/src/viewport/utils.ts:26–29`.

The calculation:

```ts
const [, minLat, , maxLat] = bounds;
const centerLat = (minLat + maxLat) / 2;

const metersPerPixel =
  (METERS_PER_PIXEL_AT_ZOOM_0 * Math.cos((centerLat * Math.PI) / 180)) /
  2 ** zoom;

const widthMeters = pixelWidth * metersPerPixel;
const heightMeters = pixelHeight * metersPerPixel;

const widthDistance = Math.round(widthMeters / metersPerUnit);
const heightDistance = Math.round(heightMeters / metersPerUnit);

return `${formatter.format(widthDistance)} x ${formatter.format(heightDistance)} ${unit}`;
```

Evidence: `packages/map-toolkit/src/viewport/utils.ts:86–116`.

Current validation behavior:

| Condition | Result |
|---|---|
| Unknown unit | Logs an error and returns `-- x -- {providedUnit}`. |
| Missing `bounds` | Returns the fallback. |
| Every bound value is `NaN` | Returns the fallback. |
| `zoom` is `NaN` | Returns the fallback. |
| Width or height is exactly `0` | Returns the fallback. |
| `minLat` or `maxLat` outside `[-90, 90]` | Returns the fallback. |

Evidence: `packages/map-toolkit/src/viewport/utils.ts:64–90`.

The function does not otherwise validate:

- longitude values;
- a crossed-antimeridian longitude ordering;
- finite non-`NaN` values;
- positive widths and heights;
- finite zoom;
- pitch;
- a world-width threshold.

After extracting latitude bounds, the longitude values do not affect the calculation.

---

### 5. Distance-unit constants

`packages/constants/src/units/index.ts` defines:

| Unit key | Symbol | `METERS_PER_UNIT` |
|---|---:|---:|
| `kilometers` | `km` | `1000` |
| `meters` | `m` | `1` |
| `nauticalmiles` | `NM` | `1852` |
| `miles` | `mi` | `1609.344` |
| `feet` | `ft` | `0.3048` |

`DISTANCE_UNIT_BY_SYMBOL` reverses this mapping:

```text
km -> kilometers
m  -> meters
NM -> nauticalmiles
mi -> miles
ft -> feet
```

Evidence: `packages/constants/src/units/index.ts:35–87`.

The constants package supplies symbols and conversion factors only. `getViewportSize` itself supplies rounding with `Math.round` and localization with `Intl.NumberFormat`.

---

### 6. Public viewport exports and package constraints

`@accelint/map-toolkit` is public, version `6.1.2`, with `publishConfig.access: "public"`.  
Evidence: `packages/map-toolkit/package.json:4,167–172,221–224`.

Its explicit public viewport export map contains:

| Consumer import | Published target |
|---|---|
| `@accelint/map-toolkit/viewport` | `./dist/viewport/index.js` |
| `@accelint/map-toolkit/viewport/store` | `./dist/viewport/store.js` |
| `@accelint/map-toolkit/viewport/types` | `./dist/viewport/types.js` |
| `@accelint/map-toolkit/viewport/utils` | `./dist/viewport/utils.js` |
| `@accelint/map-toolkit/viewport/viewport-size` | `./dist/viewport/viewport-size.js` |

Evidence: `packages/map-toolkit/package.json:167–171`.

The `viewport` barrel exports:

- `clearViewportState`
- `useMapViewport`
- `viewportStore`
- `getViewportSize`
- `ViewportSize`
- `ViewportSizeProps`
- `GeoCoordinate`
- `GetViewportSizeArgs`

Evidence: `packages/map-toolkit/src/viewport/index.tsx:13–20`.

`getViewport` is exported from `viewport/store`, but is not re-exported through `viewport/index.tsx`.

Published-API constraints recorded in repository instructions:

- Preserve a feature-scoped, subpath-first API.
- Preserve optional-peer and runtime boundaries.
- Preserve per-map instance state and serialized event payload patterns.
- Ask for approval before changing public APIs, published exports, shared contracts, or consumer migration paths.
- State SemVer and migration implications for public API changes.
- Add a changeset for source changes.
- Update tests, stories, and docs when visible UI behavior changes.

Evidence: `AGENTS.md:66,86,97–100`; `packages/map-toolkit/AGENTS.md:8–11`.

`packages/map-toolkit/tsdown.config.ts` uses explicit externalization and `unbundle: true`; package visibility remains controlled by the explicit `exports` map.  
Evidence: `packages/map-toolkit/tsdown.config.ts:18–19,40–51,76–82`.

---

### 7. Tile-size, world-width, and meter-per-pixel literals

Observed values in `packages/map-toolkit/src`:

| Literal or formula | Locations |
|---|---|
| `40075016.686` and `256` | Comment in `viewport/utils.ts:26–29`; not executable values in this file. |
| `156543.03392` | `METERS_PER_PIXEL_AT_ZOOM_0` in `viewport/utils.ts:26–29`; repeated in a formula comment at `:96–100`. |
| `156543.03392 * cos(latitude) / 2 ** zoom` | Executable viewport-size formula at `viewport/utils.ts:96–104`. |
| `512 * 2 ** viewport.zoom` | Grid world-width calculation at `deckgl/grid-layers/shared/viewport-utils.ts:37–42`. |
| `-180`, `180`, `360` | Grid longitude/world handling at `deckgl/grid-layers/shared/viewport-utils.ts:43–47,74–90`. |
| `-90`, `90`, `180` | Viewport-size latitude validation and degrees-to-radians conversion at `viewport/utils.ts:88–100`. |

Relevant tests and documentation:

- Grid viewport test documents `512 * 2^0 = 512` and creates a viewport with `zoom: 0`, `width: 512`, `height: 400`.  
  `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:50–62`.

- Viewport-size world-extents test uses `[-180, -85, 180, 85]`, zoom `1`, and `1024 × 768`; it asserts only a formatted-string pattern.  
  `packages/map-toolkit/src/viewport/utils.test.ts:244–252`.

- Package-local viewport documentation repeats `156543.03392` and the formula, but does not document the 256 divisor or the grid utility’s 512 basis.  
  `packages/map-toolkit/src/viewport/viewport.docs.mdx:238–248,373–380`.

---

### 8. `getViewportBounds` behavior

`getViewportBounds` starts with:

```ts
const worldPixelWidth = 512 * 2 ** viewport.zoom;
```

If `viewport.width >= worldPixelWidth`, it returns:

```ts
Bounds.bounds(
  -180,
  GRID_LATITUDE_MIN,
  180,
  GRID_LATITUDE_MAX,
  Unit.DEGREE,
);
```

The imported grid latitude limits are `-80` and `84`.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:35–49`; `packages/geo/src/coordinates/utm/parts.ts:22–30`.

Otherwise, it calls:

```ts
viewport.unproject([0, 0])
viewport.unproject([viewport.width, viewport.height])
```

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:52–54`.

Current error handling:

- Null corner arrays return `undefined`.
- Nullish longitude or latitude components return `undefined`.
- Any thrown error returns `undefined`.
- There is no finite-number validation for unprojected coordinates.

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:56–66,97–99`.

Antimeridian behavior:

- When `nwLon > seLon`, the function treats the bounds as crossing and sets `maxLon = seLon + 360`.
- It returns global longitude bounds only when:
  - `minLon < -180`,
  - `maxLon > 180`, or
  - normalized span is at least `360`.

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:72–90`.

The JSDoc says antimeridian crossing returns the full longitude range, but the executable condition is narrower. For example, northwest longitude `170` and southeast longitude `-180` normalize to `[170, 180]`, which does not meet the `maxLon > 180` condition.

Latitude handling orders the two sampled latitudes and clamps them to `GRID_LATITUDE_MIN` and `GRID_LATITUDE_MAX`.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:93–97`.

---

### 9. Grid-layer update and rendering lifecycle

`BaseGridLayer`:

- validates its grid definition before `CompositeLayer` construction;
- uses a grid-cell bus instance as a class field;
- returns `true` from `shouldUpdateState` when viewport, state, or props change;
- reads `context.viewport` and `viewport.zoom`;
- calls `getViewportBounds` once in `renderLayers`;
- returns `[]` when the viewport or its bounds are unavailable;
- iterates visible zoom ranges;
- calls the configured renderer for each visible range;
- constructs eligible `PolygonLayer`, `TextLayer`, and `PathLayer` instances.

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:51–58,97–103,158–280`.

The source comment marks grid-layer computation as repeated rather than memoized.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:179–183`.

`GarsLayer` and `MgrsLayer` adapt public props into `BaseGridLayer` props, pin their definitions, and construct style-override maps.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/gars/index.ts:39–50`; `packages/map-toolkit/src/deckgl/grid-layers/mgrs/index.ts:40–52`.

Renderer setup:

- `createGARSRenderer()` and `createMGRSRenderer()` each invoke `Grids.create()` once per renderer-factory invocation.
- GARS retrieves lines and labels from its grid for the viewport bounds.
- MGRS resolves intersecting zones through `GridZones.getZones(bounds)` and iterates zones, lines, and labels.

Evidence: `gars/definition.ts:77–80`; `mgrs/definition.ts:99–103`; `gars/renderer.ts:57–188`; `mgrs/renderer.ts:54–237`.

Base-layer and integration tests invoke `renderLayers` with synthetic viewports. No observed test drives a real deck.gl viewport through deck.gl’s actual viewport-change scheduling.  
Evidence: `base-grid-layer.test.ts:472–486`; `gars/layer.integration.test.ts:21–41`; `mgrs/layer.integration.test.ts:21–41`.

---

### 10. Grid viewport utility tests

`viewport-utils.test.ts` mocks only `@ngageoint/grid-js`:

- `Bounds.bounds` returns a simple object;
- `Unit.DEGREE` is a string;
- the viewport is a structural cast with `zoom`, `width`, `height`, and injected `unproject`.

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:19–43`.

Covered behavior:

- viewport width equal to world width at zoom zero returns global bounds;
- ordinary northwest/southeast ordering;
- `null` and `undefined` unproject results;
- antimeridian input `170` to `-170`;
- latitude clamping from `90` / `-90` to grid limits;
- thrown `unproject` errors.

Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:50–145`.

The sole world-width-dependent test documents:

```text
worldPixelWidth = 512 * 2^0 = 512
```

It passes a width equal to 512, asserts returned `Bounds.bounds` arguments, and does not assert the calculation directly or assert that `unproject` was bypassed.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:50–62`.

No test covers:

- fractional or nonzero zoom threshold behavior;
- widths strictly below or above the threshold;
- exact `-180` crossing behavior;
- non-finite unproject output;
- actual deck.gl `WebMercatorViewport` behavior;
- unproject call count.

---

### 11. Existing viewport-size tests

`packages/map-toolkit/src/viewport/utils.test.ts` covers:

- a formatted-string pattern for `[-82, 22, -71, 52]`, zoom `5`, 800×600, `NM`;
- a German number formatter pattern;
- fallback strings for all-`NaN` bounds, `NaN` zoom, zero width, zero height, undefined bounds, and invalid latitude;
- fallback output for invalid unit `INVALID`;
- each supported unit suffix;
- lower zoom producing a larger width than higher zoom;
- approximately doubled width when pixels are doubled;
- near-pole width smaller than near-equator width;
- a world-extents formatted-string pattern;
- stable-enough output across two pan locations.

Evidence: `packages/map-toolkit/src/viewport/utils.test.ts:17–291`.

The test file has no exact expected numerical viewport-distance assertion. The invalid-unit test does not spy on the logger despite its test name.

`packages/map-toolkit/src/viewport/viewport-size.test.tsx` covers:

- initial `-- x -- NM`;
- manual matching `map:viewport` event output matching an `NM` string shape;
- a custom `km` suffix;
- `className` forwarding;
- a later viewport event producing text different from the first.

Evidence: `packages/map-toolkit/src/viewport/viewport-size.test.tsx:36–150`.

Those component tests emit bus payloads directly; they do not instantiate `BaseMap`, Deck, MapLibre, or `WebMercatorViewport`.

---

### 12. Test runtime and TypeScript configuration

Map-toolkit scripts:

```text
test            pnpm vitest --dir=src
typecheck       pnpm tsc --noEmit -p tsconfig.dist.json
typecheck:dev   pnpm tsc --noEmit -p tsconfig.dev.json
```

Evidence: `packages/map-toolkit/package.json:243–246`.

Vitest:

- merges `@accelint/vitest-config/dom`;
- runs in `jsdom`;
- uses globals;
- loads `./src/test/setup.ts`;
- aliases `@` to the package `src` directory;
- inlines `@deckgl-fiber-renderer`.

Evidence: `packages/map-toolkit/vitest.config.js:14–35`.

Inherited test configuration enables `resolve.tsconfigPaths`, Istanbul coverage, and mock clearing/reset/restoration.  
Evidence: `tooling/vitest-config/no-dom.js:16–30`.

The setup file adds Testing Library matchers, assigns `globalThis.reportError = console.error`, and calls Testing Library cleanup. It does not install a WebGL, Deck, or math.gl mock.  
Evidence: `packages/map-toolkit/src/test/setup.ts:13–23`.

`tsconfig.dev.json` includes test files and supplies Vitest/Jest-DOM/Node type packages. `tsconfig.dist.json` supplies the `@/* -> ./src/*` path mapping. The shared library config uses ESM modules and `moduleResolution: "bundler"`.  
Evidence: `packages/map-toolkit/tsconfig.dev.json:3–20`; `tsconfig.dist.json:3–24`; `tooling/typescript-config/tsc/dom/library.json:6–19`.

There is no alias for `@deck.gl/core` or `@math.gl/web-mercator`.

No map-toolkit test source instantiates `WebMercatorViewport`. Grid tests import only `type Viewport` and use a structural fake.  
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:17,32–43`.

---

### 13. Installed deck.gl and math.gl behavior

Current resolved versions:

| Package | Requested range | Installed version |
|---|---:|---:|
| `@deck.gl/core` | `~9.2` | `9.2.11` |
| `@math.gl/web-mercator` | `^4.1.0` | `4.1.1` |
| `maplibre-gl` | `^5.24.0` | `5.24.1` |

Evidence: `packages/map-toolkit/package.json`; `pnpm-lock.yaml:1361–1415`; installed package manifests.

Installed `WebMercatorViewport` behavior:

- deck.gl 9.2.11 defaults `latitude`, `longitude`, and `zoom` to `0`;
- math.gl 4.1.1 defaults the same fields to `0`;
- both derive scale as `2 ** zoom`;
- both coerce falsy width and height to `1`;
- neither class exposes a `tileSize` constructor option;
- math.gl’s underlying projection utility defines `TILE_SIZE = 512`.

Evidence: `@deck.gl/core/src/viewports/web-mercator-viewport.ts:97–124`; `@deck.gl/core/src/viewports/viewport.ts:150,172–174,201–202,425–432`; `@math.gl/web-mercator/src/web-mercator-viewport.ts:111–178`; `@math.gl/web-mercator/src/web-mercator-utils.ts:13–15,50–77`.

Bounds and unprojection:

- deck.gl `getBounds()` returns flat `[west, south, east, north]`;
- math.gl `getBounds()` returns nested `[[west, south], [east, north]]`;
- both derive extrema from viewport corners;
- math.gl’s bounds helper handles pitched horizons through far-plane intersection when applicable;
- `unproject([x, y])` returns `[longitude, latitude]`;
- `unproject([x, y], { targetZ })` returns `[longitude, latitude, targetZ]`;
- `unproject([x, y, z])` returns `[longitude, latitude, altitude]`.

Evidence: `@deck.gl/core/src/viewports/web-mercator-viewport.ts:288–298`; `@math.gl/web-mercator/src/web-mercator-viewport.ts:273–292,379–399`; `@math.gl/web-mercator/src/get-bounds.ts:14–38`.

Direct runtime construction with `{ longitude: 0, latitude: 0, zoom: 0, width: 512, height: 512 }` yielded:

- width 512, height 512, zoom 0, scale 1 for both classes;
- deck.gl flat bounds approximately `[-180, -85.051129, 180, 85.051129]`;
- math.gl nested equivalent bounds;
- center unprojection approximately `[0, 0]`;
- zero dimensions coerced to `1 × 1`.

---

### 14. Deck.gl, math.gl, and MapLibre conventions

deck.gl 9.2.11 documentation records:

- for `MapView`, **512 common units** equal `EarthCircumference × cos(latitude)`;
- one common unit equals `2 ** zoom` pixels;
- zoom scales with `2 ** zoom`;
- Web Mercator’s usual square-world cutoff is approximately `±85.051129`.

The documented relationship is:

```text
metersPerPixel =
  EarthCircumference * cos(latitude) /
  (512 * 2 ** zoom)
```

Versioned source:  
`https://github.com/visgl/deck.gl/blob/v9.2.11/docs/developer-guide/coordinate-systems.md`

math.gl 4.1.1 records:

- a 512×512 pixel world at zoom zero;
- `TILE_SIZE = 512`;
- `EARTH_CIRCUMFERENCE = 40.03e6`;
- scale `2 ** zoom`;
- `unitsPerMeter = TILE_SIZE / EARTH_CIRCUMFERENCE / cos(latitude)`.

Evidence: `@math.gl/web-mercator/src/web-mercator-utils.ts:13–15,50–51,97–116`.

MapLibre GL JS 5.24.1:

- uses `tileSize = 512`;
- defines `zoomScale(zoom)` as `2 ** zoom`;
- defines world width as `tileSize * scale`;
- multiplies normalized Mercator units-per-meter by world size to obtain pixels-per-meter.

Evidence: `maplibre-gl/src/geo/transform_helper.ts:157–159,176–178,302–303,618–620,678–679`; `maplibre-gl/src/util/util.ts:500–507`.

The current MapLibre style specification documents raster `tileSize` as pixel units with default `512`.  
Source: `https://maplibre.org/maplibre-style-spec/sources/`.

---

### 15. Existing ground-distance expectation patterns

`@accelint/geo` has fixed geographic-reference expectations:

| Case | Expected value |
|---|---:|
| One degree latitude | `111195 m` |
| London to Paris | `343556 m` |
| Antimeridian pair | `222390 m` |

Evidence: `packages/geo/src/geodesy/distance.test.ts:39–50,86–91`.

Its implementation uses a spherical radius of `6371e3` and a near-antipodal fallback of `π × radius`.  
Evidence: `packages/geo/src/geodesy/distance.ts:16–17,49–64`.

Map-toolkit measurement tests reuse the geo distance function and assert London–Paris at `343556` meters.  
Evidence: `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.ts:16–19,57–71`; `use-measurement.test.tsx:303–311`.

Shape measurement tests use known coordinate-pair values, including approximately 9.4 km for San Francisco points and 111 km for one latitude degree. Those utilities delegate to Turf.  
Evidence: `geometry-measurements.test.ts:27–36,86–95`; `geometry-measurements.ts:76–83,136–145`.

No package test was found that:

1. constructs a real `WebMercatorViewport`;
2. derives real viewport corners from `getBounds()` or `unproject()`;
3. independently calculates ground-distance expectations from those corners.

---

### 16. Viewport story configuration

`viewport.stories.tsx` provides one `BasicUsage` story:

- module-level `BASE_MAP_STORY_ID = uuid()`;
- `unit` control default `NM`;
- controls: `km`, `m`, `NM`, `mi`, `ft`;
- `<BaseMap id={BASE_MAP_STORY_ID} className="h-screen w-screen" />`;
- `<ViewportSize instanceId={BASE_MAP_STORY_ID} unit={unit} />` in an `ActionBar`.

Evidence: `packages/map-toolkit/src/viewport/viewport.stories.tsx:13–46`.

The story provides no fixed bounds, dimensions, initial view state, style URL, or zoom. Runtime dimensions are browser/Storybook-screen and Deck-viewport dependent.

With no initial view-state override, `BaseMap` uses:

```ts
{
  longitude: -77.0369,
  latitude: 38.9072,
  zoom: 4,
  pitch: 0,
  bearing: 0,
}
```

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:322–332,372–376`; `packages/map-toolkit/src/shared/constants.ts:17–26`.

---

### 17. Package-local viewport documentation

`packages/map-toolkit/src/viewport/viewport.docs.mdx` documents:

- generic output examples:
  - `660 x 1,801 NM`
  - `1,134 x 3,336 km`
  - `1.134 x 3.336 km`
  - `-- x -- NM`
- the current Web Mercator formula:
  ```text
  metersPerPixel = 156543.03392 × cos(centerLatitude × π/180) / 2^zoom
  width = pixelWidth × metersPerPixel
  height = pixelHeight × metersPerPixel
  ```
- that the display is for quick spatial orientation and is not a precision measurement;
- invalid input, panning, high-latitude, lifecycle, and performance sections.

Evidence: `viewport.docs.mdx:108–112,201,232–288,373–380,520–534`.

Documented direct calls include:

| Input | Documented output |
|---|---|
| `[-82, 22, -71, 52]`, zoom 5, 800×600, `NM` | `612 x 459 NM` |
| Same bounds/pixels, zoom 8, `km` | `113 x 85 km` |

Evidence: `packages/map-toolkit/src/viewport/viewport.docs.mdx:327–344`.

`utils.ts` JSDoc also documents:

| Input | Documented output |
|---|---|
| `[-82, 22, -71, 52]`, zoom 5, 800×600, `NM` | `612 x 459 NM` |
| `[170, 50, -170, 60]`, zoom 4, 1024×768, `km` | `2,050 x 1,538 km` |

Evidence: `packages/map-toolkit/src/viewport/utils.ts:47–54`.

---

### 18. Docs-site viewport documentation

`apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx` duplicates API coverage for:

- `viewportStore`;
- `useMapViewport`;
- `ViewportSize`;
- `getViewportSize`;
- `clearViewportState`.

Evidence: `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx:11–343`.

Its frontmatter identifies `packages/map-toolkit/src/viewport/index.tsx` as source and has source/document hashes dated `2026-07-13`.  
Evidence: `viewport.mdx:1–9`.

Differences from package-local docs:

| Topic | Package-local docs | Docs-site docs |
|---|---|---|
| Formula | Includes constant, meter-per-pixel, width, and height formulas. | Refers to Web Mercator without displaying the formula. |
| Generic `ViewportSize` examples | `660 x 1,801 NM`, `1,134 x 3,336 km`, `1.134 x 3.336 km`. | `660 x 1,801 NM`; custom-unit example `1,223 x 3,339 km`. |
| Direct utility examples | NM and zoom-8 km examples. | NM, km, mi, German-localized km, and crossed-antimeridian examples. |
| Antimeridian | States International Date Line support. | States crossed bounds are accurate despite longitude wrap. |
| Edge cases | Dedicated invalid-input, stable-panning, and latitude-distortion sections. | Does not duplicate these sections. |

Evidence: `packages/map-toolkit/src/viewport/viewport.docs.mdx`; `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx:175–312`.

---

### 19. Docs index and API-doc conventions

`apps/docs/.index.json` is version `1.0` with generated timestamp `2026-12-21T19:50:49.000Z`.  
Evidence: `apps/docs/.index.json:1–4`.

It currently maps six map-toolkit sources:

| Source | Indexed docs page |
|---|---|
| `deckgl/base-map/index.tsx` | `docs/toolkits/map-toolkit/deckgl/base-map.mdx` |
| `deckgl/index.ts` | `docs/toolkits/map-toolkit/deckgl/index.mdx` |
| `deckgl/measurement-layer/index.ts` | `docs/toolkits/map-toolkit/deckgl/measurement-layer.mdx` |
| `map-cursor/index.ts` | `docs/toolkits/map-toolkit/map-cursor/index.mdx` |
| `map-mode/index.ts` | `docs/toolkits/map-toolkit/map-mode/index.mdx` |
| `shared/coordinates.ts` | `docs/toolkits/map-toolkit/coordinates.mdx` |

Evidence: `apps/docs/.index.json:1102–1165`.

There is no `.index.json` entry for:

- `viewport/index.tsx`;
- `viewport/store.ts`;
- `viewport/utils.ts`;
- `viewport/viewport-size.tsx`.

The API-doc skill records these conventions:

- inspect `.index.json` before creating or moving docs;
- use existing mappings instead of parallel documentation trees;
- prefer an existing `apps/docs/content/docs/{section}/...` location;
- maintain one source file to one document mapping;
- track source and document hashes;
- maintain sorted index entries and navigation metadata.

Evidence: `.agents/skills/accelint-api-docs/SKILL.md`, generation steps 2–3 and 11–13.

`docs-content-structure` is a current spec of record. It requires top-level toolkit/package/tooling documentation structure, `meta.json` navigation, overview pages, and separate API/guides subdirectories. Its API-doc subdirectory requirement conflicts with the later `api-doc-generation` spec requirement that generated docs use no `/api/` subdirectory.  
Evidence: `openspec/specs/docs-content-structure/spec.md`.

---

### 20. Current outputs for documented utility inputs

Running the current calculation with its current constant and conversion factors produces:

| Input | Documentation claim | Current output |
|---|---|---|
| `[-82,22,-71,52]`, zoom 5, 800×600, `NM` | `612 x 459 NM` | `1,688 x 1,266 NM` |
| Same, `km` | `1,134 x 851 km` | `3,126 x 2,344 km` |
| Same, `mi` | `705 x 529 mi` | `1,942 x 1,457 mi` |
| Same, `km`, `de-DE` formatter | `1.134 x 851 km` | `3.126 x 2.344 km` |
| Same, `km`, `zoom 8` | `113 x 85 km` | `391 x 293 km` |
| `[170,50,-170,60]`, zoom 4, 1024×768, `km` | `2,050 x 1,538 km` | `5,747 x 4,310 km` |
| Same crossed bounds, `NM` | No numeric claim | `3,103 x 2,327 NM` |

The generic component examples, such as `660 x 1,801 NM`, have no associated static bounds, zoom, width, or height configuration.

---

### 21. Current documented and tested edge behavior

| Edge case | Documentation or test evidence | Current implementation behavior |
|---|---|---|
| Low zoom | Tests compare zoom 2 with zoom 8 and assert only that zoom 2 produces a larger width. | Divides by `2 ** zoom`; no zoom-range validation except `NaN`. |
| High latitude | Tests compare near-equator and near-pole bounds; docs describe expected Mercator distortion. | Uses midpoint latitude and `cos(centerLat)`. |
| Crossed antimeridian | Docs-site uses `[170, 50, -170, 60]` and claims longitude-wrap accuracy. No viewport-size test covers it. | Longitudes do not contribute after bounds-presence validation. |
| Fractional zoom | No named test or docs example. | `2 ** zoom` accepts fractional values; no integer guard. |
| Pitched views | No viewport test or documentation section. | Function has no pitch argument; `BaseMap` still passes live Deck bounds and dimensions. |
| Width greater than world | World-extents test exists but asserts only output shape. | No world-width comparison or cap. The test input currently produces `43,278 x 32,458 NM`. |

---

### 22. Per-event and update work

For every Deck `onViewStateChange`, `BaseMap` performs:

- optional consumer callback;
- destructuring of view-state fields;
- `_deck.getViewports()` lookup;
- linear `find` by viewport ID;
- `getBounds()` call;
- viewport-payload object allocation;
- event emission.

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:696–728`.

The emitted event reaches `Broadcast.emit`, which creates an envelope/options objects, posts through `BroadcastChannel` unless self-targeted, and locally dispatches unless target filtering suppresses it. Browser structured-clone behavior occurs at `postMessage`.  
Evidence: `packages/bus/src/react/index.ts:86–113`; `packages/bus/src/broadcast/index.ts:384–401`.

On resize:

- the prior timer is cleared;
- a 200 ms timer is scheduled;
- the timer reads current viewports;
- creates one callback-parameter object per viewport;
- performs another viewport lookup and bounds calculation through the shared handler.

Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:730–759`.

For a matching store event:

- the listener compares IDs;
- `replace(payload)` assigns the payload reference;
- subscribers are iterated;
- there is no source-visible JSON, text, or numeric parsing.

Evidence: `viewport/store.ts:97–104`; `shared/create-map-store.ts:300–320`.

For each accepted grid-layer update, `renderLayers`:

- reads viewport and zoom;
- computes viewport bounds;
- allocates a `layers` array;
- iterates visible zoom ranges;
- constructs renderer context objects;
- creates deck layer instances and layer configuration/update-trigger objects;
- conditionally allocates a merged style object when an override exists.

Evidence: `base-grid-layer.ts:158–309`.

`getViewportBounds` allocates the two unprojection coordinate arrays on its non-world branch. GARS and MGRS renderers create output arrays, coordinate/path/polygon arrays, cell IDs, and data objects while processing grid-library output. MGRS adds zone lookup and nested zone/line/label iteration.  
Evidence: `shared/viewport-utils.ts:52–54`; `gars/renderer.ts:79–188`; `mgrs/renderer.ts:74–237`.

No observed tests measure these allocation counts, lookup counts, render duration, or full real viewport update cycles.

---

### 23. Dependency classification and bundling

`@deck.gl/core`:

- `devDependencies`: `~9.2`;
- `optionalDependencies`: `~9.2`;
- no package-level peer or regular dependency entry in map-toolkit;
- direct runtime use in published source, including `BaseGridLayer extends CompositeLayer`.

`@math.gl/web-mercator`:

- `optionalDependencies`: `^4.1.0`;
- no map-toolkit development, peer, or regular dependency entry;
- direct runtime use in `camera/store.ts` through `fitBounds`.

Evidence: `packages/map-toolkit/package.json:7–65,188–220`; `base-grid-layer.ts:14,51`; `camera/store.ts:36,335–344`.

The lockfile resolves these under map-toolkit optional dependencies.  
Evidence: `pnpm-lock.yaml:1361–1385`.

`@deck.gl/core` itself declares `@math.gl/web-mercator` as a normal dependency.  
Evidence: installed `@deck.gl/core/package.json:42–53`.

`tsdown.config.ts` explicitly externalizes both packages, produces ESM, and uses `unbundle: true`. Built output retains bare imports:

```text
dist/camera/store.js -> @math.gl/web-mercator
dist/deckgl/grid-layers/core/base-grid-layer.js -> @deck.gl/core
```

Evidence: `packages/map-toolkit/tsdown.config.ts:18,40–51,76–80`.

---

### 24. Release history and changesets

| Version / date | Recorded history |
|---|---|
| `0.3.0` minor, 2025-11 | Added `ViewportSize`, `useViewportState`, and bus `useEffectEvent`; historical changeset marks map-toolkit minor and bus patch. |
| `1.0.0` patch, 2026-01-06 | Fixed viewport changes not updating. |
| `3.0.0` major, 2026-03-09 | Changed viewport units to SI/ICAO symbols, including `nm -> NM`; added constants dependency; removed six viewport exports/types in favor of constants units. |
| `6.1.0` minor, 2026-10-09 | Switched `getViewportSize` from truncated unit constants to exact `METERS_PER_UNIT` division; final digits can differ for feet, miles, and nautical miles. |

Evidence: `packages/map-toolkit/CHANGELOG.md:51,301–312,447–509,629–630`; historical changesets and commits referenced in Git history.

Current pending map-toolkit changeset:

```md
---
"@accelint/map-toolkit": patch
---

Prevent grid renderers from running when viewport bounds cannot be determined.
```

Evidence: `.changeset/fix-grid-layer-unavailable-viewport.md:1–5`.

No pending changeset refers to `ViewportSize` or `getViewportSize`.

---

### 25. Applicable workflow requirements

For a map-toolkit source change, current repository instructions require:

- read `.agents/outline.md` and required linked pages;
- read nearest package `AGENTS.md`, then package `README.md` or `ARCHITECTURE.md`;
- inspect relevant code, callers, tests, docs, manifests, and CI;
- use QRSPI proposal workflow for non-trivial multi-file or public API work;
- reproduce bugs with a failing test before source edits;
- check `apps/docs/.index.json` before API-doc additions or moves;
- use `accelint-api-docs` for API docs;
- preserve optional runtime boundaries, per-map state, event serialization, accessibility, and public entrypoints;
- profile rendering-heavy work before claiming optimization;
- add tests, stories, and docs for visible UI behavior changes;
- create a changeset for source changes.

Required verification order:

```text
pnpm run build
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run format
```

Map-toolkit-specific checks:

```text
pnpm tsc --noEmit -p tsconfig.dist.json
pnpm tsc --noEmit -p tsconfig.dev.json
pnpm vitest --dir=src
pnpm storybook build
```

`pnpm run build` is not a type gate for map-toolkit. `typecheck` covers shipped source; `typecheck:dev` covers tests and Storybook.

Evidence: `AGENTS.md:37–77,125–153`; `packages/map-toolkit/AGENTS.md:8–11`; `documentation/workflows.md:7–17,38–73`; `packages/map-toolkit/package.json:231–246`.

---

### 26. Active and archived overlap

`openspec/changes/unify-tile-size-basis/` currently has only `.openspec.yaml` and `questions.md`; no proposal, design, tasks, delta specs, or research artifact exists.

Direct overlapping archived work:

| Change | Recorded overlap |
|---|---|
| `2026-12-21-fix-coordinate-tile-docs` | Reused geo grid latitude constants for map viewport bounds; changed indeterminate bounds to unavailable; made `BaseGridLayer` return `[]` before renderers; covered ordinary, world, and antimeridian regressions. |
| `2026-12-17-fix-grid-layer-storybook-rendering` | Recorded a live 1280×720 Deck canvas and world condition `width >= 512 * 2 ** zoom`. |
| `2026-09-10-consolidate-coordinate-formatting-into-geo` | Established inclusive `-80..84` grid bounds, structured MGRS/UTM parts, signed `[lat, lon]` inputs, and no geo longitude normalization. |
| `2026-12-21-fix-geo-coordinate-validity` | Addresses hemisphere/final-coordinate validation; excludes normalization and MGRS/UTM semantics. |
| `2026-12-21-unpatched-geo-mgrs-utm-output` | Relates to grid boundary dependencies but excludes tuple ordering, normalization, grid-band limits, and map UI behavior. |

`EPISTEMIC-MAP.md` contains older viewport-bound records that describe zero-area fallback values after failed unprojection. The archived `fix-coordinate-tile-docs` design identifies that behavior as something removed in favor of unavailable bounds, and the active map-toolkit changeset says renderers should not run when bounds cannot be determined. These records describe different points in the repository timeline.

---

## Semantic impact analysis

`sem` is available at `/Users/devin.davies/.cargo/bin/sem`.

### `getViewportSize`

Definition: `packages/map-toolkit/src/viewport/utils.ts:56–116`.

Direct dependencies reported by `sem impact`:

- `GetViewportSizeArgs`;
- `METERS_PER_PIXEL_AT_ZOOM_0`;
- `numberFormatter`.

Direct dependents:

- exported `getViewportSize`;
- `ViewportSize`;
- 14 individual `utils.test.ts` tests covering calculation, formatter, invalid input, latitude, world extents, panning, and unit behavior.

Transitive impact: **18 entities** at depth 2.

### `ViewportSize`

Definition: `packages/map-toolkit/src/viewport/viewport-size.tsx:49–61`.

Direct dependencies:

- `useMapViewport`;
- `getViewportSize`;
- `ViewportSizeProps`.

Direct dependents:

- public `ViewportSize` export;
- public `ViewportSizeProps` export.

Depth-2 dependent: the viewport Storybook render method.

Transitive impact: **3 entities**.

### `MapViewportPayload`

Definition: `packages/map-toolkit/src/deckgl/base-map/types.ts:257–268`.

Direct dependents:

- `MapViewportEvent`;
- saved-viewport story `currentViewport`;
- `ViewportState`;
- `viewportStore`.

Depth-2 dependents include `BaseMap`, `MapEventType`, `useMapViewport`, `getViewport`, and viewport public exports.

Transitive impact: **15 entities**; `sem` reports **20 affected test entities**.

### `viewportStore`

Definition: `packages/map-toolkit/src/viewport/store.ts:81–107`.

Direct dependencies:

- `MapViewportPayload`;
- `createMapStore`;
- `MapStore`;
- `ViewportActions`;
- `ViewportState`.

Direct dependents:

- exported `clearViewportState`;
- exported `useMapViewport`;
- exported `viewportStore`.

Transitive impact: **6 entities**.

### `METERS_PER_PIXEL_AT_ZOOM_0`

Definition: `packages/map-toolkit/src/viewport/utils.ts:29`.

Direct dependent: `getViewportSize`.

Transitive impact: **17 entities**; the second depth includes `ViewportSize`, the public utility export, and the 14 affected utility tests.

### `getViewportBounds`

Definition: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:35–101`.

`sem` reports one direct dependency named `bounds`, resolved to `packages/design-toolkit/src/components/gantt/utils/helpers.test.ts`.

Direct dependents:

- `BaseGridLayer.renderLayers`;
- seven `viewport-utils.test.ts` tests covering ordinary, whole-world, antimeridian, latitude-clamp, nullish unproject, and thrown-unproject cases.

Transitive impact: **8 entities**; `sem` reports **7 affected tests**.

### `BaseGridLayer`

Definition: `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:51–360`.

Direct dependencies:

- `Broadcast.getInstance`;
- `getHoveredCell`;
- `BaseGridLayerProps`;
- `toLonLat`.

Direct dependents include `GarsLayer`, `MgrsLayer`, the base-layer test setup, and 31 base-grid-layer test entities. Depth-2 dependents include grid-layer exports and GARS/MGRS unit and integration tests.

Transitive impact: **62 entities**; `sem` reports **57 affected test entities**.

### `MapEvents`

Definition: `packages/map-toolkit/src/deckgl/base-map/events.ts:50–74`.

Direct dependents include `BaseMap`, map event payload types, MapControls, measurement state, saved-viewports stories, shape-edit state, and public deck.gl exports.

Transitive impact: **134 entities**; direct semantic dependents: **31**, depth-2 dependents: **103**.

<!-- qrspi:complete -->
