# Tasks

## 1. Correct the operator viewport-size readout [PKG:map-toolkit]

**Dependencies:** None.

**Deliverable:** `getViewportSize` and `ViewportSize` return a verified, correctly scaled ground-size readout for a real map viewport without changing their public API.

- [x] 1.1 Add failing utility and component regression coverage for the fixed 800 × 600, zoom 5, latitude 37 viewport, including the `844 x 633 NM` result, fractional zoom, supported units and localized formatting, unavailable fallbacks, and crossed-antimeridian bounds. Use a real `WebMercatorViewport`, unprojected viewport edges, and an independent ground-distance oracle so the test detects a tile-basis mismatch; do not reuse production meters-per-pixel math. Test: confirm the new assertions fail with the current 256-pixel calculation, then run `pnpm --filter @accelint/map-toolkit test -- src/viewport/utils.test.ts src/viewport/viewport-size.test.tsx` after implementation.
- [x] 1.2 Add the private 512-pixel Web Mercator tile constant under `packages/map-toolkit/src/deckgl/shared/` and update the viewport-size calculation to derive its zero-zoom meter scale from Earth circumference and that constant. Preserve the public API, event/state flow, early validation, center-latitude approximation, unit conversion, rounding, localization, and CSS-class behavior. Test: run `pnpm --filter @accelint/map-toolkit test -- src/viewport/utils.test.ts src/viewport/viewport-size.test.tsx` and verify the exact standard-view output is `844 x 633 NM`.

## 2. Protect grid globe-threshold behavior [PKG:map-toolkit]

**Dependencies:** Task group 1, which introduces the private shared tile basis.

**Deliverable:** Grid layers retain correct global-coverage detection at the same verified Web Mercator world-width threshold as the viewport readout.

- [x] 2.1 Extend grid viewport-bound tests for strictly below, equal to, and above `tileSize * 2 ** zoom` at zoom 0 and a nonzero zoom. Assert that equal-to and greater-than-world widths use global bounds without unprojecting, while the normal path preserves antimeridian handling, unavailable-result/error behavior, and grid latitude clamping. Test: run `pnpm --filter @accelint/map-toolkit test -- src/deckgl/grid-layers/shared/viewport-utils.test.ts`.
- [x] 2.2 Replace the grid world-width literal with the private shared tile basis without changing its O(1) globe-threshold logic or non-global unprojection path. Confirm no public export, optional-dependency metadata, viewport event payload, layer trigger, allocation, or lookup is added. Test: run `pnpm --filter @accelint/map-toolkit test -- src/deckgl/grid-layers/shared/viewport-utils.test.ts` and inspect the affected update/render paths for unchanged event and layer behavior.

## 3. Publish reproducible viewport guidance [PKG:map-toolkit] [PKG:docs]

**Dependencies:** Task group 1, which establishes the corrected output values.

**Deliverable:** Published viewport documentation and the existing interactive story reproduce the corrected readout with fixed inputs.

- [x] 3.1 Update `viewport/utils.ts` JSDoc, `packages/map-toolkit/src/viewport/viewport.docs.mdx`, and `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx` to use the 512-pixel formula and reproducible inputs whose results match the corrected public utility. Keep the existing docs-site page; do not add a documentation tree or source mapping. Test: evaluate every documented fixed-input example through `getViewportSize` and verify its displayed string matches the documentation.
- [x] 3.2 Configure the existing `viewport.stories.tsx` story with a fixed view state that demonstrates the corrected `ViewportSize` output while preserving the existing map interaction and accessibility behavior. Test: run the map-toolkit Storybook/build check available in package scripts and confirm the rendered story uses the documented fixed geometry and corrected readout.

## 4. Release-ready integration verification [PKG:map-toolkit] [PKG:docs]

**Dependencies:** Task groups 1, 2, and 3.

**Deliverable:** A release-ready, scope-checked patch with a changeset and verification evidence for the corrected public readout.

- [x] 4.1 Add a patch changeset for `@accelint/map-toolkit` that describes the corrected viewport-size dimensions, review the diff for scope and public-surface preservation, and run the required verification gate. Test: run, in order, `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and `pnpm run format`; also run `pnpm --filter @accelint/map-toolkit typecheck:dev`, applicable docs/Storybook checks, `pnpm run format:check`, `pnpm run lint:fs`, `pnpm run lint:deps`, `pnpm run lint:rac`, `pnpm run lint:package`, and `pnpm run typecheck:scripts`.

## Parallelization Strategy

### Dependencies (Must Complete First)

- Slice 1 establishes the corrected shared basis and verified public readout; slices 2 and 3 start only after it completes.

**Independent tasks (can run in parallel):**

- Slice 2 protects grid globe-threshold behavior, and slice 3 updates viewport guidance and the story. They affect separate source areas after slice 1 establishes the corrected value.

**Sequential dependencies:**

- Slice 4 must complete after slices 1–3 because it creates release evidence for their combined source, test, documentation, and story changes.

**Critical path:**

Slice 1 → Slice 2 or Slice 3 → Slice 4.

**Recommended implementation order:**

1. Implement slice 1 and confirm the corrected readout.
2. Implement slices 2 and 3 in parallel once slice 1 is complete.
3. Implement slice 4 after the independent slices are complete.
