Snapshot: 2026-12-17T15:52:50Z @ 1a4ad504

# Research Findings

## Evidence methods
- Paths are repo-relative. `MT` = `packages/map-toolkit`. Facts come from source, config, git history, installed packages (`node_modules/.pnpm`), Node scripts in `/tmp`, and a live run. The live run used `storybook dev -p 6117` and `storybook build --output-dir /tmp/q32/static` (both with `CACHE_DIR=/tmp/q32/...`), driven by Playwright 1.66.0 headless Chromium (1280x720, SwiftShader). The repo tree was not changed. Every server I started was stopped.
- Versions: vite 7.3.8, storybook and `@storybook/*` 9.1.21, vitest 5.1.2, `@deck.gl/{core,layers,mapbox}` 9.2.11, `@deckgl-fiber-renderer/*` 1.4.0, react 19.3.1, `react-map-gl` 8.1.3, `maplibre-gl` 5.24.1, `@ngageoint/mgrs-js` 1.0.0, `gars-js` 1.0.0, `grid-js` 2.1.0, tsdown 0.18.4 (rolldown 1.0.0-beta.57), esbuild 0.28.2 (inside Vite), TypeScript 5.9.3, Node 24.22.2.
- "Experiment (patched)" means a network-level Playwright patch of the dev server's responses. It defines `globalThis.React` for the grid story modules and exposes the `useDeckgl()` instance from `base-map/index.tsx`. No repo file was edited.

## Headline runtime observation (answers Q32; relevant to Q13, Q38, Q39, Q40)
- All 50 of 50 stories in the dev server throw `ReferenceError: React is not defined`. This includes the 6 grid stories and the symbol, text, measurement, camera, map-cursor, map-mode, viewport and base-map stories. 0 stories rendered cleanly.
- The built production Storybook (`/tmp/q32/static`) throws the same error. I checked mgrs Default, mgrs Interactive and gars Default.
- The error is raised at the story `render` function: `Object.render [as originalStoryFn] (…/layer.stories.tsx:37:5)`.
- The transformed story module (`curl /src/deckgl/grid-layers/mgrs/layer.stories.tsx`) contains `React.createElement("mgrsLayer", { id: MGRS_MAP_ID, showLabels })`. That is the classic JSX runtime. The built chunk has `React.createElement("mgrsLayer",{id:$,showLabels:d}`.
- None of the story files imports `React` (15 of 18 import only named hooks, and the 3 others import nothing from `react`).
- Story files resolve to the solution `tsconfig.json` (`files: []`, no `compilerOptions`), so Vite's esbuild gets no `jsx: react-jsx`. See Q38 and Q40.
- Decorator stories (Default and Custom): the error is thrown inside the `Deckgl` fiber root. The page error appears, no Storybook error display (`display:none`), and the basemap renders with no grid lines.
- Interactive stories and non-decorator stories: Storybook error display shown (`block`), `#storybook-root` has 0 children.
- Other console output in the dev server (as-is):
  - `[vite] connecting/connected` (debug).
  - The React DevTools info line.
  - Chromium `GL Driver Message … GPU stall due to ReadPixels` warnings (MGRS stories, symbol story).
  - One `net::ERR_ABORTED` for an optimized chunk on the first page load.
  - No `@accelint/logger` or `[CoordinateGrids]` output, no deck.gl or MapLibre warnings.
- As-is, the `useDeckgl()` overlay captured after load had no `_deck` property. The mechanism was not established.

## Q1
- `mgrs/fiber.ts:13-17` runs `extend({ MgrsLayer });`. `gars/fiber.ts:25-29` runs `extend({ GarsLayer });`. These run at module top level as import side effects.
- Each call registers one entry: the key is the identifier (`MgrsLayer`, `GarsLayer`) and the value is the class constructor, not an instance.
- `extend` is the reconciler's (`reconciler/dist/extend.js:2-5`: `Object.assign(catalogue, objects)`), re-exported by dom.
- The JSX augmentation is type-only: `mgrs/fiber.ts:19-28` declares `mgrsLayer: MGRSLayerProps`, and `gars/fiber.ts:31-40` declares `garsLayer: GARSLayerProps`.
- Nothing links the augmentation to the catalogue at compile time. The runtime link is `toPascal('mgrsLayer') === 'MgrsLayer'`.

## Q2
- `reconciler/dist/config.js:19-29`:
  - `createDeckglObject` computes `name = toPascal(type)`.
  - It throws `Unsupported element type: ${type}` if `!catalogue[name]`.
  - Otherwise it runs `new catalogue[name](props)`.
- `shared/dist/utils.js:12-14`: `toPascal` uppercases only the first character. Running it gives `mgrsLayer` → `MgrsLayer`, `garsLayer` → `GarsLayer`, `symbolLayer` → `SymbolLayer`, `textLayer` → `TextLayer`.
- A type with no catalogue entry throws (confirmed at runtime with `foo`).
- The catalogue is pre-filled with built-ins by `side-effects.js:8-48`. `SymbolLayer`, `MgrsLayer` and `GarsLayer` are not built in. `text-layer/fiber.ts` overwrites the built-in `TextLayer` key.
- Against the built `dist/deckgl/**/fiber.js`, `createInstance` returned the right class for all four names.

## Q3
- The config sets `supportsMutation=false` and `supportsPersistence=true` (`config.js:10-11`).
- `createInstance` (`config.js:30-33`) is `new catalogue[name](props)` with the props unchanged. React calls it at mount.
- `cloneInstance` (`config.js:38-48`) is `createDeckglObject(type, newProps)`. The old instance is used only for debug logging.
  - React calls it when `doesRequireClone || oldProps !== newProps` (`react-reconciler.development.js:8573-8602`). For a leaf this is props-object identity.
- A parent re-render that recreates the element constructs a new layer instance. There is no in-place update. A reused element object keeps the existing instance.
- A test with `.state` and a custom field set on the old node: the clone has `state: undefined` and no custom field. `eventBus` is shared because `Broadcast.getInstance()` is a singleton.
- deck.gl carries state over by matching `id`:
  - `LayerManager._updateSublayersRecursively` calls `_transferLayerState` (`layer-manager.ts:305-331`).
  - `Layer._transferState` (`layer.ts:936-957`) moves `internalState` and sets `this.state = oldLayer.state` (same object).
  - Other fields (`eventBus`, `handleClick`, `handleHover`) come from the new instance's initialisers.
- `replaceContainerChildren` (`config.js:66-87`) calls `deckgl.setProps({layers})`. `BaseMap` always passes `interleaved`, so `renderer.js:66-67` builds a `MapboxOverlay`.
- The `Deckgl` layout effect has deps `[children, etc]`, and `etc` is recreated every render, so it re-renders the fiber root every render (`components.js:16-29`).
- Live (experiment, patched): the root layer reported `lifecycle: "Matched. State transferred from previous layer"`.

## Q4
| Module | `extend` key | JSX name | `static layerName` |
|---|---|---|---|
| `symbol-layer/fiber.ts` | `SymbolLayer` | `symbolLayer` | `'SymbolLayer'` |
| `text-layer/fiber.ts` | `TextLayer` | `textLayer` | `'textLayer'` |
| `measurement-layer/fiber.ts` | `MeasurementLayer` | `measurementLayer` | `'MeasurementLayer'` |
| `shapes/display-shape-layer/fiber.ts` | `DisplayShapeLayer` | `displayShapeLayer` | `'DisplayShapeLayer'` |
| `shapes/draw-shape-layer/fiber.ts` | `EditableGeoJsonLayer` (from `@deck.gl-community/editable-layers@9.2.8`) | `editableGeoJsonLayer: any` | `'EditableGeoJsonLayer'` |
| `shapes/edit-shape-layer/fiber.ts` | none (only imports the draw fiber) | none | n/a |
| `extensions/coffin-corner/fiber.ts` | no `extend`; types only | `iconLayer` (resolves to built-in `IconLayer`) | n/a |
| `grid-layers/mgrs` | `MgrsLayer` | `mgrsLayer` | `'MGRSLayer'` (`mgrs/index.ts:41`) |
| `grid-layers/gars` | `GarsLayer` | `garsLayer` | `'GarsLayer'` (`gars/index.ts:40`) |

- All `extend` calls are top-level side effects. Each JSX name is the registered key with a lowercase first letter.
- `layerName` matches the key for symbol, measurement, display-shape, draw-shape and gars. It differs for MGRS (`'MGRSLayer'` vs `MgrsLayer`) and text (`'textLayer'` vs `TextLayer`).
- `tsdown.config.ts:33` excludes the coffin-corner fiber from `entry`.
- deck.gl 9.2.11 uses `layerName` for:
  - `Layer.componentName` (`layer.ts:190-192`).
  - The default `id` prop value (`create-props.ts:165-175,278-284`), falling back to `componentClass.name` with a warning.
  - `Layer.toString()`.
- In map-toolkit it is also used in an error message in `coffin-corner-extension.ts:611`.

## Q5
- `MT/package.json:248-263` `sideEffects`:
  - 8 `src` entries: `./src/deckgl/grid-layers/{gars,mgrs}/fiber.ts`, `shapes/{display,draw,edit}-shape-layer/fiber.ts`, `measurement-layer/fiber.ts`, `symbol-layer/fiber.ts`, `text-layer/fiber.ts`.
  - 6 `dist` entries: `./dist/deckgl/{measurement-layer,symbol-layer,text-layer}/fiber.js` and `shapes/{display,draw,edit}-shape-layer/fiber.js`.
- There are 9 `fiber.ts` files under `src`.
  - In `src` but not `dist`: `grid-layers/gars/fiber` and `grid-layers/mgrs/fiber`. Both have a built `dist/.../fiber.js` and an `exports` key.
  - In `dist` but not `src`: none.
  - `coffin-corner/fiber.ts` is in neither list. It is type-only and excluded from `entry`.
- `files` is `["./dist/**", …]`, so `src` is not published.
- `exports` exposes 8 fiber modules, all pointing to `./dist/.../fiber.js`: `grid-layers/gars/fiber` (line 98), `grid-layers/mgrs/fiber` (103), `measurement-layer/fiber` (112), `shapes/{display-shape-layer,draw-shape-layer,edit-shape-layer}/fiber` (122/127/132), `symbol-layer/fiber` (139), `text-layer/fiber` (143).
- History of `sideEffects`:
  - `c073e7ee` / `56d5af89` (2025-09-25 / 09-30): `false`.
  - `a7d3a1ee` (2025-12-26, "ci: fix map-toolkit build (#715)"): array with src+dist display-shape, symbol, text.
  - `fb3fe97e` (2026-01-06, draw shapes): + src/dist draw-shape.
  - `fd267767` (2026-01-08, edit shapes): + src/dist edit-shape.
  - `bf43090f` (2026-03-31, "Feat/implement coordinate grids (#959)"): + src gars/mgrs fiber only. It adds the `exports` keys in the same diff.
  - `663abd1e` (2026-10-09, "Feat/bearing range (#1049)"): + src/dist measurement-layer.
  - No later commit changed the field. The tsdown `exports` writer does not touch `sideEffects`.

## Q6
- Vite 7.3.8 uses Rollup for production builds. It reads the nearest or resolved package's `sideEffects` in these places (`vite/dist/node/chunks/config.js`):
  - `loadPackageData` (1700-1716): an array becomes `createFilter(patterns, null, {resolve: pkgDir})`, and an unmatched file gets `false`.
  - Relative ids, build only (32758-32779): `findNearestPackageData(dirname(res)).hasSideEffects(res)`.
  - Bare ids through `tryNodeResolve`, build only (32985-32987).
  - Absolute paths return a bare string, so no `moduleSideEffects` is set and Rollup's default (`true`) applies. The `@/…` alias becomes an absolute path and takes this branch.
  - Dev serving sets no `moduleSideEffects`.
