# Tasks

## 1. Correct the XYZ tile contract end to end

**Deliverable:** Converter documentation and regression coverage consistently describe the existing `[x, y, z]` XYZ contract, and every documented example produces its stated bounds.

- [x] 1.1 [PKG:converters] [PKG:apps-docs] Align `ZxyTuple` comments, `zxyToBbox` JSDoc, the converters README, and the indexed API MDX page with the implemented top-origin `[x, y, z]` XYZ convention and `[west, south, east, north]` output; include executable examples with deterministic numeric bounds and refresh that page's `.index.json` metadata.
- [x] 1.2 [PKG:converters] Add strict regression assertions for the documented `[x, y, z]` tile input and exact zoom-10 bounds without changing tile calculations, validation, or addressing conventions.
- [x] Test: Run focused converters tests, verify documented examples match the strict expected bounds.

## 2. Make grid unavailability feedback accurate

**Deliverable:** CoordinateField gives accurate unavailable-grid feedback while retaining disabled copy actions and existing accessibility behavior.

- [x] 2.1 [PKG:geo] [PKG:design-toolkit] Correct stale geo validation comments and replace CoordinateField's pole-specific typed-grid-failure copy with one generic unavailable-grid message, while continuing to use `toMgrsParts` and `toUtmParts` as the availability authority.
- [x] 2.2 [PKG:design-toolkit] Add CoordinateField utility and component coverage for unavailable MGRS/UTM rows, including disabled copy actions, and add the `GridUnavailable` story without changing accessible names, keyboard operation, focus order, or clipboard guards.
- [x] Test: Run focused geo and CoordinateField tests for unavailable grid rows and confirm available coordinate formats remain actionable.

## 3. Stop rendering grids for unavailable viewports

**Deliverable:** Grid layers share geo's latitude limits and produce no rendered layers when viewport projection cannot determine bounds.

- [x] 3.1 [PKG:map-toolkit] Make `getViewportBounds` return an explicit unavailable state when projection cannot determine bounds, clamp valid viewport bounds with `GRID_LATITUDE_MIN` and `GRID_LATITUDE_MAX`, and have `BaseGridLayer` return `[]` before invoking renderers for unavailable bounds.
- [x] 3.2 [PKG:map-toolkit] Update viewport and grid-layer regression coverage so valid world, antimeridian, and ordinary viewport behavior remains unchanged after the unavailable-bounds branch.
- [x] Test: Run focused viewport and grid-layer tests covering unavailable projection, polar clamping, and existing MGRS/GARS behavior.

## 4. Integrate, release-note, and verify

**Deliverable:** The independently testable corrections are release-ready with complete repository verification evidence.

- [x] 4.1 [PKG:converters] [PKG:design-toolkit] [PKG:map-toolkit] Add patch changesets for the observable converter documentation, CoordinateField feedback, and grid-layer rendering corrections; do not add a separate changeset for the geo comment-only change.
- [x] 4.2 [PKG:converters] [PKG:geo] [PKG:design-toolkit] [PKG:map-toolkit] Run the repository verification gate after all slices and address regressions.
- [x] Test: Run `pnpm changeset status`, then `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and `pnpm run format`; report results and any intentionally regenerated files.

## Parallelization Strategy

### Independent slices (can run in parallel)

- Slice 1 (XYZ tile contract), Slice 2 (grid feedback), and Slice 3 (viewport bounds) affect separate packages and file sets, so they can be implemented concurrently.

### Sequential dependencies

- Slice 4 waits for Slices 1–3 because it creates release notes and runs the final integrated verification gate.

### Critical path

Slices 1–3 → Slice 4.

### Recommended implementation order

1. Implement Slices 1, 2, and 3 in parallel.
2. Implement Slice 4 after all three focused test suites pass.
