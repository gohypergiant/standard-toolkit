---
change: maplibre-v6-migration
created_at: "2026-11-23T16:23:49Z"
started_at: "2026-11-23T16:35:12Z"
completed_at: "2026-11-25T17:03:40Z"
specs_touched: [base-map-behavior, rubber-band-zoom]
decisions:
  - id: D1
    choice: "Target MapLibreOverlay, interleaved"
    rationale: "MapboxOverlay throws every render in interleaved mode and on terrain on maplibre v6; the upstream fix is the new @deck.gl/maplibre package"
    alternatives: ["overlaid MapboxOverlay", "stay on maplibre v5"]
  - id: D2
    choice: "Confine private deck and map reads to deck-access.ts and map-internals.ts, each with a runtime guard and a unit test"
    rationale: "No public viewport or init-state accessor exists on either overlay, and today the reads are scattered through index.tsx"
    alternatives: ["remove the _getViewState merge now", "leave reads scattered"]
  - id: D3
    choice: "onLoad keeps firing from the map's load event after setProjection, never forwarded through the overlay"
    rationale: "The deck.gl#10709 viewport freeze reproduces on both overlays at 9.4.1"
    alternatives: ["pass onLoad to deck"]
  - id: D4
    choice: "Keep PARAMETERS and set no cullMode"
    rationale: "Deck's default depth parameters drew holes on the v6 globe, while PARAMETERS draw it fully"
    alternatives: ["change depth parameters"]
  - id: D5
    choice: "Suppress map pan for tilt gestures with preventDefault on the public mousedown event"
    rationale: "v6.19 also pans on Ctrl+drag, and the specs require tilt not to pan or emit drag events"
    alternatives: ["toggle dragPan from Ctrl key listeners", "private handler edit"]
  - id: D6
    choice: "Keep LOCKED_MAP_LIBRE_OPTION_KEYS unchanged"
    rationale: "Changing it alters runtime stripping on a public export, and bounds would fight the camera store"
    alternatives: ["unlock bounds and fitBoundsOptions"]
  - id: D7
    choice: "Tear down in order: RBZ destroy, map.remove, clearAllMapStores"
    rationale: "v6 remove() destroys handlers and styles before firing remove, so a once('remove') cleanup runs on a dead map"
    alternatives: ["keep once('remove')"]
  - id: D8
    choice: "Tests follow the spec: unit tests on a fake map with a real bus, plus Playwright integration specs; the react-map-gl mock is deleted with S2"
    rationale: "1297 mocked unit tests passed on a stack that could not start, and jsdom has no WebGL2"
    alternatives: ["Storybook play functions", "keep mock-only coverage"]
  - id: D9
    choice: "One change delivered as ordered slices S0 to S6, with the owned map before the overlay bridge"
    rationale: "Bump, overlay and RBZ cannot ship apart, and owning the map first avoids an interim react-map-gl upgrade"
    alternatives: ["separate OpenSpec changes per concern"]
  - id: D10
    choice: "Pin @deckgl-fiber-renderer/dom, shared and types at exactly 1.4.0"
    rationale: "User decision; 1.4.0 is the HEAD version and 2.0.1 adds nothing this change needs"
    alternatives: ["keep ^2.0.1", "wait for @deck.gl/react-fiber"]
  - id: D11
    choice: "Bridge MapLibreOverlay into fiber's store from map-toolkit with an OverlayBridge, and apply no fiber patch"
    rationale: "Fiber has no extension point, and a bridge ships to consumers where a patch does not"
    alternatives: ["own the reconciler root (fallback)", "patch fiber 1.4.0", "wait for @deck.gl/react-fiber"]
  - id: D12
    choice: "Add @deck.gl/maplibre ~9.4.1, change the syncpack pin to ~9.4, and remove the stale editable-layers 10.0.0-alpha.3 minimumReleaseAgeExclude"
    rationale: "Approved dependency and root-config changes; the pin change clears the 5 DiffersToPin failures and the lockfile resolves 9.4.x"
    alternatives: ["keep the exclusion", "leave the syncpack pin at ~9.2"]
  - id: D13
    choice: "Ship as a major release, 7.0.0, with Breaking and Migration changeset entries"
    rationale: "maplibre v4 and v5 are dropped, MapRef leaves the published controls signature, and react-map-gl-only option keys stop working"
    alternatives: ["minor release on a beta channel"]
  - id: D14
    choice: "Register RBZ through the private map._handlerManager._add and return the v6 easeTo result, confined to map-internals.ts with a startup assertion"
    rationale: "Smallest diff, and it keeps the reset and allowed semantics"
    alternatives: ["public-API re-drive of RbzHandler", "native boxZoom"]
  - id: D15
    choice: "Remove react-map-gl in this change and give MapControlsProps.mapRef a map-toolkit type exposing getMap()"
    rationale: "User requirement; BaseMap reimplements lifecycle, camera sync, option re-application, style diffing, handler toggles and error logging"
    alternatives: ["bump to ^8.1.3 and remove in a follow-up change"]
  - id: D17
    choice: "Run the apps/next Playwright integration suite in CI as a separate workflow job"
    rationale: "Without it no spec scenario is guarded in a real browser"
    alternatives: ["keep Playwright manual"]
  - id: D18
    choice: "Pin maplibre-gl to ~6.19.0 in map-toolkit and apps/next"
    rationale: "RBZ reads a private field that was renamed within 6.x, so later minors are adopted deliberately"
    alternatives: ["keep ^6.19.0"]