- Empirical Vite builds in `/tmp/q6`, for an unlisted file:
  - Alias `@/…`: kept.
  - Relative: dropped.
  - Self-reference via `exports`: dropped.
  - Workspace-style symlink: dropped.
  - `node_modules` dep: dropped. Listed files were kept in every form.
- Real sources through Vite's JS API (no Storybook or Tailwind plugins):
  - `@/deckgl/grid-layers/{mgrs,gars}/fiber`: `extend({ MgrsLayer })` and `extend({ GarsLayer })` are kept.
  - Relative `./src/...` imports: kept (the src paths are listed).
  - `@accelint/map-toolkit/deckgl/grid-layers/{mgrs,gars}/fiber` (self-reference through `exports` to `dist/.../fiber.js`): the output was only `console.log('done');`. Both were dropped, because the dist grid fiber files are not in `sideEffects`.
- The real Storybook production build keeps the calls: `St({MgrsLayer:xt})` and `Ze({GarsLayer:rt})` appear in the grid story chunks.
- Not measured: how Rolldown (tsdown) handles `sideEffects`.

## Q7
- `tsdown.config.ts`:
  - `entry` (19-39) is `src/**/*.{ts,tsx}` minus tests, stories, bench, `test-d`, `src/test`, `src/decorators`, `__fixtures__`, shape internals, coffin-corner fiber and `src/shared/logger.ts`. All 17 non-test grid-layer `.ts` files are entries.
  - `unbundle: true` gives one output file per module. `treeshake: true` is passed to rolldown. `tsconfig: 'tsconfig.dist.json'` is used.
  - `external` includes `@deckgl-fiber-renderer/dom`, `@deck.gl/*`, `@ngageoint/*`, `radashi` and `react`. `@accelint/design-foundation` is inlined.
  - The `@/` alias does not survive into `dist`.
- `dist/deckgl/grid-layers/{mgrs,gars}/fiber.js` keep the top-level `extend({ MgrsLayer })` and `extend({ GarsLayer })` (lines 14-18 and 14-30).
- `dist/.../shared/constants.js` is runtime-identical to the source. A `deepStrictEqual` over all 7 exports passed. The only differences are the token import specifier (`@accelint/design-foundation/tokens` vs a relative path), erased types and formatting.
- `dist` exists: all 393 files are dated 2026-12-17 09:54:37, newer than every `src` file (newest 2026-12-14 11:58). I did not rebuild it.

## Q8
Meta for both story files: `{ title: 'DeckGL/Grid Layers/{MGRS|GARS} Layer', parameters: { layout: 'fullscreen' } }`, with no meta decorators or args.

Imports:
- A side-effect import `'@/deckgl/grid-layers/{mgrs,gars}/fiber'` (line 13).
- `useOn` from `@accelint/bus/react`, `uuid` from `@accelint/core`, `useState` from `react`.
- `BaseMap` from `@/deckgl/base-map`, `withDeckGL` from `@/decorators/deckgl`, `DEFAULT_VIEW_STATE` from `'../../../shared/constants'`.
- Types from `'../core/types'` and `@storybook/react-vite`.
- No `React` import.

`const MGRS_MAP_ID = uuid();` is at `mgrs/layer.stories.tsx:35`, and `GARS_MAP_ID` at `gars/layer.stories.tsx:34`. Each is a random v4 created once at module load.

All stories have `args {showLabels: true}` and a boolean `showLabels` control.

| Story | decorators | `<layer>` props | zoom |
|---|---|---|---|
| mgrs Default (48-66) | `withDeckGL({viewState:{zoom:9}})` | `id={MGRS_MAP_ID} showLabels` | 9 |
| mgrs CustomColor (71-129) | `withDeckGL({viewState:{zoom:5}})` | `id={MGRS_MAP_ID} showLabels zoomRanges=[{type:'GZD',key:'gzd',minZoom:0,maxZoom:20,labelMinZoom:0}] gzdStyle grid100kmStyle grid10kmStyle grid1kmStyle` | 5 |
| mgrs Interactive (140-230) | none | `id='mgrs-events' mapId={MGRS_MAP_ID} showLabels enableInteractivity={true}`; own `div.relative.h-dvh.w-dvw > BaseMap.absolute.inset-0 id={MGRS_MAP_ID} initialViewState={{...DEFAULT_VIEW_STATE, zoom:7}}`; `useOn` hover and click listeners filter on `MGRS_MAP_ID`; sibling overlay panel | 7 |
| gars Default (43-57) | `withDeckGL({viewState:{zoom:7}})` | `id={GARS_MAP_ID} showLabels` | 7 |
| gars CustomColors (62-99) | same | `id={GARS_MAP_ID} showLabels thirtyMinuteStyle fifteenMinuteStyle fiveMinuteStyle` | 7 |
| gars Interactive (110-201) | none | `id='gars-events' mapId={GARS_MAP_ID} showLabels enableInteractivity={true}` in own `BaseMap id={GARS_MAP_ID}` | 7 |

- No story other than mgrs CustomColor passes `zoomRanges`. No decorator story passes `mapId` or `enableInteractivity`.

## Q9
- `withDeckGL` (`MT/src/decorators/deckgl.tsx:89-103`) renders `<BaseMap className='h-dvh w-dvw' id={STORYBOOK_MAP_ID} initialViewState={{...DEFAULT_VIEW_STATE, ...viewState}}><Story /></BaseMap>`.
  - `STORYBOOK_MAP_ID = uuid()` is a module constant (line 22) and is not exported.
  - `DEFAULT_VIEW_STATE` (`src/shared/constants.ts:19-27`) is `{longitude:-77.0369, latitude:38.9072, zoom:4, minZoom:1, maxZoom:22, pitch:0, bearing:0}`.
  - The docblock says the shared id is "only suitable for visual-only stories" and that interactive stories "must render their own `<BaseMap>` with a dedicated `uuid()`". It says "Do NOT use withDeckGL()" for interactive stories.
- Differences from the Interactive stories:
  - Map id: `STORYBOOK_MAP_ID` vs the story's own `MGRS_MAP_ID`/`GARS_MAP_ID`.
  - Layout: `h-dvh w-dvw` on BaseMap vs a `relative h-dvh w-dvw` wrapper with `absolute inset-0`.
  - Rendering: decorator stories render the `<mgrsLayer>` inside the Deckgl fiber root. Interactive `render` runs in the normal DOM tree and only `<mgrsLayer>` is a BaseMap child (the log panel is a sibling).

## Q10
Files using `withDeckGL`: the decorator file, the mgrs and gars stories, `symbol-layer.stories.tsx`, `text-layer.stories.tsx`.

| Story | map id | layer id | `mapId` prop |
|---|---|---|---|
| grid Default / Custom | `STORYBOOK_MAP_ID` | `MGRS_MAP_ID` / `GARS_MAP_ID` (a different uuid) | none |
| grid Interactive | `MGRS_MAP_ID` / `GARS_MAP_ID` | `'mgrs-events'` / `'gars-events'` | `MGRS_MAP_ID` / `GARS_MAP_ID` |
| symbol `SymbolLayer` | `STORYBOOK_MAP_ID` | `useId()` | none |
| symbol `SymbolLayerWithCoffinCorner` | own `COFFIN_CORNER_MAP_ID` (no decorator) | `'symbols'` | none |
| text Default, Tag, CustomColors | `STORYBOOK_MAP_ID` (meta-level decorator) | `useId()` | none |
| text CustomOutlines | same | `` `${useId()}-main` `` and `` `${useId()}-details` `` | none |

- `symbol-layer` and `text-layer` have no `mapId` prop.
- Only the grid layers use `MGRS_MAP_ID` / `GARS_MAP_ID` in three roles: layer `id`, map `id` + `mapId`, and listener filter.
- In interleaved mode `@deck.gl/mapbox` uses each top-level layer's `id` as its MapLibre custom-layer id (`resolve-layers.js:31-40`).

## Q11
- `BaseMap` (`MT/src/deckgl/base-map/index.tsx:818-878`) renders:
  - An outer `<div id className>`.
  - `MapControls` (returns null).
  - `<MapProvider id>`, wrapping `<MapLibre key={mapGeneration} …>`.
  - `<Deckgl {...rest} controller interleaved getCursor onClick onHover pickingRadius … parameters>`.
  - Inside `Deckgl`: `<AddDeckglControl />` then `{children}`, passed unmodified. Defaults are `controller=true` and `interleaved=true`.
- `AddDeckglControl` (223-228) runs `useControl(() => useDeckgl() as IControl)`, so the overlay is a MapLibre control.
- Fiber `Deckgl` (`components.js`):
  - It wraps in `FiberProvider` and bridges contexts with `its-fine`.
  - Children are not DOM children. They render into a separate react-reconciler root (`roots` is a module-level Map keyed by DOM node).
  - With `interleaved` the only DOM output is `<div id="deckgl-fiber-interleave" hidden />`.
  - `configure` (`renderer.js:57-70`) builds `new MapboxOverlay(props)` once. After that only the layer list is forwarded, via `replaceContainerChildren` → `setProps({layers})`.
- MapLibre composition: `@deck.gl/mapbox@9.2.11` `_onAddInterleaved` (178-195) builds `new Deck({...props, gl: map.painter.context.gl, …})`. Deck shares MapLibre's WebGL context and canvas. react-maplibre renders its container at `width/height:100%`.
- `MapContext` (`provider.tsx:30-31`) is `createContext<UniqueId | null>(null)`. It exposes only the BaseMap `id`. Cleanup calls `clearAllMapStores(id)`.
- No code in `BaseMap`, the fiber renderer dist or `@deck.gl/mapbox` injects a map id into child layers. A grep of `deckgl/grid-layers` finds no `MapContext`/`useContext`/`useMapId`.

## Q12
- `initialViewState` is destructured (`index.tsx:332`) and not forwarded to `Deckgl`. Only `zoom`, `latitude` and `longitude` seed the per-map camera store via `useMapCamera` (372-377).
- The memoised `viewState` (380-388) spreads `_deck._getViewState()` and the camera state. `mapOptions` is spread into `<MapLibre>`, which applies it with `jumpTo` or `easeTo`.
- deck's view comes from `@deck.gl/mapbox` `getViewState(map)` (center, zoom, bearing, pitch) and is applied through `onMapMove` → `deck.setProps({viewState})`. The drawing viewport is `makeViewport({width: deck.width, height: deck.height, viewState})` (`deck-utils.js:220-245`).
- `Deck` starts at width and height 0. `_updateCanvasSize()` (`deck.js:536-553`) reads `canvas.clientWidth/clientHeight` and calls `layerManager.activateViewport(...)`.
- `context.viewport` is set only by `LayerManager.activateViewport`. `BaseGridLayer` reads `this.context.viewport` and returns `[]` if it is falsy (`base-grid-layer.ts:167-170`).
- `MapEvents` is a constants object of bus keys, not a component.
  - `handleViewStateChange` (696-728) and `handleResize` (debounced 200 ms) emit `MapEvents.viewport`.
  - `viewportStore` is read only by `useMapViewport`/`getViewport` consumers. BaseMap and the grid layers do not read it.
