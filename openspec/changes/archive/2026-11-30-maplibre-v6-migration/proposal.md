# Proposal

## Why

The working tree stages a dependency bump (maplibre-gl `^6.19.0`, react-map-gl 8.1.0, `@deck.gl/*` `~9.4`, `@deckgl-fiber-renderer/*` 2.0.1, moved from 1.4.0 at HEAD). `BaseMap` cannot start on that stack: map-toolkit fails `tsc -p tsconfig.dist.json` (46 errors) and `lint:deps` (5), and all 3 apps/next Playwright integration tests fail. `build`, `test` and `lint` still pass only because the 1297 unit tests mock both the map wrapper and the fiber renderer, so they never construct a real map.

maplibre-gl v6 removed `Map.transform`, `Map.handlers` and `HandlerResult.cameraAnimation`. That breaks three things independently:

- The react-map-gl 8.1.0 wrapper (`map.transform`). react-map-gl 8.1.2+ fixes this.
- `MapboxOverlay`: throws every render in interleaved mode and on `addControl` with terrain. deck.gl left `@deck.gl/mapbox` unfixed and shipped `@deck.gl/maplibre` instead. Fiber hard-codes `MapboxOverlay` (observed on 2.0.1; the 1.4.0 patch context in a sibling app shows the same constructor call).
- RBZ: `map.handlers._add` is gone and the `cameraAnimation` zoom result is silently ignored.

Driving requirement: map-toolkit runs correctly on maplibre-gl v6 with no loss of consumer-observable behaviour. No ticket reference was available to the artifact author; add it at review.

## What Changes

- Render deck layers through `MapLibreOverlay` (`@deck.gl/maplibre`) instead of fiber's hard-coded `MapboxOverlay`. Fiber's store is bridged from map-toolkit, with no fiber patch (design.md, Decision 11).
- Re-register rubber-band zoom (RBZ) through the private `map._handlerManager` and return the v6 `easeTo` result in place of `cameraAnimation` (design.md, Decision 14). Existing `RbzHandler` options keep working.
- Remove `react-map-gl` (map-toolkit optionalDependencies, apps/next dependencies, tsdown externals). `BaseMap` owns map create and destroy, camera sync, style updates and `error` handling. This ships in this change (Decision 15).
- Pin `@deckgl-fiber-renderer/{dom,shared,types}` at exactly `1.4.0` (no caret), reverting the staged 2.0.1 bump in map-toolkit `dependencies` and `devDependencies` and in apps/next. This is a user decision (design.md, Decision 10).
- Fix the v6 type breaks: `handlers`, `cameraAnimation`, editable-layers `ModeProps` typings (36). The 7 fiber `extend()` typing errors came from 2.0.1 and are expected to disappear with the pin [unv until installed].
- Align the dependency set so `lint:deps` and `lint:package` pass (syncpack pin vs `~9.4`, peer floor, stale `react-map-gl` and `@vis.gl/react-maplibre` externals).
- Add real-map and real-browser coverage for tilt, RBZ, globe, load ordering and remount, and record `BaseMap`'s consumer-observable behaviour in specs.
- Run the apps/next Playwright integration suite in CI as a separate workflow job (Decision 17).
- Update stale docs: `base-map.docs.mdx`, `rbz-handler.docs.mdx`, `maplibre.mdx`, package README, both `ARCHITECTURE.md` files, `openspec/config.yaml`.
- **BREAKING** (approved as a major release, Decision 13):
  - consumers on maplibre-gl v4, v5 or a later 6.x minor are dropped by the `~6.19.0` range (design.md, Decision 18);
  - the published `MapRef` type on `./deckgl/base-map/controls` stops coming from react-map-gl;
  - react-map-gl-only keys passed through `mapLibreOptions` stop working;
  - the documented `map.handlers._add('customRbz', ...)` usage changes.

## Capabilities

### New Capabilities
- `base-map-behavior`: consumer-observable `BaseMap` contract that must hold on any underlying map or overlay library. Covers `map:click`, `map:hover` and `map:viewport` payloads, controlled camera sync without echo loops, `onLoad` timing, unmount and remount safety, multi-map store isolation, and rendering on maplibre-gl v6 in mercator and globe projections.
- `rubber-band-zoom`: Shift-armed drag-to-zoom rectangle. Covers arming and disarming, Escape cancel, the minimum drag threshold, pan suppression while armed, and coordination with `map:disableZoom` and `map:enableZoom`.

### Modified Capabilities
<!-- None. `bearing-range-measurement` (drag events, tilt emits none, Shift zoom suppression, pan suppression) and `coordinate-grid-layers` (fiber JSX registration, zoom ranges) constrain this change but their requirements do not change. -->

## Impact

- **`@accelint/map-toolkit`** (published, 6.1.0):
  - `src/deckgl/base-map/*`, `src/maplibre/*`, `src/shared/cleanup.ts`;
  - `*/fiber.ts` typings, `src/deckgl/shapes/{draw,edit}-shape-layer/modes/*`;
  - `package.json`, `tsdown.config.ts`, tests, stories, README, `ARCHITECTURE.md`.
- **`apps/next`** (private): `package.json`, `map.integration.ts`, `symbol-layer.integration.ts`, `test-bridge.tsx`, new integration specs.
- **`apps/docs`** (private): `content/docs/toolkits/map-toolkit/*` and `.index.json` via `accelint-api-docs`.
- **Root (approved, Decisions 12 and 17):** `.syncpackrc`, `pnpm-workspace.yaml` (the stale `editable-layers@10.0.0-alpha.3` `minimumReleaseAgeExclude` is removed), `pnpm-lock.yaml`, a new Playwright job under `.github/workflows`, root `ARCHITECTURE.md`, `openspec/config.yaml`.
- **Dependents:** apps/next and apps/docs only. No design-toolkit source imports map-toolkit (a CHANGELOG mention only). External consumer usage is unknown.
- **Version change (user-approved):** fiber packages pinned to exact `1.4.0`, undoing the staged `^2.0.1`.
- **New dependency (approved):** `@deck.gl/maplibre` (MIT, no dependencies, peers `@deck.gl/core ~9.4.0`, `@luma.gl/core ~9.4.0`, `maplibre-gl ^4.5.1||^5||^6`).
- **Changeset:** `@accelint/map-toolkit`, **major** (6.1.0 to 7.0.0), approved. It needs a `**Breaking:**` entry and a Migration section. apps are private and need none.

**Out of scope:**
- upstream fixes in deck.gl or fiber.gl;
- migrating to `@deck.gl-community/react-fiber` (unpublished, private, alpha) or to fiber 2.x;
- the fiber single-store limit for two roots (fiber.gl#29);
- real-GPU performance work;
- updating visual-regression baselines.