---

# Design

Evidence tags: [obs] observed in a real browser (headless Chromium, SwiftShader), [src] read from source, [unv] not verified. `BM` = `packages/map-toolkit/src/deckgl/base-map`. Motivation and scope: see proposal.md. Requirements: see `specs/base-map-behavior` and `specs/rubber-band-zoom`.

## Context

### Current State

```
BaseMap (BM/index.tsx)
 +- MapProvider ........ cleanup.ts: clearAllMapStores, mapGeneration (key)
 +- <MapLibre key=gen> . react-map-gl: new Map, setProps on EVERY render, onMove/onLoad
     +- <Deckgl> ....... fiber: "interleaved" in props -> new MapboxOverlay(props)   (renderer.js:173)
         |                      -> setDeckgl(store)           (hard-coded, no extension point)
         +- AddDeckglControl (:221) useDeckgl() -> useControl -> map.addControl(overlay)
         +- MapControls (controls.tsx), consumer layer JSX
 handleMapLoad (:760-811): _deck.isInitialized? -> setProjection -> map.handlers._add(rbz) -> onLoad
 onMove (:829-840): setCameraState -> store -> BaseMap re-render -> viewState/mapOptions memos -> setProps
```

On the staged stack three things fail independently [obs]:

| Failure | Cause on maplibre-gl v6 | Hidden by |
|---|---|---|
| `reading 'center'` in `setProps` | react-map-gl 8.1.0 reads `map.transform` (fixed in 8.1.2+) | n/a, throws first and masks the others |
| `reading 'height'` every render; terrain throws `'elevation'` | `@deck.gl/mapbox` reads `map.transform` (unfixed upstream) | react-map-gl error |
| `_add` of undefined; zoom result ignored | `map.handlers` and `HandlerResult.cameraAnimation` removed | react-map-gl error |