- Deck props:
  - `onClick={handleClick}` emits `MapEvents.click` with `{info, event, id}`.
  - `onHover={handleHover}` calls `setActiveMap(id)` then emits `MapEvents.hover`.
  - `getCursor` returns `getCursor(id)` from the cursor store.
  - `pickingRadius={pickingRadius ?? PICKING_RADIUS}` with `PICKING_RADIUS = 5` (`base-map/constants.ts:32`).
  - `parameters={{...PARAMETERS, ...parameters}}` (`depthTest:false`).
- BaseMap's wrapper has no inline style. Its height depends on `className`. Storybook `layout: 'fullscreen'` gives margin and padding 0.
- No `maplibre-gl.css` import exists in `MT`. In the live page `maplibreCssLoaded` was false, yet the basemap rendered a 1280x720 `maplibregl-canvas`.

## Q13
- `@storybook/builder-vite` `commonConfig`:
  - It loads `MT/vite.config.js` via `loadConfigFromFile(…, projectRoot=MT)`.
  - It strips the user's `build` block, keeping only `build.target`.
  - It then runs `mergeConfig(userConfig, sbConfig)`, then the `react-vite` preset's `viteFinal`, then `main.ts` `viteFinal`.
  - `vite.config.js` contributes `plugins:[tailwindcss()]`, the `@` alias, `optimizeDeps` and `build.target:'esnext'`.
- The Storybook Vite pipeline has no `@vitejs/plugin-react`: it is not in the `react-vite` dependencies, `MT/package.json`, `vite.config.js` or `main.ts`.
- `.storybook/main.ts` (read by Storybook core):
  - `stories: ['../src/**/*.mdx','../src/**/*.stories.@(js|jsx|mjs|ts|tsx)']`.
  - Addons: `addon-themes` and `addon-docs` (remarkGfm).
  - `framework: '@storybook/react-vite'`.
  - `viteFinal` sets only `alias['@'] = ../src`.
  - `staticDirs: ['./assets']`.
  - `managerHead` adds `manager.css`.
  - `previewHead` adds `<script src="./js_cols.min.js">`.
- `preview.tsx` is loaded by Vite:
  - It imports `./index.css`, `./assets/docs.css` and `./docs`.
  - Parameters: `layout:'fullscreen'`, `docs.story.inline:true`, `docs.codePanel:true`, `backgrounds.disabled:true`.
  - Decorators: a `<StrictMode>` wrapper only when `process.env.NODE_ENV === 'development'` (lines 62-69), then `withThemeByClassName` (default `'dark'`).
  - `storybook dev` sets `NODE_ENV` development and `build` sets production, so StrictMode applies to dev only.
- `index.css` has `@import '@accelint/design-foundation/styles'` and `html` overflow rules. `manager.ts` is loaded by the manager builder, not Vite.
- `optimizeDeps` is configured only in `vite.config.js:25-33` (`esbuildOptions` target `esnext` and `supported` class-field and class-static-field; added in `7539bbb0`, 2025-11-13). There is no `include`, `exclude` or `entries`. It applies to dependency pre-bundling only.
- In dev only, the builder adds `entries` (the story files) and Storybook `include` candidates.

## Q14
- `storybook-static/index.json` has 69 entries. Grid entries:
  - Docs: `deckgl-grid-layers-{gars,mgrs}-layer--{gars,mgrs}-layer`.
  - gars stories: `--default`, `--custom-colors`, `--interactive`.
  - mgrs stories: `--default`, `--custom-color`, `--interactive`.
- It was built on 2026-12-05 19:12 with Storybook 9.1.17. The installed version is 9.1.21.
- The built grid story chunks render `<deckLayer layer={new MgrsLayer(...)}>` (automatic JSX runtime, no `extend(`). Committed stories use `<mgrsLayer>` with a fiber import. `git log -S'<deckLayer'` over grid-layers returns nothing.
- `storybook-static` is gitignored (`.gitignore:22`).
- Scripts: `"build-storybook": "pnpm storybook build"` and `"preview": "pnpm storybook dev -p 6007"`.
  - They share `commonConfig` and `viteFinal`.
  - Build uses Rollup and `moduleSideEffects`, with no optimizer and no StrictMode.
  - Dev uses the esbuild dep optimizer, unbundled serving and StrictMode.
- No `turbo.json`, root script or workflow runs Storybook.

## Q15
`renderLayers` (`base-grid-layer.ts:158-280`):
1. Destructure the props (`showLabels` default true, `enableInteractivity` default false).
2. `if (!this.context.viewport) return []`. This is the only early return.
3. `pickable = enableInteractivity !== false`.
4. Compute `zoom` and `bounds = getViewportBounds(viewport)` once.
5. `zoomRanges = customZoomRanges || definition.zoomRanges`. An empty array gives `[]`. Custom ranges are not validated, because `validateDefinition` runs only on `props.definition` (L57).
6. Skip a range when `zoom < minZoom || zoom > maxZoom` (inclusive).
7. `getStyle` throws if there is no default style for the type.
8. `renderer.render({bounds, zoom, gridType})`. Renderers catch errors and return what they have so far.

Per active range, pushes happen in this order:
1. `PolygonLayer` `${this.id}-polygons-${range.key}`, only if `pickable && polygons.length > 0`. `pickable: true`, transparent fill and line, `wrapLongitude: definition.options?.wrapLongitude ?? false`.
2. `TextLayer` `${this.id}-labels-${range.key}`, only if `showLabels && zoom >= labelMinZoom && zoom <= labelMaxZoom`. It is not conditioned on `labels.length`. It has no `wrapLongitude`.
3. `PathLayer` `${this.id}-lines-${range.key}`, always, even with empty data. `widthUnits:'pixels'`.

- Ranges are processed in array order.
- deck.gl child ids: `PolygonLayer` renders `${id}-fill` and `${id}-stroke`. `TextLayer` renders `${id}-background` (when `background`) and `${id}-characters`.
- Sublayers are built with `new …Layer({})`, never `getSubLayerProps`, so parent `opacity`, `visible`, `parameters`, `modelMatrix`, `extensions` and `wrapLongitude` are not forwarded.
- The JSDoc says `[]` is returned when "bounds calculation fails". The code returns `[]` only for a missing viewport. A failed bounds computation gives `EMPTY_BOUNDS` and the loop continues.

## Q16
Rules: active iff `minZoom <= zoom <= maxZoom`. `labelMinZoom ?? minZoom` and `labelMaxZoom ?? maxZoom`. The label layer is pushed iff `showLabels && labelMin <= zoom <= labelMax` (inclusive), evaluated only for active ranges. Label bounds only decide whether the `TextLayer` exists. All stories use `showLabels: true`.

| Story | Range (min-max, labelMin, labelMax) | Active | Labels |
|---|---|---|---|
| MGRS Default z9 | gzd (3-20, 3, —) | Y | Y |
| | 100km (5-20, 5, —) | Y | Y |
| | 10km (8-20, 8, —) | Y | Y |
| | 1km (11-20, 11, —) | N | N |
| MGRS CustomColor z5 | only range: gzd (0-20, 0, —) | Y | Y |
| MGRS Interactive z7 | gzd, 100km | Y | Y |
| | 10km (8-20), 1km (11-20) | N | N |
| GARS z7 (all three stories) | 30min (4-20, 6, 8) | Y | Y |
| | 15min (8-18, 8, 11) | N | N |
| | 5min (11-20, 11, —) | N | N |

- At zoom 8, GARS 30min and 15min are both active and labeled, and MGRS 10km becomes active.
- Renderer output for active ranges (lines / labels / polygons; centre -77.0369/38.9072, 1280x720):
  - MGRS z9: gzd 4/1/1, 100km 0/0/0, 10km 336/198/198.
  - MGRS z7: gzd 16/4/4, 100km 75/54/54.
  - MGRS z5: gzd 48/12/12.
  - GARS z7: 30min 256/128/128.
- The live deck sublayer data lengths matched these (see Q32).

## Q17
- No story declares pixel sizes. The canvas is `h-dvh w-dvw` of the preview iframe. Live at 1280x720, the deck viewport was `{id:'mapbox', zoom, width:1280, height:720, lon:-77.0369, lat:38.9072}`.
- `getViewportBounds` (`shared/viewport-utils.ts:36-96`):
  - Whole world `[-180,-80,180,84]` iff `viewport.width >= 512 * 2**zoom` (width only).
  - `EMPTY_BOUNDS` (singleton `Bounds(0,0,0,0)`) is returned when a corner is missing, any coordinate is `== null`, or an exception occurs. The exception path is silent.
  - Longitude is set to -180..180 when `minLon < -180 || maxLon > 180 || maxLon - minLon >= 360`.
  - Latitude is clamped to `[-80, 84]`.
  - Only the corners `[0,0]` and `[w,h]` are unprojected, so pitch and bearing are not bounded.
- Computed bounds (`[minLon, minLat, maxLon, maxLat]`, normal path):
  - 1280x720 z5: -91.0994, 32.4902, -62.9744, 44.7927.
  - 1280x720 z7: -80.5525, 37.3517, -73.5213, 40.4293.
  - 1280x720 z9: -77.9158, 38.5214, -76.1580, 39.2909.
  - 1440x900 z5/z7/z9: (-92.8572, 30.8069, -61.2166, 46.1790), (-80.9920, 36.9577, -73.0818, 40.8046), (-78.0257, 38.4247, -76.0481, 39.3865).
  - 1920x1080 z5/z7/z9: (-98.1306, 29.0935, -55.9432, 47.5312), (-82.3103, 36.5616, -71.7635, 41.1778), (-78.3553, 38.3278, -75.7185, 39.4819).
  - At 1280 wide, whole-world bounds occur for zoom ≤ 1.32.
- The default deck `Viewport` (1x1, zoom 0) unprojects to `[0,0]`, so bounds are `Bounds(0,0,0,0)` through the normal path.
- Renderers with `Bounds.bounds(0,0,0,0,DEGREE)`:
  - `GridZones.getZones` returns 4 zones (30M, 30N, 31M, 31N).
  - MGRS GZD returns 16 lines / 4 labels / 4 polygons (labels `30M, 30N, 31M, 31N`). MGRS 100km, 10km and 1km return 0/0/0.
  - GARS 30min and 15min return 8/4/4. GARS 5min returns 8/4/4, but 8/0/0 at zoom 0.
  - No exception or warning.

## Q18
- Calls in `mgrs/renderer.ts` (imports `Grids, GridType, GridZones` from `@ngageoint/mgrs-js`):
  - `Grids.create()` (55).
  - `setLabelMinZoom(GZD,0)`, `(100KM,0)`, `(10KM,8)`, `(1KM,10)` (62-66).
  - `setLabelMaxZoom(10KM,20)`, `(1KM,20)` (65-67).
  - `enableLabeler(10KM)` and `(1KM)` (69-70).
  - `grids.getGrid(type)` (90).
  - `GridZones.getZones(bounds)` (97).
  - `grid.getLines(zoom, zone, bounds)` (105).
  - `grid.getLabels(zoom, zone, bounds)` (172).
- Library semantics (mgrs-js 1.0.0 source):
  - `Grids.create()` creates 7 grids (GZD, 100KM, 10KM, 1KM, 100M, 10M, 1M), each with a labeler, all `enabled` per `mgrs.json`, plus `ZoomGrids` for zoom 0..21.
  - `setLabelMin/MaxZoom` change only the labeler and clamp the opposite bound. An unknown type throws.
  - `enableLabeler` is `setEnabled(true)`.
  - `getGrid` returns `undefined` for an unknown type.
  - `GridZones.getZones(bounds)` returns `GridZone[]`. (-180,-80,180,84) gives 1197 zones, (0,0,0,0) gives 4, (170,10,190,20) gives 0, and (-200..200) throws `Illegal zone number`.
  - `getLines` returns `undefined` if `!tileBounds` or `!isLinesWithin(zoom)`. The line limits come from `mgrs.json`, and only `hundred_kilometer` sets one: `"lines": {"max_zoom": "8"}`.
  - `getLabels` returns `undefined` unless the labeler is enabled and `minZoom <= zoom <= maxZoom` (`maxZoom` null = unbounded).
  - `zoom` is a plain number compared with `>=`/`<=`. The repo passes `viewport.zoom` unmodified.
