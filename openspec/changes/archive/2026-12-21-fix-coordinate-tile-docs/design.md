---
change: fix-coordinate-tile-docs
created_at: "2026-12-21T19:46:49Z"
started_at: "2026-12-21T19:49:37Z"
completed_at: "2026-12-21T19:57:19Z"
specs_touched: [coordinate-formatting, coordinate-grid-layers, api-doc-generation]
decisions:
  - id: D1
    choice: Treat [x, y, z] as the canonical tile tuple contract.
    rationale: The implementation, function JSDoc, and existing tests already use this order.
    alternatives: [Change the runtime order, support both orders, retain conflicting documentation]
  - id: D2
    choice: Use generic unavailable-grid feedback for typed grid failures.
    rationale: Geo exposes only a stable out-of-range reason.
    alternatives: [Add failure reasons to geo, infer failure conditions in CoordinateField, retain pole-specific feedback]
  - id: D3
    choice: Represent failed viewport projection as absent bounds.
    rationale: A zero-area bounds object cannot represent unprojection failure.
    alternatives: [Keep EMPTY_BOUNDS sentinel, use world bounds, catch failures in each renderer]
  - id: D4
    choice: Reuse geo grid-boundary constants in map-toolkit.
    rationale: Geo owns the inclusive MGRS and UTM latitude band.
    alternatives: [Retain literals, add a shared constants package]
  - id: D5
    choice: Preserve CoordinateField accessibility semantics.
    rationale: Copy controls must remain non-actionable for unavailable grid output.
    alternatives: [Hide unavailable rows, leave copy enabled]
---

# Design

## Current State

See `proposal.md` for motivation. The affected paths currently express the same established coordinate contracts inconsistently:

- `packages/converters/src/zxy-to-bbox/index.ts` calculates Web Mercator XYZ tiles in `[x, y, z]` order, but `ZxyTuple`, the converters README, and the API MDX page say `[z, x, y]`.
- `packages/geo/src/coordinates/utm/parts.ts` rejects non-finite or axis-invalid coordinates, grid latitudes outside inclusive `[-80, 84]`, and exact `+180°`. A stale antimeridian JSDoc comment conflicts with that validation sequence.
- CoordinateField converts a failed grid-parts result into the pole-specific `NOT_AVAILABLE_AT_POLES` message, including for `+180°`; invalid grid rows already disable copy in both the button and clipboard hook.
- `getViewportBounds` in map-toolkit clamps with duplicated numeric literals and returns zero-area `EMPTY_BOUNDS` when unprojection fails. `BaseGridLayer` then can pass those bounds to renderers rather than returning the empty layer array required for unavailable viewports.

```text
XYZ tile [x, y, z]
        |
        v
zxyToBbox -> [west, south, east, north]
        |
        +--> source JSDoc / README / API MDX / tests

[lat, lon] -> geo grid-parts result
                  | ok: true  -> CoordinateField segments and enabled copy
                  | ok: false -> unavailable grid row and disabled copy

viewport -> getViewportBounds -> BaseGridLayer -> grid renderers
              unavailable          |                (must not run)
                                   +--> []
```

## Desired End State

- Public converter documentation, source comments, executable examples, and tests consistently describe the existing `[x, y, z]` top-origin XYZ convention and resulting `[west, south, east, north]` bounds.
- Grid unavailability feedback accurately covers both latitude-band and eastern-antimeridian failures without changing grid conversion contracts or valid rows.
- Map grid layers use the geo-owned latitude constants and return no layers when viewport bounds are unavailable.
- Geo validation comments describe existing behavior accurately. No public API, projection calculation, tuple shape, or normalization behavior changes.

## Goals / Non-Goals

**Goals:**

- Correct documentation and regression coverage around the existing tile and coordinate contracts.
- Route unavailable viewport state explicitly to the existing empty-render result.
- Preserve CoordinateField keyboard operation, accessible names, focus order, and clipboard guards while improving its unavailable-grid feedback.

**Non-Goals:**

- Add tile validation or TMS support.
- Change UTM/MGRS limits, antimeridian conversion behavior, grid renderers, or coordinate exports.
- Introduce a new component, dependency, or shared abstraction.

## Patterns to Follow

- Use `toMgrsParts` and `toUtmParts` as the authoritative grid-availability result, following `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts`.
- Preserve the existing `BaseGridLayer.renderLayers()` empty-array flow when adapting `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts`.
- Generate and index API-page metadata using the existing `apps/docs/.index.json` mapping for `zxy-to-bbox.mdx`.

## Patterns to Avoid

