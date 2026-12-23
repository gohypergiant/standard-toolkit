# Proposal

## Why

Coordinate tuples cross package boundaries in two incompatible orders: geodesy accepts `[longitude, latitude]`, while UTM/MGRS parts accept `[latitude, longitude]`. Because TypeScript treats their labeled tuple types as structurally interchangeable, a swapped tuple can pass validation and return plausible but wrong results; focused golden-value regressions are needed now to make that boundary observable.

## What Changes

- Add order-sensitive, absolute-value regression tests for `@accelint/geo` geodesy distance and initial bearing, using known coordinates and swapped-order counterexamples.
- Add exact UTM and MGRS parts regressions for correctly and incorrectly ordered New York values, proving that both orders can be valid numeric inputs while producing distinct grid references.
- Add consumer seam tests in `@accelint/map-toolkit` and `@accelint/design-toolkit` that assert their existing order conversions preserve correct geodesy, cursor-grid, CoordinateField callback, display, and paste outcomes.
- Preserve all runtime behavior, public APIs, tuple types, exports, formatting, accessibility behavior, and map hot-path work. No branded tuples, object overloads, new conversion adapters, or coordinate-normalization changes are included.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `coordinate-formatting`: add regression scenarios that make the existing `[lat, lon]` grid-parts contract and consumer order conversion verifiable with exact, order-sensitive values.
- `bearing-range-measurement`: add regression scenarios that make the existing `[lon, lat]` geodesy and drag-measurement contracts verifiable with known distance and initial-bearing values.

## Impact

- **Workspace packages:** `@accelint/geo`, `@accelint/map-toolkit`, and `@accelint/design-toolkit`; tests and OpenSpec artifacts only.
- **Known monorepo dependents:** map-toolkit and design-toolkit consume geo; map-toolkit's cursor and measurement flows exercise geo geodesy/grid formatting. No dependency, export, or production-source changes are expected.
- **Public API and semver:** no published public API changes and no breaking changes.
- **Out of scope:** tuple branding, public object overloads, automatic tuple-order detection, changing grid or geodesy validation/range behavior, formatting changes, performance optimizations, and production-code refactors.
- **Changeset:** none; this is a tests-and-specification-only change.
