Snapshot: 2026-12-17T15:11:21Z @ 1a4ad504

# Research Questions

1. In `packages/map-toolkit/src/deckgl/grid-layers/mgrs/fiber.ts` and `gars/fiber.ts`, what objects do the `extend()` calls from `@deckgl-fiber-renderer/dom` register? What keys do they use, and how do those keys relate to the `mgrsLayer` and `garsLayer` entries in each file's global `React.JSX.IntrinsicElements` augmentation?

2. In the installed `@deckgl-fiber-renderer/reconciler` and `@deckgl-fiber-renderer/shared` (v1.4.0 in the pnpm store), how does the host config resolve a JSX element type string to a class in the catalogue? What does `toPascal` return for `mgrsLayer`, `garsLayer`, `symbolLayer` and `textLayer`? What happens when a type has no catalogue entry?

3. In the same reconciler, when does it call `createInstance` and `cloneInstance` for a layer element, and what do those calls do with the props? When a React parent re-renders with changed props, is a new deck.gl layer instance constructed or is the existing one updated? What happens to instance fields and `state` on a layer that was already constructed?

4. In `packages/map-toolkit/src`, how do the other fiber registration modules (`symbol-layer/fiber.ts`, `text-layer/fiber.ts`, `measurement-layer/fiber.ts`, the three `shapes/*/fiber.ts` files and `extensions/coffin-corner/fiber.ts`) register their classes and declare JSX types? How do their classes' `static layerName` values compare with the registered key names? For the grid layers, `MgrsLayer.layerName` is `'MGRSLayer'` and `GarsLayer.layerName` is `'GarsLayer'`. What does deck.gl 9.2 use `layerName` for?

5. In `packages/map-toolkit/package.json`, which paths does the `sideEffects` array list for `src` and for `dist`? Which fiber modules appear under `src` but not under `dist`, and the reverse? Which fiber modules does the `exports` map expose? What does git history show about when each `sideEffects` entry was added?

6. Does Vite (the installed version, in both Storybook dev-server and production build modes) read the `sideEffects` field of the nearest `package.json` for modules inside the package being built? Does that field affect a bare `import '@/deckgl/grid-layers/mgrs/fiber'` that is resolved through the `@` alias? Does it affect a bare import of `@accelint/map-toolkit/deckgl/grid-layers/mgrs/fiber` resolved through the `exports` map?

7. In `packages/map-toolkit/tsdown.config.ts`, how do the `entry` globs, `unbundle`, `treeshake`, `external` and `tsconfig` options apply to the grid-layers files? Does each `packages/map-toolkit/dist/deckgl/grid-layers/{mgrs,gars}/fiber.js` keep its top-level `extend(...)` call? Does the built `dist/deckgl/grid-layers/shared/constants.js` differ at runtime from the source?

8. In `packages/map-toolkit/src/deckgl/grid-layers/mgrs/layer.stories.tsx` and `gars/layer.stories.tsx`, what are all the exported stories? For each, what are the decorators, `args`, `argTypes`, `render` function, the props passed to `<mgrsLayer>` or `<garsLayer>` (`id`, `mapId`, `enableInteractivity`, `zoomRanges`, style props), and the initial zoom?

9. What does `withDeckGL` in `packages/map-toolkit/src/decorators/deckgl.tsx` render? What are the BaseMap `id`, `className`, `initialViewState` merge with `DEFAULT_VIEW_STATE`, and children? How does that differ from the `Interactive` stories, which render their own `BaseMap` with their own `uuid()` map id?

