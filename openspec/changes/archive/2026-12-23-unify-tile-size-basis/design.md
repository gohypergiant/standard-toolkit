---
change: unify-tile-size-basis
created_at: "2026-12-21T20:42:53Z"
started_at: "2026-12-22T19:08:04Z"
completed_at: "2026-12-22T19:22:54Z"
specs_touched: [viewport-size-readout]
decisions:
  - id: D1
    choice: "Use one private 512-pixel Web Mercator tile constant"
    rationale: "Align the viewport readout and grid world-width invariant without expanding the public API or adding a dependency."
    alternatives: ["Keep independent 256 and 512 literals", "Import a math.gl constant directly", "Export a shared map-toolkit constant"]
  - id: D2
    choice: "Preserve the existing center-latitude approximation"
    rationale: "The confirmed defect is the tile-basis mismatch; geodesic sizing would broaden behavior and hot-path cost."
    alternatives: ["Calculate geodesic distances on every update", "Defer correction until a full projection rewrite"]
  - id: D3
    choice: "Test against real viewport geometry with an independent oracle"
    rationale: "An oracle independent of production meters-per-pixel math detects tile-basis regressions."
    alternatives: ["Continue relative-only assertions", "Mock viewport internals"]
  - id: D4
    choice: "Keep grid behavior stable and add threshold coverage"
    rationale: "The existing 512 basis should be protected without redesigning grid or seam behavior."
    alternatives: ["Leave grid tests unchanged", "Redesign grid bounds and seam handling"]
  - id: D5
    choice: "Update documentation and the existing Storybook story"
    rationale: "Published formulas and examples must reproduce the corrected utility output."
    alternatives: ["Update source only", "Create a new documentation tree or source mapping"]
---

# Design

## Current State

See [proposal.md](./proposal.md) for motivation, [viewport-size-readout](./specs/viewport-size-readout/spec.md) for the behavioral contract, and [tile-basis-flow.md](./tile-basis-flow.md) for a visual of the shared-basis data flow.

- `packages/map-toolkit/src/deckgl/base-map/index.tsx` emits `map:viewport` events from Deck view-state changes. Each payload carries bounds, zoom, width, height, and map identity.
- `packages/map-toolkit/src/viewport/store.ts` replaces the matching map's viewport state from that payload. `viewport-size.tsx` reads the state and calls `getViewportSize` from `viewport/utils.ts` during render.
- `viewport/utils.ts` derives a center latitude from bounds and calculates meters per pixel from `156543.03392`, a zero-zoom value based on 256-pixel tiles. It then converts, rounds, and formats width and height.
- `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` already treats the world width as `512 * 2 ** zoom` when deciding whether grid bounds cover the globe.
- Deck.gl, math.gl, and MapLibre use 512-pixel Web Mercator tiles. The independently measured 800 x 600 viewport at zoom 5 and latitude 37 is approximately 844 x 631 NM, while the readout is 1,692 x 1,269 NM.
- Package-local and docs-site viewport pages repeat the 256-based formula and stale output examples. `viewport.stories.tsx` has no deterministic geometry for demonstrating the readout.

```text
Deck view-state change
        |
        v
BaseMap.handleViewStateChange
  -> map:viewport { bounds, zoom, width, height, id }
        |
        +------------------------------+
        v                              v
viewportStore (per map id)       BaseGridLayer render
        |                              |
        v                              v
ViewportSize -> getViewportSize  getViewportBounds
        |                              |
        +----------- shared 512-pixel Web Mercator basis -----------+
```

## Desired End State

`ViewportSize` and its public utility return dimensions based on the same 512-pixel Web Mercator world basis as the active map. Grid bounds retain their existing globe-threshold behavior while obtaining that invariant from the same internal source. The event payload, state contract, supported units, fallback sentinel, rounding, localized formatting, public exports, optional dependency classifications, and map interaction behavior remain unchanged.

Documentation, API examples, and the viewport Storybook story use reproducible values that match the corrected calculation. No new public symbol or dependency is introduced.

## Goals / Non-Goals

**Goals:**

- Remove the tile-basis disagreement that doubles the viewport size readout.
- Make the readout and grid world-width logic share a single internal projection invariant.
- Establish regression tests with an independent real-viewport geometry oracle and boundary tests for grid globe detection.
- Bring all viewport-sizing explanations and examples into agreement with runtime behavior.

**Non-Goals:**

- Replace center-latitude sizing with exact edge-to-edge geodesic measurement for every projection, pitch, or low-zoom viewport.
- Alter `MapEvents.viewport`, map-state flow, supported unit definitions, or public subpath exports.
- Change grid generation semantics, antimeridian behavior, or the 80°S–84°N grid latitude limits.
- Add an external dependency or modify package, bundler, or TypeScript configuration.

## Resolved Decisions

### Decision 1: Use one private 512-pixel Web Mercator tile constant

**Choice:** Add a private projection-constants module under `packages/map-toolkit/src/deckgl/shared/` with a named 512-pixel tile constant. Derive the viewport utility's zero-zoom meter scale from the Earth circumference and this constant; use the same constant for grid world-width detection.

**Rationale:** This preserves one local, explicit invariant across the two consumers without adding to the published surface or creating a new package dependency. It removes the only incompatible executable tile-size literal.

**Alternatives Considered:** Keep independent `256` and `512` literals (rejected: repeats the defect); import a math.gl constant directly (rejected: creates an unnecessary optional-runtime import for a stable projection invariant); export a shared map-toolkit constant (rejected: no consumer contract needs it).

### Decision 2: Preserve the existing center-latitude approximation