- Do not infer MGRS/UTM availability from formatted strings or geodesy error text.
- Do not leave `EMPTY_BOUNDS` as a sentinel that is indistinguishable from a valid zero-area viewport.
- Do not duplicate `-80` or `84` outside `@accelint/geo` when applying grid viewport limits.
- Do not change the `zxyToBbox` function’s implementation to match obsolete `[z, x, y]` documentation.

## Resolved Decisions

### Decision 1: Treat `[x, y, z]` as the canonical tile tuple contract

**Choice:** Correct every converter-facing description and example to the already implemented column, row, zoom order; include deterministic numeric bounds in the documentation and strict regression assertions.

**Rationale:** The implementation, function JSDoc, and all existing test inputs already use this order. Reversing runtime interpretation would silently change a published utility’s behavior.

**Alternatives Considered:** Change the implementation to `[z, x, y]` (breaking behavioral change); support both orders (ambiguous and unsafe); retain conflicting documentation (continues incorrect consumer guidance).

### Decision 2: Use one generic unavailable-grid message for every typed grid failure

**Choice:** Replace pole-specific copy-popover feedback for `{ ok: false }` with wording that accurately states MGRS/UTM are unavailable for the coordinate, regardless of whether the cause is latitude, `+180°`, non-finite input, or a caught projection failure.

**Rationale:** Geo intentionally exposes only the stable `out-of-range` reason. A generic message is accurate without leaking implementation details or creating divergent client-side validation.

**Alternatives Considered:** Add failure reasons to geo (public-contract expansion); infer conditions in CoordinateField (duplicates geo policy); retain the pole-specific message (incorrect at `+180°`).

### Decision 3: Represent failed viewport projection as absent bounds

**Choice:** Have `getViewportBounds` distinguish unavailable bounds from a real `Bounds` value; have `BaseGridLayer` return `[]` before calling renderers when bounds are unavailable.

**Rationale:** A zero-area bounds object is valid data but cannot represent an unprojection failure. An explicit absent state satisfies the existing grid-layer requirement and prevents accidental renderer work.

**Alternatives Considered:** Keep `EMPTY_BOUNDS` and teach every renderer to recognize it (fragile); use world bounds (renders unrelated geometry); catch failures independently in renderers (duplicates control flow).

### Decision 4: Reuse geo grid-boundary constants in map-toolkit

**Choice:** Import `GRID_LATITUDE_MIN` and `GRID_LATITUDE_MAX` in the viewport utility for polar clamping.

**Rationale:** Geo owns the inclusive MGRS/UTM band; importing its existing exports prevents drift without changing the range.

**Alternatives Considered:** Retain literals (known duplication); add a new shared constants package (unnecessary public architecture change).

### Decision 5: Preserve CoordinateField accessibility semantics

**Choice:** Keep the existing invalid-row `isValid` state, disabled copy button, and clipboard guard. Add a component-level test for unavailable grid rows and a `GridUnavailable` CoordinateField story showing the generic message and disabled MGRS/UTM copy actions.

**Rationale:** The feedback text changes, but interaction remains non-actionable. Existing React Aria labels, focus order, and keyboard behavior must not regress.

**Alternatives Considered:** Hide unavailable rows (changes navigation and screen-reader context); leave copy enabled (permits invalid clipboard output).

## Performance Implications

Map grid rendering is frame-sensitive (16.67 ms budget). The new unavailable-bounds branch exits before renderer invocation and allocations, reducing rather than adding per-frame work. Importing constants replaces literals with module bindings and does not alter viewport geometry complexity. No performance trade-off or measurement is required because this change removes work on an error path rather than modifying normal rendering behavior.

## Risks / Trade-offs

- [Documentation/index metadata can drift from source] → Regenerate the existing API page and update its single `.index.json` entry together; validate the docs index.
- [Generic grid message may differ from established copy expectations] → Assert it for latitude and `+180°` failures in utility and component tests, while valid grid strings remain unchanged.
- [Changing viewport bounds return type can affect internal callers] → Update `BaseGridLayer` and all viewport utility tests; confirm the utility has no other consumers.
- [A source correction can require releases] → Add patch changesets for observable affected packages after implementation.

## Migration Plan

1. Land code, documentation, stories, tests, API-doc index metadata, and patch changesets in one release.
2. Consumers continue using existing APIs and obtain corrected behavior and guidance on upgrade; no migration steps are required.
3. Roll back by reverting the change if a consumer relies on the erroneous docs or unavailable-viewport rendering; no data migration or persisted state is involved.

## Open Questions

No unresolved questions.