10. Across `packages/map-toolkit/src`, which stories use `withDeckGL`, and how do they declare their layers (ids, `mapId` props, children of the decorator's `BaseMap`)? How does that compare with the grid-layer stories, where the module-level `uuid()` constant named `MGRS_MAP_ID` or `GARS_MAP_ID` is passed as the layer `id` in some stories and as `mapId` in others?

11. In `packages/map-toolkit/src/deckgl/base-map/index.tsx` and `provider.tsx`, how does `BaseMap` pass its children to the `Deckgl` component from `@deckgl-fiber-renderer/dom`? How is the MapLibre basemap composed with the deck.gl canvas (`useControl`, interleaved or overlaid)? What does `MapProvider`/`MapContext` expose to children? Does anything in `BaseMap` or the fiber renderer inject a map id into child layers?

12. In `BaseMap`, how do the `initialViewState`, `onViewStateChange`, camera store, viewport store and `MapEvents` components determine the viewport (zoom, width, height) that deck.gl passes to layers? How are `onClick`, `onHover`, `getCursor` and `PICKING_RADIUS` configured on the `Deckgl` component?

13. In `packages/map-toolkit/.storybook` (`main.ts`, `preview.tsx`, `index.css`, `manager.ts`) and `packages/map-toolkit/vite.config.js`, how does the Storybook Vite build get its configuration? Which of these files does the Storybook builder load? What are the stories glob, addons, `viteFinal` alias, `staticDirs`, `previewHead` script, global decorators (including `StrictMode` in development) and `parameters.layout`? Is `optimizeDeps` configured for Storybook?

14. What does `packages/map-toolkit/storybook-static/index.json` list for the grid-layer stories, and when was `storybook-static` last built? Is `storybook-static` ignored by git? Do `build-storybook` and `preview` in `packages/map-toolkit/package.json` run the same Vite pipeline?

15. In `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts`, trace `renderLayers` step by step. Which conditions return an empty array or skip a zoom range? In what order are the polygon, label and path sublayers pushed for each range, and what ids do they get?

16. At the initial zoom of each story, which entries of `MGRS_ZOOM_RANGES` and `GARS_ZOOM_RANGES` are active, and which have labels active? The initial zooms are: MGRS Default 9, MGRS CustomColor 5 (with a one-item custom `zoomRanges`), MGRS Interactive 7, GARS Default 7, GARS CustomColors 7 and GARS Interactive 7. What do `labelMinZoom` and `labelMaxZoom` do for each range?

17. In `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts`, what does `getViewportBounds` return for the pixel sizes and zoom levels the stories use? When does it return the whole-world bounds, when `EMPTY_BOUNDS`, and when does it clamp? What do `createMGRSRenderer()` and `createGARSRenderer()` return when passed `Bounds.bounds(0, 0, 0, 0, Unit.DEGREE)`?

18. In `packages/map-toolkit/src/deckgl/grid-layers/mgrs/renderer.ts`, which calls does the renderer make into `@ngageoint/mgrs-js` (`Grids.create`, `setLabelMinZoom`, `setLabelMaxZoom`, `enableLabeler`, `getGrid`, `GridZones.getZones`, `grid.getLines`, `grid.getLabels`)? What are the documented or actual parameter and return semantics of each, including the `zoom` argument? Where does the code catch and log errors (what level and domain)?

19. In `packages/map-toolkit/src/deckgl/grid-layers/gars/renderer.ts`, which calls does the renderer make into `@ngageoint/gars-js`, and what are their semantics? How do the library's own per-grid zoom ranges and enabled flags (defaults after `Grids.create()`) interact with the layer's `zoomRanges`? What do `getLines` and `getLabels` return when the passed zoom is outside the library's configured range for a grid type, for both mgrs-js and gars-js?

20. How are `@ngageoint/mgrs-js`, `@ngageoint/gars-js` and `@ngageoint/grid-js` packaged in `node_modules/.pnpm`? Which fields do their `package.json` files declare (`main`, `module`, `exports`, `browser`, `type`, `sideEffects`)? Which module format is their `dist` (CommonJS or ES modules)? Do their transitive dependencies (`tstl`, `lodash`, `sprintf-js`, `decimal-format`, `simple-features-js`, `color-js`) use Node-only globals or APIs at module-evaluation time?

21. How many distinct copies of `@ngageoint/grid-js` resolve for `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` (which constructs `Bounds` and `Unit`), for `@ngageoint/mgrs-js` and for `@ngageoint/gars-js`? Do the libraries rely on `instanceof` checks or class identity for the `Bounds` objects they receive?

22. `createMGRSRenderer()` and `createGARSRenderer()` are called when `mgrs/definition.ts` and `gars/definition.ts` are evaluated, because the definitions call them at module top level. What work does `Grids.create()` do at that point in each library (cost, side effects, dependencies on browser or Node APIs)? What happens to a module's importers if it throws?

23. How does Vite's dependency pre-bundling (`optimizeDeps`) treat `@ngageoint/*` and the `@deckgl-fiber-renderer/*` packages in a Storybook dev-server session for `packages/map-toolkit`? Are they auto-discovered, and is CommonJS-to-ESM interop applied? Is there anything in the repo that includes, excludes or aliases them, for Storybook or for Vitest (`server.deps.inline`)?

24. How are class fields, arrow-function class properties and `static override` members in `BaseGridLayer` (`eventBus`, `handleClick`, `handleHover`, `layerName`), `MgrsLayer` and `GarsLayer` transpiled in each of Storybook's Vite pipeline, Vitest and tsdown? Which `target`, `useDefineForClassFields` and `esbuild.supported` (`class-field`, `class-static-field`) settings apply to each? When does deck.gl 9.2's `Layer` constructor read `defaultProps`, `props` and `this.constructor` relative to subclass field initialisation?

25. In `@deck.gl/core` 9.2.x, what are the lifecycle and trigger rules for `CompositeLayer.renderLayers`? When is `this.context.viewport` populated? How do `changeFlags.viewportChanged`, `propsChanged`, `stateChanged` and `dataChanged` get computed? What does overriding `shouldUpdateState` the way `BaseGridLayer` does mean for when sublayers are regenerated on pan or zoom?

26. In `@deck.gl/core` 9.2.x, how does `getPickingInfo` get invoked on a `CompositeLayer` for hover and click picks? Which `mode` values does it receive? What do `info.picked`, `info.object`, `info.coordinate` and `info.sourceLayer` contain when a sublayer `PolygonLayer` is picked? In which circumstances does a pick of a composite layer's sublayer reach the parent's `getPickingInfo`?

27. In the installed `@deck.gl/layers` 9.2.x, which of the props used in `renderLayers` (`wrapLongitude` on PathLayer and PolygonLayer, `widthUnits`, `getBackgroundColor`, `backgroundPadding`, `getTextAnchor`, `getAlignmentBaseline`, `fontFamily`, `fontWeight`, `background`) exist on `PathLayer`, `PolygonLayer` and `TextLayer`, and what value types and defaults do they accept? What does `TextLayer` require from the font atlas and character set to draw labels such as `006AG39` or MGRS identifiers?

28. How does deck.gl 9.2 treat two layers with the same `id` in one `Deck`? How does it assign a default `id` when the prop is missing? How do `id`, `layerName` and the `this.id` prefix in `BaseGridLayer`'s sublayer ids interact with the `id={MGRS_MAP_ID}` and `id='mgrs-events'` values the stories pass?

29. How does `@accelint/bus` (`Broadcast.getInstance`, `emit`, `on`, and the `useOn` hook in `@accelint/bus/react`) deliver events within a single browser page? What are the channel naming, payload serialisation (structured clone) and listener-filtering rules? Do module instances loaded through the `@/` source alias and through `dist` share a channel?

30. What event type strings and payload shapes does the grid layer code emit (`GridCellEvents` in `grid-layers/core/types.ts`, `GridCellHoverEvent`, `GridCellClickEvent`)? What strings appear in the story docblocks (`grid.hover.enter/exit`, `grid.click`) and the story event-log messages (`gridcell:hover`, `gridcell:click`)? What do the two `*-layer.docs.mdx` files and `base-grid-layer.ts` docblocks say about event names and the interactivity prop (`enableEvents` versus `enableInteractivity`)?

31. In `BaseGridLayer.handleHover`, `handleClick` and `getPickingInfo`, what exact conditions cause an event to be emitted or skipped? These include `enableInteractivity`, `info.object`, `toLonLat(info.coordinate)`, hover deduplication via `state.hoveredCell`, and the `mapId ?? 'default'` fallback. What `mapId` do the `Interactive` stories receive in event payloads, compared with the `MGRS_MAP_ID` and `GARS_MAP_ID` values their listeners filter on?

32. When the Default and Interactive stories are loaded in a running Storybook for `packages/map-toolkit`, what is printed to the browser console (errors, warnings, logs), including output from `@accelint/logger`, from the `[CoordinateGrids]` logger domain in `grid-layers/shared/utils.ts` and `shared/logger.ts`, from deck.gl, MapLibre and the fiber renderer? Which layers does the deck.gl instance report, with which ids and props, and what do the `renderLayers` return values look like at the initial viewport?

33. In `packages/map-toolkit`, what do the existing tests under `src/deckgl/grid-layers` cover? These are `core/base-grid-layer.test.ts`, `shared/viewport-utils.test.ts` and the `index.test.ts`, `renderer.test.ts` and `layer.integration.test.ts` files in `mgrs` and `gars`. Which objects do they instantiate, what do they mock (viewport shape, libraries, bus), and which steps of the story mounting path do they not exercise? Those steps are fiber registration, JSX type resolution, the `BaseMap`/`Deckgl` mount, a real deck.gl viewport and the library behavior in a browser bundle.

34. What are the Vitest settings for `packages/map-toolkit` in `vitest.config.js`, `tooling/vitest-config/dom.js` and `src/test/setup.ts` (environment, globals, `server.deps.inline`, mocks in `tooling/vitest-config/mocks`)? Do any existing tests in the package mount `BaseMap` or render fiber elements (such as `<symbolLayer>`), and how do they handle WebGL absence in jsdom?

35. Does the repo currently have any mechanism that runs or screenshots Storybook stories automatically? Look at `.github/workflows/ci.yml`, `visual-regression.yml` and `visual-regression-update.yml` (including their `paths` filters), `apps/next` Playwright and Vitest visual tests, any `play` functions, and any Storybook test-runner or `@storybook/addon-vitest` use in `packages/map-toolkit` or `packages/design-toolkit`. Which of these cover `map-toolkit`?

36. Which Storybook version is installed for `packages/map-toolkit`? What facilities does it provide for running stories outside the interactive UI (`play` functions, portable stories via `composeStories`, `@storybook/addon-vitest`, the test-runner)? Which of those packages are installed in the workspace and compatible with `@storybook/react-vite` and Vitest 5?

37. What does Vitest 5 provide for browser-mode testing (providers, required packages, configuration keys such as `test.browser`)? Are `@vitest/browser`, Playwright or `webdriverio` installed anywhere in the workspace, and which project (if any) configures them (`vitest.config.ts` at root, `apps/next/vitest.config.js`)?

38. Which tsconfig files include or exclude `*.stories.tsx` files in `packages/map-toolkit` (`tsconfig.json`, `tsconfig.dist.json`, `tsconfig.dev.json`)? Which commands typecheck the story files, including the JSX typing of `<mgrsLayer>` and `<garsLayer>`? What do `pnpm typecheck` and `pnpm typecheck:dev` currently check in this package?

39. Which commits modified files under `packages/map-toolkit/src/deckgl/grid-layers` (including stories, fiber modules and docs), and which modified `packages/map-toolkit/package.json`, `.storybook`, `vite.config.js`, `tsdown.config.ts` or the tsconfig files? For commit `c0399af0` (`build: isolated declarations for map-toolkit`), what changed in `grid-layers/shared/constants.ts`, `grid-layers/shared/utils.ts`, `tsconfig.dist.json` and `tsconfig.dev.json`? Does any of it alter emitted runtime JavaScript?

40. What does the `@accelint/typescript-config/tsc/dom/library-isolated` preset add over `library`? How do `isolatedDeclarations`, `verbatimModuleSyntax` and `isolatedModules` affect the TypeScript emit or the Vite and esbuild transforms of `import type` statements, such as the `.ts`-suffixed type imports in `mgrs/types.ts` and `gars/types.ts`?

41. What do `openspec/specs/coordinate-grid-layers/spec.md` and `openspec/specs/INDEX.md` say about the grid layers (zoom thresholds, label thresholds, draw order, wrap behavior, the library calls `GridZones.getGridRange` versus the code's `GridZones.getZones`)? Which of those statements differ from `definition.ts`, `base-grid-layer.ts` and the renderers today (for example `labelMaxZoom` values on GARS ranges and the order sublayers are pushed relative to the documented fine-to-coarse draw order)?

42. What do `mgrs-layer.docs.mdx` and `gars-layer.docs.mdx` state about import paths for the fiber modules, `id` and `mapId` usage, default zoom ranges and label ranges, props tables, event names and dependencies (peer versus optional, `@ngageoint/grid-js` link targets)? Which of those statements match `package.json` `exports`/`optionalDependencies`, `types.ts` and `definition.ts`?

43. In `apps/docs`, which grid-layer pages does `content/docs/toolkits/map-toolkit/deckgl/index.mdx` and `meta.json` link to? Which of those files exist under `apps/docs/content/docs/toolkits/map-toolkit/deckgl`? What does `apps/docs/.index.json` record for them, and what do the repo's documentation rules (`AGENTS.md`, `accelint-api-docs`, `apps/docs/.index.json` conventions) say about where grid-layer docs live?

44. How are changesets authored in this repo (`.changeset/config.json`, existing `.changeset/*.md`, `documentation/workflows.md`)? What bump types and wording do prior `@accelint/map-toolkit` fixes in `packages/map-toolkit/CHANGELOG.md` use? Which files or change categories count as shipped source (for example `src/**` excluding `*.stories.tsx` and `*.test.ts`) according to `tsdown.config.ts` and `package.json` `files`?

45. What do the repo's verification and review conventions require for `packages/map-toolkit` changes (root `AGENTS.md`, `packages/map-toolkit/AGENTS.md`, `packages/map-toolkit/ARCHITECTURE.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `openspec/config.yaml` rules, `.ls-lint.yml` file naming)? Which commands make up the gate (`build`, `typecheck`, `test`, `lint`, `format`, and the `lint:*` extras), and what do those commands actually check for the stories (for instance, whether `pnpm run build` produces or validates Storybook output)?

<!-- qrspi:complete -->