**Choice:** Retain the current latitude selection, pixel-dimension inputs, validation, conversion, rounding, and formatting flow; correct only the tile basis.

**Rationale:** The approved evidence isolates the defect to the 256/512 mismatch. Replacing the approximation with per-edge geodesic measurement would change behavior beyond the spec, complicate the hot event path, and require a separate accuracy decision for pitch and low zoom.

**Alternatives Considered:** Calculate geodesic distances between viewport corners on every update (rejected: broader behavioral and performance change); defer correction until a full projection rewrite (rejected: leaves a known twofold defect).

### Decision 3: Test behavior against real viewport geometry without duplicating production math

**Choice:** In `packages/map-toolkit/src/viewport/utils.test.ts`, instantiate a real `WebMercatorViewport` with fixed dimensions, zoom, and latitude, derive independent geographic distance expectations from its unprojected edges, and assert the readout remains within a documented rounding/projection tolerance. Add direct exact-output regression cases for the corrected public utility and component event flow.

**Rationale:** A test that reuses the same meters-per-pixel formula or tile constant cannot detect another basis mismatch. Existing optional and development dependencies already permit the real viewport fixture.

**Alternatives Considered:** Continue relative-only output assertions (rejected: the existing suite missed the twofold error); mock viewport internals (rejected: does not validate library conventions).

### Decision 4: Keep grid behavior stable while strengthening its boundary coverage

**Choice:** Update `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts` for real world-width thresholds at zoom zero and nonzero: strictly below, equal to, and above `tileSize * 2 ** zoom`. Assert that global coverage bypasses unprojection and that normal, antimeridian, unavailable, and clamped-latitude paths remain unchanged.

**Rationale:** The grid implementation already follows the 512 basis; its test coverage must protect the shared invariant without turning this correction into a grid-feature change.

**Alternatives Considered:** Leave grid tests unchanged (rejected: allows future divergence); redesign grid bounds and seam handling (rejected: out of scope and overlaps completed coordinate-bound work).

### Decision 5: Update docs and a deterministic existing Storybook story

**Choice:** Correct `viewport/utils.ts` JSDoc, `viewport.docs.mdx`, and `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx`; use `packages/map-toolkit/src/viewport/viewport.stories.tsx` to demonstrate the corrected `ViewportSize` with fixed view-state inputs.

**Rationale:** All published formulas and examples must agree with the public utility. The existing story is the appropriate visual evidence; it does not require a new component or Storybook surface.

**Alternatives Considered:** Update only source code (rejected: leaves false consumer guidance); create a new docs tree or source mapping (rejected: the docs page already exists and `.index.json` has no viewport mapping to extend).

## Patterns to Follow

- Preserve the early-return validation and unit conversion/formatting sequence in `packages/map-toolkit/src/viewport/utils.ts`.
- Preserve per-map event-to-store flow in `packages/map-toolkit/src/viewport/store.ts` and existing `ViewportSize` rendering semantics in `viewport-size.tsx`.
- Follow `getViewportBounds` in `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` for world-coverage, antimeridian, and latitude-bound safeguards.
- Follow the colocated, explicit-Vitest-import style in `utils.test.ts`, `viewport-size.test.tsx`, and `viewport-utils.test.ts`.

## Patterns to Avoid

- Do not retain or introduce a separate 256-pixel tile basis in viewport sizing.
- Do not add a public export, modify generated root barrels, or change optional dependency metadata.
- Do not use the production meters-per-pixel formula as the sole test oracle.
- Do not add per-event loops, extra viewport lookups, unstable layer triggers, or new allocations to map update paths.

## Performance Implications

Map interactions target a 16.67 ms frame budget. `BaseMap` already allocates a viewport payload and performs a viewport lookup per event; grid layers already evaluate bounds once per render. The design replaces one module-level numeric basis and reuses a module-level constant, so `getViewportSize` retains its fixed arithmetic, conversion, and formatting work, while `getViewportBounds` retains O(1) work and its existing two-coordinate unprojection path for non-global views. No benchmark baseline exists; this is a correctness change with no expected allocation, loop, lookup, or dependency cost. Implementation review must confirm this before claiming a performance result.

## Risks / Trade-offs

- **[Approximation diverges from edge distances at low zoom, high latitude, or pitch]** -> Preserve the existing contract and test normal geometry against an independent tolerance; defer a geodesic-sizing redesign to a separately measured change.
- **[A future map-library convention changes]** -> Keep the named internal invariant near deck.gl shared code and retain real-viewport regression coverage.
- **[Stale examples remain outside the edited docs]** -> Search package and docs-site viewport content for the retired formula and validate the documented examples against the exported utility.
- **[A shared module accidentally becomes public]** -> Do not add it to any barrel or `package.json` export; run package export checks.

## Migration Plan

1. Add failing exact-output and real-geometry regression tests for viewport sizing, plus grid world-width threshold tests.
2. Introduce the private shared tile basis and update the viewport meter-per-pixel calculation without changing event or export contracts.
3. Update local JSDoc, package documentation, docs-site content, and the existing `viewport.stories.tsx` demonstration.
4. Add a patch changeset for `@accelint/map-toolkit` that describes corrected viewport-size dimensions.
5. Verify package tests and advisory development typecheck, then run the required root build, typecheck, test, lint, format, and applicable docs/Storybook checks. Roll back by reverting the patch if a downstream consumer exposes an unanticipated display dependency; no data migration is required.

## Open Questions

No unresolved questions. EM-498 records the decision to use the 512-pixel basis; the missing primary ADR is an evidence-location gap, not an implementation blocker.