- Errors: `mgrs/renderer.ts:231-238` and `gars/renderer.ts:182-189` catch and call `logger.warn("Failed to render grid type …")`. They return what they have.
  - The logger is `createLoggerDomain('[CoordinateGrids]')`, a child of the toolkit logger with `level:'error'` (`src/shared/logger.ts:20-25`). In Node, `.warn` printed nothing and `.error` printed `ERROR [CoordinateGrids]`.
  - `viewport-utils.ts:93` has a silent catch. Nothing wraps `Grids.create()` or the setters.
- Observed `render()` over a 0.2° box:
  - 100KM gives 2/4/4 lines/labels/polygons for z2-8 and 0/0/0 for z9-20. At z9+, direct `getLabels` returned 4 labels, but `getLines` returned `undefined`, and the renderer `continue`s on that (`renderer.ts:107-109`).
  - GZD gives 4/1/1 at every zoom.
  - 10KM gives 18/0/0 for z2-7 and 18/16/16 for z8-20.
  - 1KM gives 920/0/0 for z2-9 and 920/504/504 for z10-20.

## Q19
- `gars/renderer.ts` calls: `Grids.create()` (58); label setters for THIRTY_MINUTE 0..20, FIFTEEN_MINUTE 0..20, FIVE_MINUTE 5..20, plus `enableLabeler` (65-75); `getGrid` (93); `getLines(zoom, bounds)` (99); `getLabels(zoom, bounds)` (126).
- `getLines` returns `undefined` only if `!isLinesWithin(zoom)`. `gars.json` has no `lines` section, so it is always within.
- `getLabels` returns `undefined` unless labeler-enabled and within its range, and otherwise returns every cell.
- Defaults after `Grids.create()`:
  - MGRS: GZD grid 0..∞, labeler 4..∞ enabled. 100KM grid 5..∞, `linesMax` 8, labeler 6..∞ enabled. 10KM grid 9..11, labeler 10..11, **disabled**. 1KM grid 12..14, labeler 13..14, **disabled**.
  - GARS: 20°, 10°, 5° and 1° grids use their own ranges (0-3, 4-5, 6, 7), not touched by the renderer. 30min grid 8..9, 15min 10..10, 5min 11..∞. The renderer sets labelers to 0..20, 0..20 and 5..20.
- `getLines` and `getLabels` never read a grid's own `enabled`, `minZoom` or `maxZoom` (only `BaseGrids.createZoomGridsFromZoom` and the enable/disable setters do, and the renderers never call them).
- The layer's `zoomRanges` decide whether the renderer is called. The renderer then computes labels regardless of `showLabels` and the layer's label range. GARS 30min `render()` returns 4 labels and 4 polygons at every zoom 2-20.
- Raw out-of-range returns (0.2° box):
  - MGRS GZD 4/1 at z0-22.
  - 100KM lines are `undefined` for z9-22 and labels are 4 at all zooms.
  - 10KM labels are `undefined` for z<8 and z>20.
  - 1KM labels are `undefined` for z<10 and z>20.
  - GARS 30min labels are 4 for z0-20 and `undefined` for z21-22.
  - GARS 15min labels are 9 for z0-20 and `undefined` for z21-22.
  - GARS 5min labels are `undefined` for z<5 and 16 for z5-20.
  - Neither library returns `[]` or throws.

## Q20
- mgrs-js 1.0.0, gars-js 1.0.0, grid-js 2.1.0, color-js 2.1.0, simple-features-js 1.1.0, tstl 2.5.16, lodash 4.18.1, sprintf-js 1.1.3, decimal-format 3.0.1, js_cols 1.0.1, timsort 0.3.0. `MT/node_modules/@ngageoint/*` are symlinks into `.pnpm`.
- `package.json` fields:
  - mgrs-js, gars-js, grid-js and color-js declare `main: dist/index.js` and `types`. They have no `module`, `exports`, `browser`, `type` or `sideEffects`.
  - simple-features-js additionally has `browser: dist/sf.min.js`.
  - decimal-format has `module: es/index.mjs` and `browser: dist/decimalFormat.min.js`.
  - tstl, lodash and sprintf-js have only `main`.
- The `dist` of the five `@ngageoint` packages is CommonJS (tsc output, `require()`, `exports`). It also `require()`s JSON.
- A grep of non-minified dist found no `process`, `Buffer`, `__dirname`, `fs` or `global.` in mgrs, gars, grid or color.
  - tstl's `global` use is inside functions (`utility/node.js`, `Global.js`, lazily called).
  - lodash's globals are `typeof`-guarded, and `require('util')` is in a try/catch.
  - sprintf-js assigns `window.sprintf` in a browser.
- `simple-features-js`'s `browser` entry `sf.min.js` is a UMD invoked with `self`. It contains `js_cols={global:this,...}`, an implicit global assignment. A bundle that includes it needs `self` and a pre-existing `js_cols` global (`ReferenceError: js_cols is not defined` otherwise). Storybook supplies `js_cols` via `previewHead` (`.storybook/assets/js_cols.min.js`).
- Plain Node `require` of mgrs-js took 55-63 ms the first time. An IIFE bundle in a `vm` context with no `process`, `global` or `Buffer` evaluated and ran `Grids.create()` fine.

## Q21
- Exactly one copy of each package resolves (`.pnpm` has one directory each). `MT/node_modules/@ngageoint/grid-js` and the grid-js copies linked by mgrs-js and gars-js all realpath to `@ngageoint+grid-js@2.1.0`.
- Declarations:
  - mgrs-js `dependencies` has `grid-js ^2.1.0`. gars-js `dependencies` has `grid-js ^2.0.0`.
  - `MT/package.json` has gars-js, grid-js and mgrs-js in `devDependencies` (31-33) and `optionalDependencies` (197-199), not `peerDependencies`.
- `instanceof` use across the three packages' dist: only `Bounds.js:545` (`other instanceof Bounds` in `equals`) and `Point.js:284` (`other instanceof Point`). mgrs-js and gars-js have none. They use duck-typed accessors (`bounds.toDegrees()`, `getMinLongitude()`).
- Observed in Node and in the Vite-optimized output: `zone.getBounds() instanceof Bounds` was true, with one shared grid-js chunk.

## Q22
- `createMGRSRenderer()` runs inside `mgrsDefinition` at `mgrs/definition.ts:99`. `createGARSRenderer()` runs at `gars/definition.ts:77`. Neither is wrapped in try/catch.
- `Grids.create()` builds 7 grids with labelers from the JSON properties (`lodash.get`) plus `ZoomGrids` 0..21. It uses no Node or browser API. First-call wall time is mgrs 2.3-2.7 ms and gars 0.8-0.9 ms. Importing the Vite-optimized dep files in Node ESM took about 20-23 ms for grid-js with shared chunks, 4.3-4.9 ms for mgrs-js and 1.4-1.6 ms for gars-js.
- mgrs-js module evaluation also builds all 60x20 `GridZones` and the `MGRSProperties` singleton.
- Importer chain: story → `…/fiber` → `./index` → `./definition` → `./renderer` → library and `../shared/utils` → `@/shared/logger` (`bootstrap` at `logger.ts:20`). `core/base-grid-layer.ts` imports `shared/viewport-utils`, which evaluates `EMPTY_BOUNDS = Bounds.bounds(0,0,0,0,DEGREE)` at load. `grid-layers/index.ts` re-exports both layers.
- If a module throws (observed in Node ESM): its importers never evaluate, re-imports re-throw the identical error, and the module is not re-evaluated. In a single-file bundle the whole file aborts. In the Vite dev server each module is separate. esbuild's `__commonJS` helper re-throws on the next call.
- Live in the browser (dev and static) the libraries evaluated without error.

## Q23
- Versions: vite 7.3.8, storybook 9.1.21, vitest 5.1.2.
- Repo config:
  - `vite.config.js` has only `optimizeDeps.esbuildOptions`. There is no `include`, `exclude`, `entries` or alias for `@ngageoint/*` or `@deckgl-fiber-renderer/*`.
  - The only mention in repo config is `MT/vitest.config.js:33`: `test.server.deps.inline: ['@deckgl-fiber-renderer']`.
  - Nothing inlines, excludes or aliases `@ngageoint/*`. Their tests mock the libraries instead.
- A fresh live dev run (cache in `/tmp`) auto-discovered and pre-bundled `@deckgl-fiber-renderer/dom`, `@ngageoint/{gars-js,grid-js,mgrs-js}` and `maplibre-gl`, plus `react-map-gl/maplibre`, `react`, `media-chrome/react` into `sb-vite/deps/*.js`.
  - The `@ngageoint` dependencies are CJS (`needsInterop: true`). `renderer.ts` is rewritten to `import __vite__cjsImport0__ngageoint_mgrsJs from ".../@ngageoint_mgrs-js.js"; const Grids = ...["Grids"]`.
  - `@deckgl-fiber-renderer/dom` is ESM (`needsInterop: false`). The `shared`, `types` and `reconciler` packages have no separate entries.
- A pre-existing optimizer cache under `MT/node_modules/.cache/storybook/.../sb-vite/deps/_metadata.json` (dated Dec 2) lists 122 deps, including the three `@ngageoint` packages and no `@deckgl-fiber-renderer/*`. Its `lockfileHash` differs from the one Vite 7.3.8 computes for the current tree.
- Live run, first load: one aborted request for an optimized chunk (`net::ERR_ABORTED`).

## Q24
- Class members: `BaseGridLayer` has `static override layerName`, `private eventBus = Broadcast.getInstance()` (L54), a constructor `validateDefinition(props.definition); super(props)`, and arrow properties `handleClick` (L313) and `handleHover` (L337). `MgrsLayer` and `GarsLayer` have only `static override layerName` and a constructor that calls `super({...})`.
- tsconfig: all presets target `es2022`, and none sets `useDefineForClassFields` (derived true). `tsconfig.dist.json` extends `library-isolated`.
- Storybook (Vite 7.3.8, esbuild 0.28.2):
  - `optimizeDeps.esbuildOptions` applies only to dependency pre-bundling.
  - Source files go through `vite:esbuild` with `target:'esnext'` and no `class-field` support entries.
  - For `src/**/*.ts` the per-file tsconfig is `tsconfig.dist.json` (target es2022).
  - Running Vite's `transformWithEsbuild` on the three classes keeps native fields: `static layerName = "…"; eventBus = Broadcast.getInstance(); handleClick = (info) => {…}`.
  - The Dec 5 `storybook-static` build is the same.
