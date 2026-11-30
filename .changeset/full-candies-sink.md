---
"@accelint/map-toolkit": major
---

**Breaking:** MapLibre support is limited to `maplibre-gl ~6.19.0`; support for v4, v5, and later 6.x minors has been dropped. `@deck.gl/maplibre` is required. The published `MapRef` type on `./deckgl/base-map/controls` is replaced by `MapHandle`. The react-map-gl-only `mapLibreOptions` keys `RTLTextPlugin`, `workerUrl`, `workerCount`, `maxParallelImageRequests`, `reuseMaps`, `styleDiffing`, `interactiveLayerIds`, `onError`, and `onData` no longer work. The documented `map.handlers._add` RBZ registration is replaced. `useDevicePixels` is ignored in interleaved mode. Consumers who also use fiber must use the exact `@deckgl-fiber-renderer` pin `1.4.0`.

In the globe (3D) view, `BaseMap` now defaults the deck.gl `parameters.depthWriteEnabled` to `false`. Pass your own `parameters` to override it.

### Migration

1. Install `maplibre-gl` 6.19.
2. Install `@deck.gl/maplibre`. Optional dependencies are installed by default; users of `--no-optional` must add it explicitly.
3. Remove `react-map-gl`.
4. Replace manual RBZ registration (`map.handlers._add`) with `<BaseMap enableRbz rbzOptions={...} />`. MapLibre v6 has no public custom-handler registration, so `BaseMap` is the only supported way to use RBZ. `RbzHandler` stays exported, but a handler you construct yourself cannot be attached to a map you create.
5. With Vite or Next.js (Turbopack), set MapLibre's worker URL once, on the client, before any `BaseMap` renders: `setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())`, using `setWorkerUrl` from `maplibre-gl`. Neither bundler emits the worker next to the library entry, so the map cannot load it without this step. It replaces the `workerUrl` option listed above.
