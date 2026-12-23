# Tasks

Package-specific slices below follow independently testable public boundaries, not implementation layers. Each slice tightens only the owner’s existing tests and preserves runtime behavior.

## 1. Direct geo tuple-contract regression

**Deliverable:** Geo’s public geodesy and grid-parts contracts have independent, order-sensitive regression coverage.

- [x] 1.1 [PKG:geo] Add paired, order-sensitive golden assertions to the existing geodesy and grid-parts tests: London `[-0.1278, 51.5074]` to Paris `[2.3522, 48.8566]` must retain the longitude-first distance of about `343556` m and initial bearing of about `148.1°`, while their swapped tuples retain distinct finite values; New York `[40.7128, -74.006]` must retain exact latitude-first UTM/MGRS parts and rendered strings, while `[-74.006, 40.7128]` retains its distinct successful zone-`37` southern result. Preserve the existing zero, invalid, antimeridian, and grid-band boundary coverage without modifying production code. **Dependencies:** None.
  Test: Run `pnpm --filter @accelint/geo test`; verify the correct-order values, swapped-order counterexamples, typed grid results, `+180` rejection, and inclusive `-80`/`84` grid-band cases pass.

## 2. Map cursor and drag-measurement seam regression

**Deliverable:** Map cursor and drag measurement inputs retain their documented coordinate order through real geo consumers.

- [x] 2.1 [PKG:map-toolkit] Extend the existing cursor formatter and measurement tests so New York longitude-first input `[-74.006, 40.7128]` renders the exact expected grid strings after the cursor path constructs its internal `[lat, lon]` tuple, and the real drag-event path retains known longitude-first distance, bearing, and any needed measurement-label golden outputs. Use existing formatter, bus-payload, and layer test helpers; do not add adapters, mocks for geo, or hot-path production work. **Dependencies:** None; this slice independently consumes the geo contract established by 1.1.
  Test: Run `pnpm --filter @accelint/map-toolkit test`; verify exact cursor MGRS/UTM output, absolute drag-measurement distance and bearing, existing zero/non-finite behavior, and antimeridian label/path coverage pass.

## 3. CoordinateField value and grid-paste seam regression

**Deliverable:** CoordinateField grid conversions and complete pastes deliver precise `{ lat, lon }` values through existing user-facing paths.

- [x] 3.1 [PKG:design-toolkit] Replace the existing conditional or truthy New York MGRS/UTM conversion and complete-paste assertions with exact display segment arrays and `{ lat: 40.7128, lon: -74.006 }` callback values using the established grid-precision tolerance. Keep the current React Aria group semantics, accessible segment labels, keyboard navigation, focus restoration, and error-feedback behavior unchanged. **Dependencies:** None; this slice independently verifies the CoordinateField `{ lat, lon }` boundary and real geo grid conversions.
  Test: Run `pnpm --filter @accelint/design-toolkit test`; verify exact MGRS/UTM segments, parsed callback latitude/longitude values within the documented tolerance, invalid/out-of-range handling, and existing keyboard/accessibility tests pass.

## 4. Cross-workspace verification and change record

**Deliverable:** The independently tested package seams are validated together without unintended runtime or dependency changes.

- [x] 4.1 [PKG:workspace] Review the completed package slices together to confirm all changes are tests and OpenSpec artifacts only, with no public API, runtime, accessibility, or map-hot-path change. Run the repository verification gate in order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and `pnpm run format`. If source code changed unexpectedly, create a changeset; otherwise record that no changeset is required for this tests-and-specification-only change. **Dependencies:** 1.1, 2.1, and 3.1.
  Test: Verify every verification-gate command passes, inspect the resulting diff for only intentional test/artifact changes and formatter-generated files, and confirm a changeset was created if and only if source changed.

## Parallelization Strategy

### Dependencies (Must Complete First)

- No package slice must complete before another; each owns an independent existing test boundary.

**Independent tasks (can run in parallel):**
- Slices 1, 2, and 3 can run in parallel because they modify separate packages and add only local golden-value assertions.

**Sequential dependencies:**
- Slice 4 follows Slices 1–3 because it verifies their combined workspace state and records the changeset decision.

**Critical path:**
Slices 1, 2, and 3 → Slice 4 (the repository gate must assess the completed package changes together).

**Recommended implementation order:**
1. Implement Slices 1, 2, and 3 in parallel.
2. Implement Slice 4 after the package slices are ready.