Constraints from the research:
- Fiber builds the deck object once and re-sends only `{layers, views}`. On 2.0.1, overlaid mode with fiber's hidden-div `canvas` throws `canvas.getContext is not a function` for any overlay, even on v5 [obs]. 1.4.0 spreads `canvas` and `parent` only when refs exist, so this failure is [unv] on the pinned 1.4.0 (Decision 10). Interleaved stays the target either way.
- Fiber 1.4.0 has the same hard-coded constructor call and the same store shape (`deckgl`, `setDeckgl`, `_passedLayers`) as 2.0.1 [src: patch context in the sibling jeric2o branch `feat/deckgl-9.4-maplibre-6-v2`]. Pinning does not remove the `MapboxOverlay` dependency (Decision 11).
- `MapLibreOverlay` 9.4.1 works with every fiber-supplied prop on v6, in mercator and globe [obs]. It differs from `MapboxOverlay` in: no `slot` layer groups (unused here), a second interleaved overlay per map throws, `useDevicePixels` is dropped, and projection must be mercator or globe.
- The `onLoad` overwrite freeze (deck.gl#10709) still reproduces on both overlays at 9.4.1 [obs]. BaseMap avoids it by running `onLoad` from the map's `load` event.
- v6 `Camera.stop()` no longer resets handlers, so `RbzHandler.reset()` is not called on programmatic camera moves [src]. Ctrl+left-drag now also pans (maplibre PR #9038) [obs].
- Fiber's store is one module-level slot, so two `<Deckgl>` roots overwrite each other (fiber.gl#29). This predates the change.
- `index.test.tsx` mocks both `react-map-gl/maplibre` and `@deckgl-fiber-renderer/dom`. No test builds a real `Map`. All 1297 tests pass on the broken stack.

### Desired End State

Changes: deck layers render through `MapLibreOverlay` (interleaved); RBZ works on v6; the 46 type errors and 5 `DiffersToPin` errors are gone; real-browser tests cover the spec scenarios; and BaseMap owns the map, so react-map-gl is gone.

Stays the same: `BaseMapProps` and bus event payloads, the camera store, `MapControls` semantics, tilt logic, `PARAMETERS`, fiber JSX layer registration (`<measurementLayer/>`, `<garsLayer/>`), per-id isolation, and every requirement in `bearing-range-measurement` and `coordinate-grid-layers`.

```
BaseMap
 +- MapProvider (unchanged)
 +- owned map: new Map(...) (slice S2), no react-map-gl
     +- <Deckgl>   fiber still builds an inert MapboxOverlay (constructor only, never added)
         +- OverlayBridge (new, one module; slice S3)
              1. overlay = new MapLibreOverlay({interleaved: true, ...props})
              2. fiber store.setDeckgl(overlay)      <- [unv] reconciler must read the store at setProps time (S0 spike, Decision 11)
              3. map.addControl(overlay)             -> onAdd creates Deck
 handleMapLoad: deckAccess(overlay).isInitialized -> setProjection -> rbz.register(map) -> onLoad
```

## Goals / Non-Goals

**Goals:** pass the full AGENTS.md gate on v6 (including `tsc -p tsconfig.dist.json` in map-toolkit); keep all spec scenarios true in a real browser; confine every private-API read to one named module; keep frame cost neutral or better.

**Non-Goals:** terrain-specific rendering work, multi-root fiber support, a second overlay class option, migrating `bearing-range` or grid layers, Storybook visual regression.

## Patterns to Follow

- `src/maplibre/hooks/use-maplibre.ts`: already imports `Map as MapLibre` statically, so it is the model for an owned map.
- `camera/store.ts` and `createMapStore`: the camera store stays the single source of truth.
- `BM/controls.test.tsx`: fake map plus real bus, following the repo's test-double order (real, then fakes, then stubs, then mocks).
- `apps/next/src/features/map/map.integration.ts` and `test-bridge.tsx` (`window.__mapTest.ready`): the real-browser seam to extend.
- 6.1.0 changeset text: `**Breaking:**` plus a Migration section.

## Patterns to Avoid

- New reads of private v6 or deck fields (`map.transform`, `map.painter`, `map._handlerManager`, `overlay._deck`) outside the two isolation modules.
- Forwarding `onLoad` through overlay `setProps` (deck.gl#10709).
- Relying on handler `reset()` for programmatic camera moves (v6).
- Declaring success from mocked unit tests. Use the real-browser specs.
- Hand-editing generated barrels; run `pnpm indexer`.

## Open Questions

No unresolved questions. The earlier OQ1 to OQ8 were resolved by user approval on 2026-11-23 (Decisions 11 to 18).

## Resolved Decisions

**Decision 1: Target `MapLibreOverlay`, interleaved.** The dependency add is Decision 12 and the wiring is Decision 11.
- Rationale: `MapboxOverlay` throws every render in interleaved mode and on terrain, on v6 [obs]. The upstream fix is the new package, and `@deck.gl/mapbox` is expected to drop MapLibre in deck.gl v10.
- Alternatives: overlaid `MapboxOverlay` (broken by 2.0.1's hidden-div canvas [obs], [unv] on 1.4.0, and loses interleaved ordering); stay on maplibre v5 (contradicts the requirement).

**Decision 2: Confine private deck and map reads to two modules.** `deck-access.ts` wraps `_deck` (`isInitialized`, `getViewports()`, `_getViewState()`). `map-internals.ts` holds any private maplibre read that Decision 14 forces. Each has a runtime guard and a unit test.
- Rationale: there is no public viewport or init-state accessor on either overlay. Today the reads are spread over `index.tsx:346,380,703,736,773`.
- Keep the `_getViewState()` merge for parity. Camera-store values override every key BaseMap reads, but the merge was added with no recorded reason, so removing it is a separate change.
- Alternatives: remove the merge now (smaller private surface, unknown intent); leave reads scattered.

**Decision 3: `onLoad` keeps firing from the map's `load` event, after `setProjection`.** Never forwarded through the overlay.
- Rationale: the freeze reproduces on both overlays at 9.4.1. The spec requires picking to track the map after load.
- Alternatives: pass `onLoad` to deck (reintroduces the freeze).

**Decision 4: Keep `PARAMETERS`, set no `cullMode`, and use per-layer depth parameters in the `Globe3D` story.**
- Rationale: with deck's default depth parameters the v6 globe drew blocky holes on 3 of 3 runs; with `PARAMETERS` it drew fully [obs]. The requester approved applying `{ depthCompare: 'always', depthTest: false, depthWriteEnabled: false }` to the story's ScatterplotLayer, TextLayer, and IconLayer. This keeps the workaround isolated to the story and does not alter `cullMode`.
- Isolated Storybook Chromium verification on 2026-11-23, with deck.gl core/extensions/layers/maplibre 9.4.2 and the deterministic `OverlayBridge` layer replay, rendered the globe with visible red scatterplot, white TextLayer label, and white IconLayer marker. It produced one MapLibre canvas and no application console or page errors [obs]. The evidence requires both the 9.4.2 stack and bridge replay; 9.4.2 alone is not established as sufficient. Retain the story-local depth parameters and reevaluate their need on a future deck.gl upgrade.
- Alternatives: change depth parameters globally; wait for a future deck.gl upgrade.

**Decision 5: Suppress map pan for tilt gestures through the public `mousedown` event.** Call `preventDefault()` when `tilt-gesture.ts` classifies the press as tilt (Ctrl+left in `2.5D`).
- Rationale: v6.19 also pans on Ctrl+drag. The spec `Tilt gestures SHALL NOT pan` and `bearing-range-measurement` require tilt to emit no drag events. Public interception is the supported path. Spike B: v6.19 honoured `preventDefault()` for Ctrl+left drag (no pan), while a plain left drag panned [obs].
- Alternatives: toggle `dragPan` from Ctrl key listeners (races with key repeat); private handler edit.

**Decision 6: Keep `LOCKED_MAP_LIBRE_OPTION_KEYS` unchanged.** This includes `container`, `style`, `center`, `bounds` and `fitBoundsOptions`, which were locked for react-map-gl's sake.
- Rationale: changing it alters runtime stripping on a public export. `bounds` would also fight the camera store. `getMapGeneration` stays exported even if unused after S2.
- Alternatives: unlock `bounds`/`fitBoundsOptions` (a behaviour change that needs its own approval).

**Decision 7: Tear down in an explicit order.** RBZ `destroy()`, then `map.remove()` (which removes the overlay), then `clearAllMapStores`.
- Rationale: v6 `remove()` destroys handlers and styles before firing `remove`, so `once('remove')` runs `RbzHandler.destroy()` on a dead map. Spike B: `RbzHandler.destroy()` was clean both before and after `map.remove()` on v6.19 [obs].
- Alternatives: keep `once('remove')`.

**Decision 8: Tests follow the spec.** Each spec scenario maps to either a unit test on a fake plus a real bus, or a Playwright integration spec in `apps/next`. The `react-map-gl/maplibre` mock in `index.test.tsx` is deleted with S2. The fiber mock stays only for logic tests.
- Rationale: 1297 mocked tests passed on a stack that cannot start. jsdom has no WebGL2.
- Alternatives: Storybook `play` functions (Storybook is not run in CI); keep mock-only coverage.

**Decision 9: One change, ordered slices.**
- S0 spike (Decisions 5, 11 and 14; a throwaway harness outside the repo, no committed dependency) -> S1 compile and dependency alignment (types, syncpack pin, fiber pin, `@deck.gl/maplibre`, exclusion removal) -> S2 owned map, react-map-gl removed -> S3 overlay bridge -> S4 RBZ -> S5 real-browser tests, written alongside S2 to S4 -> S6 docs and changeset.
- Rationale: S1 alone is green on `tsc` but cannot run. Owning the map first drops the broken wrapper without an interim react-map-gl upgrade. S2 alone renders the map and syncs the camera, but deck layers and deck-driven gestures return only in S3.
- Alternatives: separate OpenSpec changes per concern. Rejected because bump, overlay and RBZ cannot ship apart.

**Decision 10: Pin `@deckgl-fiber-renderer/{dom,shared,types}` at exactly `1.4.0`.** User decision. Applies to map-toolkit `dependencies` and `devDependencies` and to apps/next; the lockfile should then resolve the transitive `reconciler` to 1.4.0 as well [unv]. Slice S1 makes the change (part of Decision 12's dependency work).
- Rationale: 1.4.0 is the HEAD version and the one the sibling jeric2o patches target. 2.0.1 adds nothing this change needs, since it hard-codes `MapboxOverlay` too. The 7 `extend()` typing errors in `fiber.ts` files should disappear [unv until installed and `tsc` is run].
- Consequences: Spike A on 1.4.0 confirmed the bridge, `useDeckgl()` returning the store object, and overlaid `MapLibreOverlay`; its `@deck.gl/mapbox@9.4.1` peer range is `@deck.gl/core ~9.4.0`, `@luma.gl/core ~9.4.0`, and `@math.gl/web-mercator ^4.1.0` [obs]. An exact pin on a published `dependency` constrains consumers who also use fiber; the changeset notes it (Decision 13).
- Alternatives: keep `^2.0.1` (type breaks, no benefit); wait for `@deck.gl/react-fiber` (unpublished).

**Decision 11: Bridge `MapLibreOverlay` into fiber's store from map-toolkit. No fiber patch.** User decision (settles former OQ1).
- Choice: `OverlayBridge` (slice S3) builds `new MapLibreOverlay({interleaved: true, ...props})` in map-toolkit, calls fiber's `setDeckgl(overlay)`, and adds it with `map.addControl`. Fiber's own `MapboxOverlay` is only constructed, never added to the map.
- Rationale: fiber has no extension point, and a bridge ships to consumers where a patch does not. `MapLibreOverlay` accepted every fiber-supplied prop on v6 in mercator and globe [obs on 2.0.1].
- Spike A on pinned 1.4.0 confirmed that the reconciler reads the store at `setProps` time, `unmountAtNode` finalizes the bridged overlay once, and StrictMode leaves one attached overlay with no `WebGL context already attached` error [obs].
- Alternatives: own the reconciler root (large; fallback only); patch fiber 1.4.0 (rejected: reaches only this repo, and the sibling jeric2o branch's four `patch-package` files are reference only); wait for `@deck.gl/react-fiber` (unpublished, private, alpha, deck 10).

**Decision 12: Dependency and root-config changes (settles OQ2).** User-approved; slice S1.
- Add `@deck.gl/maplibre` `~9.4.1` (MIT, no dependencies) to optionalDependencies and devDependencies, and to tsdown `external`. Change `.syncpackrc` from `~9.2` to `~9.4`, which clears the 5 `DiffersToPin` failures. Remove `minimumReleaseAgeExclude: editable-layers@10.0.0-alpha.3` from `pnpm-workspace.yaml`; the lockfile resolves 9.4.x, so it was stale. `@deck.gl/mapbox` stays a transitive fiber peer.
- [unv] pnpm 12's `minimumReleaseAge` default; `@deck.gl/maplibre@9.4.1` is 24 days old.

**Decision 13: Ship as a major release, 7.0.0 (settles OQ3).** User-approved.
- Consumer-visible breaks: the `~6.19.0` range drops maplibre v4, v5 and later 6.x minors until adopted (Decision 18); `MapRef` leaves the published `./deckgl/base-map/controls` signature; react-map-gl-only `mapLibreOptions` keys stop working; the exact fiber pin; the RBZ registration change.
- The changeset carries `**Breaking:**` and Migration steps: maplibre-gl 6, install `@deck.gl/maplibre`, remove react-map-gl, new RBZ registration. Stable channel assumed; the `beta-experimental-releases` change has no `pre.json` yet.

**Decision 14: RBZ registers through the private handler manager (settles OQ4, option a).** User-approved over the public-API option.
- Choice: `map-internals.ts` calls `map._handlerManager._add('customRbz', rbz)`, and `RbzHandler` returns the v6 `easeTo` result in place of `cameraAnimation`. Options and behaviour stay (spec: `rubber-band-zoom`). The documented `map.handlers._add(...)` usage changes and is marked private. `RbzHandler` stops relying on `reset()` for programmatic camera moves.
- Rationale: smallest diff, and it keeps the `reset` and `allowed` semantics.
- Risk: private and untyped; a maintainer called handler logic "internal" (maplibre#4119); the field was renamed within 6.x (OQ8). Mitigations: confined to `map-internals.ts`, a startup assertion that `_add` exists and fails loudly, and a Playwright Shift-drag spec in CI (Decision 17). Spike B: `_handlerManager._add` dispatched `mousedown`/`mousemove`/`mouseup`, honoured a returned `easeTo`, and did not call `reset()` on `jumpTo` or `easeTo` in v6.19 [obs].
- Alternatives: public-API re-drive (earlier lean, rejected by user); native `boxZoom` (loses `origin: 'center'`, aspect constraint, inline styling and `shouldActivate`).

**Decision 15: Remove react-map-gl in this change (settles OQ5, option A).** User-approved; slice S2, see Owned map design.
- Removed from map-toolkit optionalDependencies, apps/next dependencies and tsdown `external` (with the stale `@vis.gl/react-maplibre` entry). `MapControlsProps.mapRef` takes a map-toolkit type exposing `getMap()` in place of react-map-gl's `MapRef` [unv that `getMap()` is the only member `controls.tsx` uses; tasks confirm].
- Cost: BaseMap reimplements lifecycle ordering, camera sync with echo suppression, option re-application, style diffing, handler toggles, error logging and StrictMode/`Activity` safety.
- Alternatives: bump to `^8.1.3` and remove later (rejected by user). There is no interim react-map-gl bump, since that upgrade would need its own approval.

**Decision 17: Run the Playwright integration suite in CI (settles OQ7).** User-approved, as a separate workflow job. This edits shared automation. Without it no spec scenario is guarded. It runs on SwiftShader, and visual-regression baselines are untouched.

**Decision 18: `maplibre-gl` range `~6.19.0` (settles OQ8).** User-approved; slice S1. Replaces the staged `^6.19.0` in map-toolkit optionalDependencies and devDependencies and in apps/next.
- Rationale: Decision 14 reads a private field that was renamed within 6.x (`_handlers` on 6.14.0, `_handlerManager` on 6.19.0) [src: typings]. A tilde range keeps consumers on 6.19.x patches, and a later minor is adopted deliberately once the Playwright RBZ spec passes against it.
- Alternatives: keep `^6.19.0` (a later minor can break RBZ silently).

## Owned map design (slice S2)

```
 mount -> new Map({container: ref, ...options}) -> style.load -> load -> ready
   ^            | throws (no WebGL2)                                    |
   |            v                                                       | hide / unmount
 show      console.error                                                v
   +------------------- recreate <------ RBZ.destroy -> map.remove -> clearAllMapStores

 store --(effect: !map.isMoving() && differs beyond epsilon)--> map.jumpTo(cam)
   ^                                                              | v6 queues events
   +---- map.on('move') [skip when equal to store] <--------------+
```

- Guard echo with value equality, not only a flag. v6 `CameraMovementScheduler` can deliver `jumpTo` events after the flag resets.
- Re-apply updatable options on change (`minZoom`, `maxZoom`, `minPitch`, `maxPitch`, `maxBounds`, `renderWorldCopies`, handler toggles). Construct-only options (`canvasContextAttributes`, `pitchWithRotate`, `rollEnabled`, `attributionControl`) apply once.
- Switch styles with `setStyle(url, {diff: true})`, then re-apply projection (spec: style change preserves globe).
- Create and destroy the map inside one effect. Hide then show recreates it, so "`setProps` on a destroyed map" cannot occur and the `mapGeneration` key can be retired.
- Log map `error` events to the console, as react-map-gl does today.

## Performance Implications

Frame budget is 16.67 ms (60 fps). Hot path per `move` event: `onMove` -> `setCameraState` -> `useSyncExternalStore` re-render -> `viewState` and `mapOptions` memos -> react-map-gl `setProps` (six sub-diffs) -> `Deckgl` layout effect -> `root.render` -> overlay `setProps({viewState})` -> deck draw.

| Slice | Per-frame effect | Direction |
|---|---|---|
| S3 overlay | adds `getCanvas().clientHeight` read per draw (can force layout when widgets or RBZ dirtied the DOM), one elevation compare per render, a position array and padding object per view state | small cost |
| S2 removal | removes the per-render `setProps` diff; adds one equality check per `move` | expected gain |
| S4 RBZ | pointer handlers only while armed | none |

- No performance baseline or numeric regression gate is required for this migration. Real-GPU time is unavailable (SwiftShader), so this change makes no performance-gain claim.
- Keep memo identities stable. Add no per-frame allocation beyond what the overlay forces. Keep the tilt rAF coalescing (`index.tsx:571-688`).

## Accessibility and Stories

design-toolkit is untouched. Keyboard behaviour stays: Shift arms RBZ, Escape cancels (container focused), native keyboard pan and zoom are unchanged. The map canvas has no screen-reader semantics today and none are added.

Stories: `BaseMap` and `WithControls` (`base-map.stories.tsx`, including its `styleUrl` control) and `BasicUsage` (`rbz-handler.stories.tsx`) are the manual regression surface. A new `Globe3D` story shows 3D with scatterplot, text and icon layers. No story has a `play` function, so Playwright carries automated coverage.

## Risks / Trade-offs

- [OverlayBridge depends on fiber internals] -> Spike A confirmed the pinned 1.4.0 store bridge reaches the current bridged overlay at `setProps` time [obs]; Slice 3 still asserts the store shape at runtime and fails loudly.
- [Research on fiber behaviour was gathered on 2.0.1, not 1.4.0] -> Spike A repeated the bridge, `useDeckgl()` and overlaid `MapLibreOverlay` checks successfully on 1.4.0 [obs].
- [StrictMode remount: `MapLibreOverlay` "WebGL context already attached" (deck.gl#10681, fix PR open); Storybook and apps/next use StrictMode] -> Spike A left one attached overlay and emitted no such error on 1.4.0 [obs]; no private `_reuseDevices` workaround is needed.
- [RBZ's private handler manager breaks on a 6.x minor] -> Decision 14 mitigations (isolation, startup assertion, Playwright spec) and OQ8.
- [ESM-only maplibre and the worker URL are verified only for the Next/Turbopack build] -> Build Storybook (Vite) and open the stories as an S1 gate. Document `setWorkerUrl` for other bundlers.
- [`useDevicePixels` is dropped in interleaved mode, so HiDPI sharpness may change] -> [unv]. Compare screenshots in S5. `pixelRatio` is the map-side control.
- [Playwright is not in CI today] -> Decision 17 adds the job.
- [Two maps still overwrite fiber's single store] -> Out of scope. Documented.

## Migration Plan

1. Land S0 to S5. Run the gate in AGENTS.md order: `pnpm run build`; `pnpm tsc --noEmit -p tsconfig.dist.json` in design-toolkit and map-toolkit; `pnpm run test`; `pnpm run lint`; `pnpm run format`. Also `lint:deps`, `lint:package`, `format:check`, `lint:fs`, `lint:rac`, `typecheck:scripts`, and the Playwright suite.
2. Add the changeset (Decision 13) with `**Breaking:**` and Migration steps.
3. Update docs through `accelint-api-docs` and check `apps/docs/.index.json` first.
4. Rollback: revert the change. No data or persisted state is involved. Consumers stay on the previous release.