- Vitest 5.1.2: `esbuild.target ??= "node22"` (`vitest/dist/chunks/index.6pLw0FLK.js:2305-2311`). The repo sets no `esbuild.supported`. The map-toolkit config does not include `vite.config.js`, so its `optimizeDeps` is not used. Replicated transform output is native fields. I did not run Vitest.
- tsdown (rolldown 1.0.0-beta.57): target derives from `engines.node ">=22"` → `node22.0.0`. The `dist` output has native `static layerName`, `eventBus =`, `handleClick =`, `handleHover =`.
- deck.gl 9.2.11 `Layer` constructor order:
  1. `MgrsLayer` constructor runs, calling `super`.
  2. `BaseGridLayer`'s constructor calls `validateDefinition`, then `super(props)`.
  3. `Component` constructor: `createProps` (reads `component.constructor`, static `defaultProps` via `getOwnProperty`, and own `layerName`), then `this.id`.
  4. These reads happen during `super()`, before any `BaseGridLayer` instance field is initialised. They touch only statics, `this.constructor` and the props object.
  5. `eventBus`, `handleClick`, `handleHover` initialise after `super` returns.

## Q25
- `CompositeLayer._postUpdate` (`composite-layer.ts:252-273`) calls `renderLayers()` when `!subLayers || needsUpdate()`, then sets `sublayer.parent = this`. `Layer._update()` (`layer.ts:958-1017`) returns early if `!needsUpdate()`.
- `Layer.needsUpdate()` is `internalState.needsUpdate || hasUniformTransition() || shouldUpdateState(_getUpdateParams())`.
- `Deck._onRenderFrame` runs `_updateCanvasSize()` then `layerManager.updateLayers()` every frame (`deck.ts` ~1203-1209).
- `context.viewport`:
  - It starts as a 1x1 default viewport (`layer-manager.ts:97`).
  - `LayerManager.activateViewport` updates it. It is called from `Deck.setProps`, `_updateCanvasSize` and the draw and pick passes' `onViewportActive`.
  - During `_update`, `context.viewport = internalState.viewport || currentViewport`, i.e. the layer's last activated viewport.
  - `internalState.viewport` is set in `Layer.activateViewport` (L601-621).
- Change flags (`layer.ts` `setChangeFlags` L1116-1162): `viewportChanged` is set at `_initialize` and in `activateViewport` when the viewport is not `equals` the previous one. `Viewport.equals` requires equal width, height, `scale`, `projectionMatrix` and `viewMatrix`; a 0.001° pan changes it. `propsChanged`, `dataChanged`, `updateTriggersChanged` and `extensionsChanged` come from `_diffProps`. `propsChanged` compares all props except `data`, `updateTriggers`, `extensions` and `transitions`, and uses `!==` or `.equals()`. `stateChanged` is set by `setState`.
- `BaseGridLayer.shouldUpdateState` (`base-grid-layer.ts:97-103`) returns `viewportChanged || stateChanged || Boolean(propsChanged)`. Any viewport change from pan, zoom or resize makes `activateViewport` call `setNeedsUpdate()` for the composite. The next frame calls `renderLayers()` and rebuilds all sublayers for the new bounds, with no threshold or debounce. The draw that detects the change uses the previous sublayers, a one-frame lag.
- Hover `setState` also triggers regeneration.
- `MgrsLayer`/`GarsLayer` build a fresh `styleOverrides` object per instance, so a replacement instance matched by id sees `propsChanged` truthy.

## Q26
- Only leaf layers with `pickable` are picked (`deck-picker.ts`). The picked layer is never `BaseGridLayer` itself. `getLayerPickingInfo` (`pick-info.ts:171-196`) walks `layer.parent` upward, calling each layer's `getPickingInfo({info, mode, sourceLayer})`.
- For a grid polygon the chain is the `SolidPolygonLayer` (`…-polygons-<key>-fill`) or the stroke `PathLayer` (`…-stroke`), then `PolygonLayer`, then `BaseGridLayer`. Both `-fill` and `-stroke` inherit `pickable: true`. A transparent fill is still picked, because validity is the non-zero picking colour.
- `mode` values:
  - `'hover'` from `Deck._pickAndCallback` (once per animation frame after pointermove).
  - `'query'` as the default in `pickObject`/`pickObjects`/`pickMultipleObjects`. A click reuses the pointerdown pick (`_onPointerDown` → `_pick('pickObject')`, mode `'query'`) unless a layer is `pickable: '3d'`. No call passes `undefined`.
  - On leaving a layer, the previously picked layer is processed with `mode:'hover'`, `picked:false` and no `object`.
- `info` at `BaseGridLayer.getPickingInfo`: `picked` true; `object` is the `PolygonData` `{polygon, cellId, bounds}` (the `-stroke` row `{path, __source}` is unwrapped by `PolygonLayer`); `index`; `coordinate = pickedViewport.unproject([x - viewport.x, y - viewport.y])` (the pointer position, 2 elements unless `unproject3D`); `info.layer` is `BaseGridLayer`; `sourceLayer` is the direct child `PolygonLayer`.
- `BaseGridLayer` overrides only `getPickingInfo` (`base-grid-layer.ts:116-137`) and sets no `onHover`/`onClick` props. Hover calls `handleHover`. Query (or picked with no mode) calls `handleClick`. It always returns `info`.
- Click events therefore fire on the pointerdown pick, not on the click gesture.

## Q27
Props used by `renderLayers`:

| prop | PathLayer | PolygonLayer | TextLayer |
|---|---|---|---|
| `wrapLongitude` | boolean, default false | same (forwarded to `-fill`/`-stroke`) | same (not passed by BaseGridLayer) |
| `widthUnits` | `'meters'|'common'|'pixels'`, default `'meters'` | not defined (`lineWidthUnits`) | not defined (`sizeUnits`) |
| `getBackgroundColor` | no | no | Accessor<Color>, default `[255,255,255,255]` |
| `backgroundPadding` | no | no | `[n,n]` or `[n,n,n,n]`, default `[0,0,0,0]` |
| `getTextAnchor` | no | no | `'start'|'middle'|'end'`, default `'middle'` |
| `getAlignmentBaseline` | no | no | `'top'|'center'|'bottom'`, default `'center'` |
| `fontFamily` | no | no | string, default `'Monaco, monospace'` |
| `fontWeight` | no | no | string or number, default `'normal'` |
| `background` | no | no | boolean, default false |

- `TextLayer` default `characterSet` is ASCII 32-127 (96 chars). BaseGridLayer passes no `characterSet` or `fontSettings`, so `sdf:false`, `fontSize:64`, `buffer:4`.
- The atlas is drawn with a DOM canvas (1024 px wide, LRU cache of 3) using `ctx.fillText`.
- Missing characters log `Missing character: …`, advance 32 px and draw nothing.
- The computed label sets (`0123456789ABCDEFGHJKLMNPQRSTUVWXY`, e.g. `18S`, `199LQ26`) all fall within ASCII 32-127.

## Q28
- deck.gl: duplicate old ids log `Multiple old layers with same id`, and duplicate new ids log `Multiple new layers with same id` (`layer-manager.ts:260-267,310-315`). The second new layer is initialised fresh, and both layers exist. `getLayers({layerIds})` matches by id prefix.
- In interleaved mode `@deck.gl/mapbox` creates one MapLibre custom layer per top-level `layer.id`, or calls `setProps` on an existing one (`resolve-layers.ts:46-64`). So two top-level layers with the same id share one MapLibre custom layer.
- A missing `id` defaults to the class `layerName`. Observed: `mgrsLayer` → `"MGRSLayer"`, `garsLayer` → `"GarsLayer"`, `symbolLayer` → `"SymbolLayer"`, `textLayer` → `"textLayer"`.
- Sublayer ids are `${this.id}-polygons|labels|lines-${range.key}`. The parent `id` prefixes them. `range.key` is `gzd`, `100km`, `10km`, `1km` for MGRS and `30min`, `15min`, `5min` for GARS.
- Stories:
  - Decorator stories use the `MGRS_MAP_ID` uuid as the layer id, so sublayers are `<uuid>-lines-gzd` etc.
  - Interactive uses layer id `'mgrs-events'`, sublayers `mgrs-events-…`, and `MGRS_MAP_ID` only as map id and payload `mapId`.
  - `BaseMap` destructures its `id` away from `...rest`, so the map id is never a deck layer id.
  - Each story renders one grid layer per `BaseMap`.
- Live: no id collision. Root ids were the uuid or `mgrs-events` / `gars-events`.

## Q29
- `@accelint/bus` (`packages/bus/src/broadcast/index.ts`):
  - `Broadcast.getInstance(config?)` is a per-module-instance singleton (`instance ??= new Broadcast(config)`). Config is honoured only at first creation. No map-toolkit call passes a config.
  - Channel name: `DEFAULT_CONFIG.channelName = '@accelint/bus'`, via `new BroadcastChannel(name)`.
  - `emit` builds `message = {type, payload, source: this.id, target}`. The default target is `'self'`, so `postMessage` is skipped and the local `handleListeners(message)` runs synchronously with the same object by reference. No structured clone happens.
  - With `'all'`, `'others'` or a UUID target, `postMessage` structured-clones the payload.
  - `onMessage` and `handleListeners` match `data.type` exactly and drop messages whose `data.target` is another instance. There is no payload-level filtering, so `mapId` filtering is done in consumers.
- `useOn(type, cb)` (`react/index.ts:131-140`) holds `Broadcast.getInstance()` in a ref, uses `useEffectEvent(cb)`, and registers in `useEffect` with deps `[type]`.
- No map-toolkit code sets emit options, so grid events use `'self'`.
- `@/` maps only to `MT/src`. `@accelint/bus` and `@accelint/bus/react` resolve to the same `packages/bus/dist/broadcast/index.js`, so they share one `Broadcast.instance`. Nothing in `MT/src` or `.storybook` imports `@accelint/map-toolkit/...`.
- If two copies existed they would use the same channel name, but `'self'` events are never posted.
- Live: the story listener received the layer's events (see Q32).

## Q30
- `GridCellEvents = {hover: 'gridCell:hover', click: 'gridCell:click'}` (`core/types.ts:212-215`).
  - Hover payload: `{cellId, gridType, mapId, bounds?}` (181-190).
  - Click payload: `{cellId, gridType, coords: [number, number], mapId, bounds?}` (195-206).
  - Emitted shapes (`base-grid-layer.ts:322-328,347-352`): `gridType: this.props.definition.id`, `mapId: this.props.mapId ?? 'default'`, `bounds: info.object?.bounds`.
- Props (`types.ts`): `mapId?: string` ("Map instance identifier for event routing") and `enableInteractivity?: boolean` ("Whether grid cells respond to hover and click events"). There is no `enableEvents` prop.
- Strings in stories (all four exist):
  - `grid.hover.enter/exit` and `grid.click` in docblocks (`mgrs/layer.stories.tsx:135-136`, `gars/layer.stories.tsx:105-106`).
  - Log messages `gridcell:hover - "<cellId>"` and `gridcell:click - "<json>` (no closing quote) at mgrs 167/181 and gars 137/152.
  - Subscriptions use `GridCellEvents.hover|click`.
- `base-grid-layer.ts:46` docblock example uses `enableEvents: true, mapId: 'main-map'`. The `getPickingInfo` docblock (L109) says `enableInteractivity`.
- `mgrs-layer.docs.mdx:119` and `gars-layer.docs.mdx:114` say events emit when `enableInteractivity` is true (default false). They use `GridCellEvents.hover|click` identifiers and have no literal `gridcell:` / `grid.click` strings. Their quick-start snippets do not set `enableInteractivity`.
- Other occurrences:
  - The spec uses `gridCell:hover` and `gridCell:click`.
  - Integration test titles use `gridcell:click`, `grid.click`, `gridCell:hover`, and `enableEvents` ("disables events when enableEvents is false").

