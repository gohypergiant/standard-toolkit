Snapshot: 2026-12-21T20:20:13Z @ a014048a

# Research Questions

- In `EPISTEMIC-MAP.md`, `documentation/adrs/`, `tickets/`, and related OpenSpec artifacts, what in-app measurements, evidence locations, dates, tool versions, and owner decisions are recorded for the `ViewportSize` readout and `PROJECT-001`?
- In `packages/map-toolkit/src/deckgl/base-map/index.tsx`, how are `MapEvents.viewport` payloads produced, and which view-state and viewport fields supply their zoom, bounds, width, and height values?
- In `packages/map-toolkit/src/viewport/store.ts` and `packages/map-toolkit/src/viewport/viewport-size.tsx`, how does a viewport event update per-map state and cause `ViewportSize` to calculate its displayed string?
- In `packages/map-toolkit/src/viewport/utils.ts`, what constants, inputs, validation paths, latitude selection, projection calculation, rounding, and formatting behavior does `getViewportSize` use today?
- In `packages/constants/src/units/`, what distance-unit symbols, conversion factors, and rounding or formatting conventions are available to `getViewportSize`?
- In `packages/map-toolkit/src/viewport/index.tsx` and `packages/map-toolkit/package.json`, which viewport modules are public subpath exports, and what published API constraints apply to adding imports or exports in this area?
- Across `packages/map-toolkit/src`, where are numeric tile-size, world-pixel-width, Earth-circumference, or meters-per-pixel literals used, including in tests, comments, and documentation?
- In `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts`, how does `getViewportBounds` determine that a viewport spans the globe, handle antimeridian crossings, and clamp latitude values?
- In `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts` and the grid-layer implementations, when and how is `getViewportBounds` called during layer updates and rendering?
- In `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts`, what viewport behavior is currently mocked, which boundary cases are covered, and which assertions depend on a world-width calculation?
- In `packages/map-toolkit/src/viewport/utils.test.ts` and `packages/map-toolkit/src/viewport/viewport-size.test.tsx`, what numerical, formatting, invalid-input, event-flow, and localization behavior is currently tested for `getViewportSize` and `ViewportSize`?
- In the map-toolkit Vitest and TypeScript configurations, what runtime environment, aliases, optional dependencies, and module-resolution behavior apply to tests that import deck.gl or math.gl viewport classes?
- In the installed versions of `@deck.gl/core` and `@math.gl/web-mercator`, how does `WebMercatorViewport` define zoom, tile size, viewport pixel dimensions, `getBounds()`, and `unproject()` output?
- In the deck.gl, math.gl, and MapLibre documentation for the versions used by `@accelint/map-toolkit`, what tile-size and zoom conventions govern Web Mercator world width and meters-per-pixel calculations?
- In existing map-toolkit tests and related geospatial packages, what patterns exist for deriving independent ground-distance expectations from real viewport geometry rather than from the implementation under test?
- In `packages/map-toolkit/src/viewport/viewport.stories.tsx`, what map configuration and runtime viewport values are used when the interactive `ViewportSize` story renders?
- In `packages/map-toolkit/src/viewport/viewport.docs.mdx`, `packages/map-toolkit/src/viewport/utils.ts`, and `packages/map-toolkit/src/viewport/viewport-size.tsx`, which displayed-size examples, formulas, constants, and precision statements describe viewport sizing?
- In `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx`, which displayed-size examples and calculation descriptions duplicate or differ from the package-local viewport documentation?
- In `apps/docs/.index.json` and the API-doc generation conventions, how are the map-toolkit viewport source files associated with docs-site pages, and what process maintains those associations?
- For the documented `getViewportSize` input examples, what strings does the current exported function return, and what source or runtime configuration establishes the inputs used by each example?
- In the viewport documentation and tests, what behavior is documented or tested at low zoom, high latitude, crossed-antimeridian bounds, fractional zoom, pitched views, and viewports that exceed the world width?
- In `packages/map-toolkit/src/deckgl/base-map/index.tsx`, `packages/map-toolkit/src/viewport/store.ts`, and `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts`, what work, allocations, parsing, and lookups occur on each viewport event and grid-layer update?
- In `packages/map-toolkit/package.json`, `tsdown.config.ts`, and existing imports, how are deck.gl and `@math.gl/web-mercator` classified and bundled, including their optional, direct, peer, and development dependency roles?
- In `packages/map-toolkit/CHANGELOG.md`, Git history, and existing changesets, how have prior changes to `ViewportSize` or `getViewportSize` been versioned and described?
- In the root `AGENTS.md`, `packages/map-toolkit/AGENTS.md`, `documentation/workflows.md`, and root package scripts, what release, changeset, validation, formatting, documentation, and performance-review requirements apply to a map-toolkit source change?
- In active and archived OpenSpec changes, ticket records, and `EPISTEMIC-MAP.md`, what work concerning grid viewport bounds, coordinate seams, or viewport sizing overlaps with `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` or the viewport module?

<!-- qrspi:complete -->
