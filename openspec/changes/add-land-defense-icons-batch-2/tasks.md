# Tasks

Notes: extract the zip into a new empty directory outside the repo and keep any helper scripts in a different directory; never run anything from inside the extracted directory. Do not touch `humvee`, `anchor`, `general-station`, `svgr.config.mjs`, or root `src/index.ts`. Read `packages/icons/AGENTS.md` before editing. Open Questions 1 (license) and 5 (names) block merge, not implementation.

## 1. Truck end to end (proves the pipeline) [PKG:icons] [PKG:design-toolkit]

- [x] 1.1 [PKG:icons] Extract the zip to an empty temp directory and record each source's viewBox, path bounds and fill. Normalize `truck.svg` by translation (native size, no scaling) into `viewBox="0 0 24 24"` with fill `#898989`, write it to `packages/icons/src/svg/truck.svg`, and note the offset applied.
  Test: bounds of the path are within 0 to 24 on both axes; the file has one `<path>`, no stroke, no transform, no `#C3C5C7`; it renders centered at 12, 16, 20 and 24px.
- [x] 1.2 [PKG:icons] Run `pnpm generate:icons` in `packages/icons` and the package index step. Depends on 1.1.
  Test: `git status` shows only `src/svg/truck.svg`, `src/icons/truck.tsx` and an added line in `src/icons/index.ts`; the generated `.tsx` has `fill="currentColor"`, root `viewBox="0 0 24 24"`, no `width`/`height`, `title`/`titleId` props, no `aria-hidden` or `role`, and no `#C3C5C7`.
- [x] 1.3 [PKG:design-toolkit] Add `{ name: 'truck', icon: <Icon.Truck /> }` to `'map dynamic'` in `packages/design-toolkit/src/icons/catalog.tsx`, keeping loose alphabetical order. Depends on 1.2.
  Test: `pnpm tsc --noEmit -p tsconfig.dist.json` passes in `packages/design-toolkit` and the `Foundation/Icons` story shows `truck` once.

## 2. Remaining four icons [PKG:icons] [PKG:design-toolkit]

Depends on slice 1 (reuse the proven normalization and generation steps).

- [x] 2.1 [PKG:icons] Normalize `air-defense-artillery`, `troops`, `communication-site` and `military-installation` the same way. First read each path's data to confirm it is closed, and preserve the `fill-rule`/`clip-rule` evenodd on `air-defense-artillery` (check it survives SVGO).
  Test: for each file, bounds within 0 to 24, single path, no stroke or transform, fill `#898989`; the evenodd artwork renders without filled holes at 12 to 24px.
- [x] 2.2 [PKG:icons] Run `pnpm generate:icons` and the index step.
  Test: diff is only 4 new `.svg`, 4 new `.tsx` and 4 added lines in `src/icons/index.ts`; `grep -r "C3C5C7" packages/icons/src` finds only the pre-existing `slash.svg`; no existing icon file changed.
- [x] 2.3 [PKG:design-toolkit] Add `air-defense-artillery` and `troops` to `'map dynamic'`, and `military-installation` and `communication-site` to `'map static'` in `catalog.tsx`.
  Test: `tsc -p tsconfig.dist.json` passes in design-toolkit; all five names appear exactly once in the catalog and `comms`, `convoy`, `humvee` entries are unchanged.

## 3. Docs counts [PKG:icons] [PKG:docs]

- [x] 3.1 [PKG:icons] Update the hard-coded "230+" counts in `packages/icons/README.md` (lines 3 and 137) to match the real total (264) or neutral wording.
  Test: `grep -n "230+" packages/icons/README.md` returns nothing; the stated count equals the number of files in `src/svg`.
- [x] 3.2 [PKG:docs] Fix the "268" count in `apps/docs/content/docs/packages/icons/index.mdx` (and its `.index.json` description only if it repeats the count). Leave the `.index.json` path mismatch alone.
  Test: the page states the same count as the README and `src/svg`.

## 4. Verification gate and changeset [PKG:icons] [PKG:design-toolkit]

Depends on slices 1 to 3.

- [x] 4.1 [PKG:icons] Add `.changeset/<name>.md` with `"@accelint/icons": minor` and no design-toolkit entry. Run `pnpm run build` and then count each layer.
  Test: `src/svg`, `src/icons`, root exports, `package.json` `exports` icon keys, `dist/*.js` and `dist/*.d.ts` each give 264; `package.json` `exports` diff is only 5 added keys in code-point order with `./package.json` last; root `src/index.ts` and the 259 existing icons are unchanged in `git status`.
- [ ] 4.2 Run the gate in order: `pnpm run build`, `pnpm tsc --noEmit -p tsconfig.dist.json` in `packages/design-toolkit` and `packages/map-toolkit`, `pnpm run test`, `pnpm run lint`, `pnpm run format`, then `pnpm run format:check`, `lint:fs`, `lint:deps`, `lint:package`.
  Test: all pass; review `git status` after build and format to confirm they regenerated nothing unexpected; confirm design-toolkit `dist` does not contain the catalog or new icon names; report any step that could not be run.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 2** must wait for Slice 1 (it reuses the proven normalization and generation steps).
- **Slice 4** must wait for Slices 1-3 (it counts every layer and runs the full gate).

**Independent tasks (can run in parallel):**
- Slice 2 and Slice 3 are independent → can implement simultaneously after Slice 1 (Slice 3 only edits README and docs; Slice 2 edits icon sources and the catalog)

**Sequential dependencies:**
- Slice 1 before Slice 2 because Slice 1 proves the SVG normalization and `pnpm generate:icons` path on one icon.
- Slices 1-3 before Slice 4 because the 264 count and the gate need all files in place.

**Critical path:**
Slice 1 → Slice 2 → Slice 4

**Recommended implementation order:**
1. Implement Slice 1 (truck end to end).
2. Implement Slices 2 and 3 in parallel (remaining four icons; doc counts).
3. Implement Slice 4 (changeset and verification gate).

## Workflow follow-up

- Before merge: obtain written license and provenance confirmation for the artwork (Open Question 1) and confirm final names (Open Question 5).
- Humvee, `anchor` and `general-station` decisions (Open Questions 2 and 4) need a human; they would be a separate change.
- Archive with `accelint-qrspi-archive`, which reconciles the stale 259 totals in `land-defense-icons`.