## Q31
- `getPickingInfo` (`base-grid-layer.ts:116-137`):
  - It returns `info` immediately if `!this.props.enableInteractivity`. Nothing is emitted and `setState` is not called.
  - `mode === 'hover'` calls `handleHover`.
  - `mode === 'query' || (info.picked && !mode)` calls `handleClick`.
  - It always returns `info` and never calls `super.getPickingInfo`.
- `handleHover` (337-356):
  - It returns early if `cellId === getHoveredCell()` (state or `''`).
  - It emits `GridCellEvents.hover` only if `cellId` is truthy.
  - It then always runs `setState({hoveredCell: cellId})`. It does not check `info.coordinate`, and there is no exit event.
  - When `info.object` is missing, `cellId` is `undefined` and `setState` still runs.
- `handleClick` (313-330):
  - It returns silently if `!(info.object && toLonLat(info.coordinate))`.
  - `toLonLat` returns `null` unless the first two entries are finite, and drops a trailing z (`shared/coordinates.ts:43-52`).
  - It emits `GridCellEvents.click` only if `cellId` is truthy.
  - `??` applies the `'default'` fallback only for `undefined` or `null`. An empty string stays `''`.
- The polygon sublayer exists only when `enableInteractivity !== false` (default false) and polygons exist.
- `mapId` in Interactive stories: `mapId={MGRS_MAP_ID}` (`mgrs/layer.stories.tsx:195`) and `mapId={GARS_MAP_ID}` (`gars/layer.stories.tsx:166`), so payload `mapId` equals the listener filter. `'default'` is not used.
- Default, CustomColor and CustomColors stories pass neither `mapId` nor `enableInteractivity`. Nothing is emitted and they register no listeners.
- Live (experiment, patched): mgrs hover logged `gridcell:hover - "UJ"` then `"UH"`. The click payload was `{cellId:"UH", gridType:"mgrs", coords:[-76.70731015625,38.650261968808074], mapId:<MGRS_MAP_ID>, bounds:{…}}`. For gars: hover `206LT` then `207LT`, click `cellId:"207LT"`, `gridType:"gars"`, `mapId:<GARS_MAP_ID>`.

## Q32
As-is (see the headline above): in all 6 grid stories (dev and static) the story function throws `ReferenceError: React is not defined`, so no `<mgrsLayer>` or `<garsLayer>` element is created. No grid is drawn, and the screenshot shows only the basemap (decorator stories). Interactive stories show the Storybook error display. Console output was limited to Vite and React DevTools info, WebGL `GPU stall due to ReadPixels` warnings and the error. No logger, deck.gl or MapLibre messages appeared.

Experiment (patched): React defined via a network patch, headless Chromium 1280x720. No console errors or warnings beyond the WebGL stall warnings. StrictMode was active (dev). The deck viewport was id `mapbox`, centre -77.0369/38.9072.

| Story | deck layers reported (id / props) | sublayer data lengths |
|---|---|---|
| MGRS Default z9 | root `<uuid>` `MgrsLayer`, layerName `MGRSLayer`, `showLabels:true`, `pickable:false`, no `enableInteractivity`/`mapId` | labels-gzd 1, lines-gzd 4, labels-100km 0, lines-100km 0, labels-10km 198, lines-10km 336 |
| MGRS CustomColor z5 | root `<uuid>` | labels-gzd 12, lines-gzd 48 |
| MGRS Interactive z7 | `mgrs-events`, `enableInteractivity:true`, `mapId=<uuid>` | polygons-gzd 4, labels-gzd 4, lines-gzd 16, polygons-100km 54, labels-100km 54, lines-100km 75 (polygon sublayers `pickable:true`) |
| GARS Default / CustomColors z7 | root `<uuid>` `GarsLayer` | labels-30min 128, lines-30min 256 |
| GARS Interactive z7 | `gars-events`, `enableInteractivity:true`, `mapId=<uuid>` | polygons-30min 128, labels-30min 128, lines-30min 256 |

- Each sublayer's `context.viewport` was zoom 9 (or the story zoom), 1280x720.
- The screenshot of MGRS Default shows 10km grid lines and labels drawn.
- The root layer's `lifecycle` was `"Matched. State transferred from previous layer"`.

## Q33
- `core/base-grid-layer.test.ts` instantiates `BaseGridLayer` with a mock `GridRenderer` and a mock `GridDefinition`. It sets `context` and `state` via `Object.defineProperty` with a hand-built partial viewport `{zoom, width:800, height:600, unproject}`. It uses the real `Broadcast` with `vi.spyOn(eventBus,'emit')`. It tests rendering, zoom filtering, label thresholds, `shouldUpdateState` flags and event emission via direct `getPickingInfo({info, mode})` calls.
- `shared/viewport-utils.test.ts` mocks `@ngageoint/grid-js` (`Bounds.bounds`, `Unit`) and uses fake viewports.
- `mgrs|gars/index.test.ts` mocks `../core/base-grid-layer` with `MockBaseGridLayer` and checks `layerName`, `definition` and style-override mapping.
- `mgrs|gars/renderer.test.ts` mocks `@ngageoint/mgrs-js` or `gars-js` (`Grids.create`, `GridZones.getZones`, `GridType`) with `vi.fn`s.
- `mgrs|gars/layer.integration.test.ts` use the real `MgrsLayer`/`GarsLayer`, definitions, renderers and libraries (no `vi.mock`). They set `layer.context = {viewport: createMockViewport(zoom)}` (an 800x600 linear-world `unproject` mock) and call `layer.renderLayers()` directly.
  - The "emits click/hover events" tests register a bus handler, then only assert the polygon sublayer's `pickable === true` and `onHover` defined. They never assert the handler was called.
- No test imports a grid `fiber.ts`, mounts `BaseMap`/`Deckgl`, renders a `<mgrsLayer>`/`<garsLayer>` element, uses a real deck.gl `Viewport`, runs the layer lifecycle (`_update`, `activateViewport`, picking), uses the story decorators, or runs in a browser bundle. The `BroadcastChannel` mock helper is not imported by these tests.

## Q34
- `MT/vitest.config.js` merges `@accelint/vitest-config/dom` with `mockPrettyTerminal` and sets `globals: true`, `setupFiles: './src/test/setup.ts'`, `environment: 'jsdom'`, and `server.deps.inline: ['@deckgl-fiber-renderer']`. Alias `@` → `./src`.
- `dom.js` is `no-dom.js` + `@vitejs/plugin-react`. `no-dom.js` sets `tsconfigPaths()`, `watch:false`, istanbul coverage (`enabled:true`, `clean:true`), `clearMocks`/`mockReset`/`restoreMocks: true`, `passWithNoTests`.
- `src/test/setup.ts`: jest-dom matchers, `globalThis.reportError = console.error`, and RTL `cleanup()` after each test.
- `tooling/vitest-config/mocks/broadcast-channel.ts` exports `mockBroadcastChannel`/`resetMockBroadcastChannel`. No map-toolkit test imports it.
- Root `vitest.config.ts` uses `projects: ['{apps,packages,tooling}/*/vitest.config.{js,ts}']`.
- Existing mounts: `deckgl/base-map/index.test.tsx` mounts `BaseMap`, but mocks `react-map-gl/maplibre` and `@deckgl-fiber-renderer/dom`. Mock `Deckgl` renders `<div data-testid='deckgl-mock'>` and `useDeckgl` returns `{_deck: fakeDeck}`. The comments say "without a real WebGL context". `measurement-tool.test.tsx` mocks `./fiber`.
- No test renders `<symbolLayer>` or any fiber element. No WebGL setup exists in jsdom tests, and the strategy is mocking.

## Q35
- `ci.yml` (`push: main` and PRs): install, `pre-build`, `build`, `typecheck`, `format:check`, `lint`, `lint:fs|deps|rac|package`, `typecheck:scripts`, `test`. It also runs a Node 22 test job. It does not build or run Storybook.
- `visual-regression.yml` triggers on PR paths `packages/design-toolkit/**`, `packages/design-foundation/**`, `apps/next/**` and itself. It runs `pnpm visual` in `apps/next` (`*.visual.tsx` under `src/features`, which cover design-toolkit components). `visual-regression-update.yml` is `workflow_dispatch` only (not allowed on `main`). `memlab.yml` has the same path filters.
- `map-toolkit` is covered by none of these workflows, and no `.visual.tsx` exists for it.
- `apps/next` has Playwright integration tests (`src/features/map/map.integration.ts`, `symbol-layer.integration.ts`; `pnpm test:integration`). No workflow runs them (grep). No grid-layer usage exists in `apps`.
- There are no `play` functions, no `@storybook/addon-vitest`, no `@storybook/test-runner`, and no `composeStories` use in `map-toolkit` or `design-toolkit`.

## Q36
- Installed Storybook packages: `storybook`, `@storybook/react`, `react-vite`, `builder-vite`, `addon-docs`, `addon-themes`, `csf-plugin`, `react-dom-shim`, `icons`, `global`, all 9.1.21. Only `addon-docs`, `addon-themes`, `builder-vite` and `react-vite` are linked in `MT/node_modules/@storybook`.
- Not installed: `@storybook/addon-vitest`, `@storybook/test-runner`, `@storybook/test`.
- Facilities in 9.1: `play` functions, portable stories (`composeStories`, `composeStory`, `setProjectAnnotations` are exported by `@storybook/react`; not found in `react-vite`'s `index.d.ts`), `addon-vitest`, and the test-runner.
- Compatibility (registry peers):
  - `@storybook/addon-vitest@9.1.21` peers `vitest ^3||^4`, `@vitest/browser ^3||^4`, `@vitest/browser-playwright ^4`, `@vitest/runner ^3||^4`. Installed vitest is 5.1.2, outside that range.
  - `@storybook/test-runner` latest 0.26.1 peers `storybook ^10…`; 0.23.0 peers `^8.2 || ^9 || ^9.1.0-0`.
  - `@storybook/react-vite@9.1.21` peers `vite ^5||^6||^7`, which Vite 7.3.8 satisfies.

## Q37
- Vitest 5 browser mode (vitest.dev guide): providers are Playwright (`@vitest/browser-playwright`), WebdriverIO and Preview (`@vitest/browser-preview`). A provider package is required. `test.browser` keys include `enabled`, `provider`, `instances` (at least one), `headless`, `ui`, `viewport` and `expect.toMatchScreenshot`.
- Installed: `@vitest/browser@5.1.2`, `@vitest/browser-playwright@5.1.2`, `playwright@1.66.0`, `playwright-core`, `@playwright/test@1.66.0`. No `webdriverio` and no `@vitest/browser-preview`.
- Only `apps/next/package.json` depends on them (`@vitest/browser ^5.1.2`, `@vitest/browser-playwright ^5.1.2`, `@playwright/test`, `vitest-browser-react`).
- The only browser-mode config is `apps/next/vitest.config.js`, project `visual`: `browser.enabled:true`, `playwright({launch:{headless:true}, context:{deviceScaleFactor:1}})`, `instances:[{browser:'chromium'}]`, `viewport 1280x720`, pixelmatch `toMatchScreenshot`, `include: ['src/features/**/*.visual.tsx']`. The `unit` project is jsdom.
- The root `vitest.config.ts` picks up `apps/next`'s config through its `projects` glob.
- `map-toolkit` has no browser config.
- This machine has Playwright browsers under `~/Library/Caches/ms-playwright` (chromium 1228/1248/1259, firefox, webkit).

## Q38
- `tsconfig.json` is solution-style (`files: []`, references to dist and dev).
- `tsconfig.dist.json` extends `library-isolated`, with `include: ["./src", "./.storybook/*.tsx", "./image.d.ts"]`. Its `exclude` has `node_modules`, `.storybook`, `**/*.stories.ts`, `**/*.stories.tsx`, `**/*.bench.ts`, `**/*.test.ts`, `**/*.test.tsx`, `**/*.test-d.ts` and `**/examples/**`. `jsx: react-jsx`, `paths @/*`.
- `tsconfig.dev.json` extends dist with `include` of tests, `src/test/**`, `.storybook/*.tsx`, `image.d.ts`, bench and `test-d`; `exclude: ["node_modules"]`; `noEmit`; `isolatedDeclarations: false`.
- `tsc --listFilesOnly` shows 0 `*.stories.tsx` files in both programs (dist 167 files, dev 71; `.storybook/*.tsx` only in dev).
- So `pnpm typecheck` (`tsc --noEmit -p tsconfig.dist.json`) and `pnpm typecheck:dev` (`-p tsconfig.dev.json`) do not typecheck story files. The JSX typing of `<mgrsLayer>` and `<garsLayer>` (declared in `fiber.ts`, which is in the dist program) is therefore not checked in the stories.
- Before `c0399af0`, `tsconfig.dist.json` included `./src` with no stories exclusion, so stories were in `pnpm typecheck` and resolved to `jsx: react-jsx` for Vite.
- `packages/map-toolkit/ARCHITECTURE.md` line 29 says `tsconfig.dist.json` covers "Source, stories and .storybook/*.tsx", and `openspec/config.yaml` calls `tsconfig.dev.json` "(tests/stories)". Neither matches the files.

## Q39
Commits touching grid-layers (non-merge):
- `bf43090f` (2026-03-31, "Feat/implement coordinate grids (#959)"): added all grid-layers files, the stories, the `sideEffects` and `exports` entries, `js_cols` `previewHead`, `.storybook` and tsdown changes.
- `61142a46` (2026-09-14, "chore: formatting"): grid-layers formatting.
- `f4dd7225` (2026-09-30, "chore: add check task to git hooks"): format-only across almost every grid-layers file (including stories) and `.storybook/main.ts` import order.
- `663abd1e` (2026-10-09, "Feat/bearing range (#1049)"): `base-grid-layer.ts` and its test (3D coordinates handling).
- `09a487ec` (2026-12-10, "fix: fix all docblocks"): `shared/viewport-utils.ts`.
- `c0399af0` (2026-12-12, "build: isolated declarations for map-toolkit"): `shared/constants.ts` and `shared/utils.ts`.
- `mgrs/types.ts` and `gars/types.ts` are unchanged since `bf43090f`.

Config files:
- `.storybook` (about 30 commits since 2025-09-26): `e5dd4e64` added it. `96c9a2ef`, `9bee353e`, `6640aba4`, `188ff81b`, `ea76d9ee` (Storybook 9.1.16), `9419d41e` (2026-02-20, StrictMode decorator), `bf43090f`, `f4dd7225`, among others.
- `vite.config.js`: `9bee353e` (2025-10-20), `6640aba4` (2025-10-22), `7539bbb0` (2025-11-13, "fix: add optimize deps to map-toolkit configs (#613)"; its changeset reads "update vite config in map-toolkit to re-enable base-map render in storybook preview"), `5a101abb` (2026-03-03, copyright year).
- `tsdown.config.ts`: `34c42a08` (2025-12-11, tsup → tsdown), `7c62ee38`, `a7d3a1ee`, `ba4ab0af`, `fb3fe97e`, `fd267767`, `5567348d`, `5a101abb`, `1b39e64d`, `7280c8e9`, `bf43090f`, `55541616`, `210f52d1`, `9b38ec22`, `fdea8e2d`.
- tsconfig files: `c073e7ee`, `56d5af89`, `9bee353e`, `6640aba4`, `998dee6d`, `7c62ee38`, `fd267767`, `e605e9eb` (2026-12-08, typecheck scripts, adds `typecheck` and `typecheck:dev`), `c0399af0`.
- `package.json`: about 80 commits including 29 version commits. `sideEffects` commits are listed in Q5.

`c0399af0` details:
- `constants.ts`: `export const DEFAULT_STYLES = {` became `export const DEFAULT_STYLES: {…explicit type…} = {`. The initializer is unchanged.
- `utils.ts`: `export const logger: ReturnType<typeof createLoggerDomain> = createLoggerDomain('[CoordinateGrids]');`.
- `tsconfig.dist.json`: extends `library` → `library-isolated`, and `exclude` gained `.storybook`, `**/*.stories.ts` and `**/*.stories.tsx`.
- `tsconfig.dev.json`: added `"isolatedDeclarations": false`.
- Runtime JS: transpiling the before and after `constants.ts` and `utils.ts` with typescript `transpileModule` and esbuild gave byte-identical output. The tsdown output for the package was not diffed. The tsconfig change does alter which tsconfig the Vite transform finds for story files (Q40).

## Q40
- `library-isolated.json` (7 lines) is `extends ./library.json` + `allowJs: false` + `isolatedDeclarations: true` (added in `aebc2393`, 2026-12-10). `library.json` already has `isolatedModules: true` (line 10), `verbatimModuleSyntax: true` (11) and `declaration: true` (18).
- `import type … from '../core/types.ts'` appears at `mgrs/types.ts:13` and `gars/types.ts:13` (both created in `bf43090f`).
  - `import type` is erased under tsc, esbuild and Vite's transform. `types.ts` transpiles to an empty module. `dist/.../types.d.ts` references `../core/types.js`.
  - `verbatimModuleSyntax` changes only non-`type` imports, and bare side-effect imports are never removed.
  - Plain `tsc` accepts the `.ts`-suffixed `import type` without `allowImportingTsExtensions`. A value import of `.ts` gives TS5097.
  - `isolatedDeclarations` affects only `.d.ts` generation (oxc path in `rolldown-plugin-dts`). esbuild output is identical with and without `isolatedModules`/`isolatedDeclarations`.
- Vite 7.3.8's `transformWithEsbuild` (`config.js:6061-6102`) copies only these tsconfig fields: `alwaysStrict`, `experimentalDecorators`, `importsNotUsedAsValues`, `jsx`, `jsxFactory`, `jsxFragmentFactory`, `jsxImportSource`, `preserveValueImports`, `target`, `useDefineForClassFields`, `verbatimModuleSyntax`.
  - If both `useDefineForClassFields` and `target` are unset, it sets `useDefineForClassFields=false` (line 6100).
  - The plugin's own target is `esnext`. tsconfig `target` only picks the class-field default.
  - The tsconfig is found by tsconfck 3.1.6.
- tsconfck results, run standalone:
  - `src/**/*.ts`, `src/decorators/deckgl.tsx` and `.storybook/preview.tsx` resolve to `tsconfig.dist.json` (`jsx: react-jsx`).
  - `*.test.ts` resolves to `tsconfig.dev.json`.
  - All 18 `*.stories.tsx` files and `.storybook/main.ts` resolve to the solution `tsconfig.json`, which has no `compilerOptions`.
- Vite dev transform of `layer.stories.tsx` gives classic JSX (`React.createElement`), while `src/decorators/deckgl.tsx` and `preview.tsx` give the automatic runtime (`jsxDEV`).
- A copy of the pre-`c0399af0` tsconfigs plus the story file resolved to `tsconfig.dist.json` (`react-jsx`).
- Rolldown (tsdown) reads `jsx`, `experimentalDecorators`, `emitDecoratorMetadata`, `verbatimModuleSyntax`, `useDefineForClassFields`, `paths` and `baseUrl` (per docs).

## Q41 — `openspec/specs/coordinate-grid-layers/spec.md` and `INDEX.md`
`openspec/specs/INDEX.md` row: `coordinate-grid-layers | Defines requirements for the coordinate grid layer system in @accelint/map-toolkit. Provides GARSLayer and MGRSLayer as standalone deck.gl layers built on a shared BaseGridLayer abstraction. Covers rendering, zoom configuration, styling, and event bus integration.` The Related and Last-touched columns are empty. No other capability in the index relates to grid layers or Storybook.

Spec requirements and scenarios (condensed, current):
1. **GARS zoom levels.** Three precision levels: 30-minute, 15-minute and 5-minute, each with configurable min and max zoom.
   - 30min: default minZoom 4, maxZoom 20, labelMinZoom 6.
   - 15min: 8, 18, 8.
   - 5min: 11, 20, 11.
   - Outside all ranges the layer renders no grid lines.
2. **MGRS zoom levels.** Four levels: GZD (3-20), 100km (5-20), 10km (8-20), 1km (11-20). Coarser levels remain visible at higher zoom.
   - At zoom 15, GZD, 100km, 10km and 1km are all rendered simultaneously.
   - Fine-to-coarse draw order: "GZD lines are drawn on top of 10km lines, and 10km lines are drawn on top of 1km lines".
3. **Labels.** Rendered when `showLabels` is true and zoom ≥ `labelMinZoom` (text at the cell centre). No labels when `showLabels` is false or zoom is below the threshold.
4. **Viewport bounds.** Geometry only for cells intersecting the viewport; pan and zoom recalculate bounds. "WHEN viewport bounds cannot be determined THEN renders no geometry and returns an empty layer array".
5. **GARS and MGRS library integration.** `Grids.create()` once in the factory (at definition creation time); `grids.getGrid(GridType)` per level. MGRS: the renderer calls `GridZones.getGridRange` with viewport bounds.
6. **Longitude wrapping.** MGRS sets `wrapLongitude` true on PathLayer. GARS does not (known limitation near the antimeridian).
7. **Custom zoom ranges.** The `zoomRanges` prop overrides defaults. "WHEN a zoom range has minZoom greater than maxZoom THEN throws a descriptive error at construction time (e.g. `Invalid zoom range for KILOMETER: minZoom (15) > maxZoom (10)`)". Labels are delayed when `labelMinZoom` is above `minZoom`.
8. **Per-grid style overrides.** `thirtyMinuteStyle`, `fifteenMinuteStyle`, `fiveMinuteStyle` for GARS and `gzdStyle`, `grid100kmStyle`, `grid10kmStyle`, `grid1kmStyle` for MGRS, merged partially.
9. **Colour formats.** RGB/RGBA arrays, hex, named.
10. **Label style.** `fontFamily`, `fontWeight`, `textAnchor`, `alignmentBaseline`, `backgroundColor`, `backgroundPadding`.
11. **Events.** `gridCell:hover` on entering a new cell (payload `cellId`, `gridType`, cell bounds, `mapId`; no duplicates while in the same cell). `gridCell:click` (`cellId`, `gridType`, geographic coordinates, cell bounds, `mapId`).
12. **Opt-out.** `enableInteractivity` false means no events and cells not pickable.
13. **React Fiber.** `<garsLayer />` and `<mgrsLayer />` are registerable via `fiber.ts`.
14. **Exports.** `GARSLayerProps`, `MGRSLayerProps`, `GridStyleConfig`, `GridZoomRange`, `GridCellEvents`, `GridCellHoverEvent`, `GridCellClickEvent`, `GridCellEvent`, `GARS_ZOOM_RANGES`, `MGRS_ZOOM_RANGES`, `garsDefinition`, `mgrsDefinition`.

Differences from the code today:
- **Draw order.** The spec says GZD on top. In code, ranges are pushed in `zoomRanges` array order (gzd, 100km, 10km, 1km) with `polygons → labels → lines` each (`base-grid-layer.ts:182-275`). Later layers are drawn on top, so 1km is last. Both docs repeat the "GZD lines render on top" claim.
- **Library call.** The spec says `GridZones.getGridRange`. The code calls `GridZones.getZones(bounds)` (`mgrs/renderer.ts:97`).
- **GARS label ranges.** `definition.ts` has `labelMaxZoom` 8 (30min) and 11 (15min). The spec lists only `labelMinZoom`. The code requires `zoom <= labelMaxZoom` for labels.
- **100km at zoom ≥ 9.** The spec says 100km renders at 5-20, and that all four levels render at zoom 15. mgrs-js gates 100km lines with `linesMaxZoom 8`, so the renderer returns 0 lines and 0 labels for zoom ≥ 9. This was observed live: MGRS Default z9 gave 100km sublayers with 0 items.
- **Invalid viewport.** The spec says `[]` when bounds cannot be determined. The code returns `[]` only when `context.viewport` is missing. A bounds failure gives `EMPTY_BOUNDS (0,0,0,0)` and the renderer still returns data. For example the MGRS renderer returns 4 GZD zones, 16 lines and 4 labels for `(0,0,0,0)`.
- **Zoom-range validation.** `validateDefinition` runs only on `props.definition`. The `zoomRanges` prop is not validated. The error message format also differs: `Grid definition '<id>': Invalid zoom range for '<key>' - minZoom (x) is greater than maxZoom (y)`.
- **`wrapLongitude`.** Applied from `definition.options.wrapLongitude` to both `PolygonLayer` and `PathLayer` (MGRS true, GARS false). The spec mentions only `PathLayer`.
- **Class names.** The spec says `GARSLayer`/`MGRSLayer`. The code exports `GarsLayer` and `MgrsLayer`. The props types `GARSLayerProps` and `MGRSLayerProps` match.
- Matching: default zoom thresholds, event names (`GridCellEvents`), opt-out, and the listed exports (all exported from `grid-layers/index.ts`).

## Q42 — `mgrs-layer.docs.mdx` and `gars-layer.docs.mdx`
- Import paths: `@accelint/map-toolkit/deckgl/base-map`, `.../grid-layers/{mgrs,gars}/fiber`, `.../grid-layers/{mgrs,gars}`, `.../grid-layers/{mgrs,gars}/definition` and `.../grid-layers` all exist as `exports` keys. This matches `package.json:92-105`.
- `id` and `mapId`: examples use `id="mgrs"` and `mapId={MAP_ID}` with `BaseMap id={MAP_ID}`. The props table says `mapId` defaults to `'default'`, which matches `?? 'default'`. `enableInteractivity` default false matches. The quick-start snippets do not set `enableInteractivity`.
- The docs have no default zoom or label range table. They say "Automatic zoom filtering" and "configurable zoom thresholds". The MGRS docs claim "Fine-to-coarse draw order: GZD lines render on top".
- The props tables list `id`, `mapId`, `showLabels`, `enableInteractivity`, `selectedCell`, `zoomRanges` and per-type style props, which match `types.ts:261-273`. The GARS `showLabels` row says "Render MGRS cell identifier labels". `backgroundPadding` says "paddingi".
- The docs say "An error is thrown at construction if `minZoom > maxZoom` for any range", but custom `zoomRanges` are not validated (Q41).
- Events: `GridCellEvents.hover|click` identifiers, `event.payload.mapId !== MAP_ID` filters, `enableInteractivity` as the trigger. No `enableEvents` appears in the docs.
- Dependencies: the docs label `@ngageoint/*` "Optional (peer)" and `@deck.gl/*` "Required". In `package.json` they are `optionalDependencies` (`@deck.gl/*`, `@ngageoint/*` `^1.0.0`/`^2.1.0`) and `devDependencies`. `peerDependencies` has only `@accelint/*`, `@types/geojson` and `react ^19`.
- Link target: both pages link `@ngageoint/grid-js` to `https://www.npmjs.com/package/@ngageoint/gars-js`.

## Q43
- `apps/docs/content/docs/toolkits/map-toolkit/deckgl/index.mdx` links in its Grid Layers table: `./grid-layers/index.mdx`, `./grid-layers/gars.mdx`, `./grid-layers/mgrs.mdx`. It also links `./symbol-layer.mdx`, `./shapes/*.mdx`, `./extensions/*.mdx` and `./widgets/index.mdx`.
- `meta.json` pages: `["index","base-map","measurement-layer","saved-viewports","..."]`.
- The directory contains only `base-map.mdx`, `index.mdx`, `measurement-layer.mdx`, `meta.json` and `saved-viewports.mdx`. The linked grid pages and the `grid-layers/` directory do not exist, and neither do the symbol, shapes, extensions and widgets targets.
- `apps/docs/.index.json` (generated 2026-12-10) has 3 map-toolkit deckgl entries (`base-map/index.tsx`, `deckgl/index.ts`, `measurement-layer/index.ts`) and none for grid layers, aside from unrelated geo MGRS parser entries.
- Rules: root `AGENTS.md` says to check `apps/docs/.index.json` before creating or moving docs and not to create parallel documentation trees. It says to use `accelint-api-docs` for API docs. `.agents/skills/accelint-api-docs/SKILL.md` maps `map-toolkit` to `toolkits/`, uses `apps/docs/content/docs/{section}/` when entries exist there, and uses flat `.mdx` for single pages with folders only for 2+ pages. The grid-layer docs currently live as Storybook MDX at `MT/src/deckgl/grid-layers/{mgrs,gars}/*.docs.mdx`.

## Q44
- `.changeset/config.json`: `changelog: "@changesets/cli/changelog"`, `access: "public"`, `baseBranch: "main"`, `updateInternalDependencies: "patch"`, `commit: false`.
- The existing `.changeset/cozy-badgers-relax.md` is frontmatter `"@accelint/vitest-config": minor` plus a one-line summary.
- `documentation/workflows.md`: a changeset is required if changes are made to `src/*` files or "config" for artifact output (`pnpm changeset`). Semver: major = breaking, minor = feature, patch = backward-compatible bug fix.
- `AGENTS.md`: source changes need a changeset. "Docs-only, tests-only, Storybook-only, and comment-only changes do not need one." `openspec/config.yaml` says "docs/tests/storybook-only changes need none".
- Prior `@accelint/map-toolkit` fixes in `CHANGELOG.md` are `### Patch Changes` entries:
  - `7539bbb` (an early 0.x patch): "update vite config in map-toolkit to re-enable base-map render in storybook preview".
  - `cfa97a6` (6.1.1): "Fixes a `BaseMap` type error when building against react-map-gl 8.1.3 or later…".
  - `4d05a1d`, `ab93ee0` (6.1.0 patches).
- Shipped source:
  - `package.json` `files` is `./dist/**`, `catalog-info.yaml`, `CHANGELOG.md`, `package.json`, `README.md`.
  - tsdown `entry` is `src/**/*.{ts,tsx}` minus tests, stories, `.d`, `test-d`, bench, `src/test`, `src/decorators`, `__fixtures__`, shape internals, coffin-corner fiber and `src/shared/logger.ts` (still emitted when imported).
  - So stories, `.storybook`, `vite.config.js`, tsconfig and tests are not part of `dist`.

## Q45
- Root `AGENTS.md` gate order: `pnpm run build`, `typecheck`, `test`, `lint`, `format`. CI also runs `pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package` and `typecheck:scripts`. `pnpm run build` is not a type gate (tsdown strips types). In design-toolkit and map-toolkit, `pnpm typecheck` checks shipped source (`tsconfig.dist.json`) and `pnpm typecheck:dev` is advisory for tests and Storybook. For bug fixes, reproduce with a failing test first. Use QRSPI/OpenSpec for non-trivial changes. A changeset is required when source changed.
- `packages/map-toolkit/AGENTS.md`: read `ARCHITECTURE.md`, `README.md` and local stories or docs before changing visible behavior; preserve the subpath-first API, per-map state and serialized payload patterns; "update stories, tests, and docs when UI behavior changes"; profile rendering-heavy changes.
- `ARCHITECTURE.md` §8: tests use Vitest and jsdom. `lines 29-30` describe the tsconfig files (Q38).
- `.github/PULL_REQUEST_TEMPLATE.md`: checklist includes linked issue, conventional commit, unit tests and storybook, visual regression tests, documentation, test instructions, changeset, breaking-change disclosure, and an `ai`/`human` label.
- `openspec/config.yaml` rules:
  - Tests: AAA, real implementation over mocks, co-located `*.test.ts(x)`, explicit vitest imports, strict matchers ("never toBeTruthy/toBeDefined"), max 2 describe levels. Verification is the full gate, and `tsconfig.dev.json` is used for direct `tsc` on tests.
  - Design: component designs must state which Storybook stories demonstrate the change, and map-toolkit hot paths need a performance section.
  - Tasks: end with the verification gate and a changeset if source changed.
- `.ls-lint.yml`: kebab-case for `.ts`, `.tsx`, `.js`, `.mjs`, `.dir` and `.md`. `.storybook` and `storybook-static` are ignored.
- `pnpm run build` (`turbo run build` → map-toolkit `pnpm tsdown`) neither builds nor validates Storybook output. No script, turbo task or workflow in the gate runs `storybook build` or any story. Therefore a story runtime failure is not exercised by the gate. The tests (Q33-34) and the typecheck (Q38) also do not cover stories.

## sem impact (`sem impact <entity> --file <path>`)
- `BaseGridLayer` (`base-grid-layer.ts:51-357`):
  - Depends on `Broadcast.getInstance` (`packages/bus`), `getHoveredCell`, `BaseGridLayerProps` and `toLonLat`.
  - Depended on by `MgrsLayer`, `GarsLayer` and the `base-grid-layer.test.ts` tests.
  - 61 entities are transitively affected at depth 2 (32 direct dependents).
- `MgrsLayer` (`mgrs/index.ts:40-55`):
  - Depends on `BaseGridLayer`.
  - Dependents: the `grid-layers/index.ts` export, `index.test.ts` and `layer.integration.test.ts` tests.
  - 15 entities are affected (14 tests).
- `GarsLayer` (`gars/index.ts:39-53`): depends on `BaseGridLayer`. 13 entities are affected (12 tests).
- `getViewportBounds` (`viewport-utils.ts:36-96`):
  - Depends on `EMPTY_BOUNDS`.
  - Dependents: `renderLayers` and 8 tests.
  - 9 entities are affected.
- `createMGRSRenderer` (`mgrs/renderer.ts:54-241`):
  - Depends on the core types and `mapToLibraryGridType`.
  - Dependents: `mgrsDefinition` (`definition.ts:73`) and the renderer tests.
  - 22 entities are transitively affected.
- `createGARSRenderer` (`gars/renderer.ts:57-192`):
  - Dependents: `garsDefinition` (`definition.ts:56`) and the renderer tests.
  - 12 entities are transitively affected (via `garsDefinition` to `GarsLayer`, `GARS_GRID_TYPES`, `GARS_ZOOM_RANGES`, `garsDefinition` exports).
- `withDeckGL` (`decorators/deckgl.tsx:89-103`):
  - Depends on `BaseMap`, `STORYBOOK_MAP_ID`, `DEFAULT_VIEW_STATE`.
  - Dependents: grid Default/CustomColor(s) stories in both files, `SymbolLayer`, and the text-layer `meta`.
  - 6 dependents.

## Unverified items
- Browser behaviour was verified in headless Chromium with SwiftShader, not a GPU browser.
- Rolldown's own `sideEffects` handling was not measured.
- Vitest was not run.
- The `dist` was not rebuilt, so "unchanged runtime JS after `c0399af0`" is verified only for `constants.ts` and `utils.ts`.
- As-is, why the `_deck` property was absent from the overlay after the story error was not established.

<!-- qrspi:complete -->
