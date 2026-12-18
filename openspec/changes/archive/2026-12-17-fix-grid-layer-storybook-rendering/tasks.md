# Tasks

All paths are under `packages/map-toolkit` (`MT`) unless stated. Run `pnpm` commands from `MT` unless stated.

Scope is fixed by `design.md` (no unresolved Open Questions). Do not edit layer code, any `fiber.ts`, `package.json`, `vite.config.js`, `.storybook/*`, `tsdown.config.ts`, `tsconfig.dist.json`, `tsconfig.json` or any story file ((Decisions 1, 3 and 4)). Out of scope, to raise as separate follow-ups if seen: the `sideEffects` list, spec/docs/docblock drift, a CI job that builds Storybook, the 121 existing `typecheck:dev` errors in `*.test.ts` files, and any story failure other than `React is not defined`. There is no changeset (Decision 4).

## 1. Record baselines

Dependencies: none. Deliverable: recorded baselines. No production or config file changes in this group.

- [x] 1.1 [PKG:map-toolkit] Record baselines before any edit: the `pnpm typecheck:dev` error count (`pnpm typecheck:dev 2>&1 | grep -c 'error TS'`, expect 121, all in `*.test.ts`) and its wall time; `pnpm tsc --listFilesOnly -p tsconfig.dev.json | grep -c '\.stories\.tsx'` (expect 0); and a content hash of the existing build output (`find dist -type f \( -name '*.js' -o -name '*.d.ts' \) | sort | xargs shasum | shasum`). Test: the three numbers are written down for use in 2.2 and 4.1; if the error count is not 121, note the actual count and use it as the baseline instead.

## 2. Restore the story-to-tsconfig mapping (green) and typecheck stories

Dependencies: Slice 1 (1.1 baselines). Deliverable: stories are back in a typechecked program, and `ARCHITECTURE.md` describes the split correctly.

- [x] 2.1 [PKG:map-toolkit] Add `"./src/**/*.stories.tsx"` to `include` in `tsconfig.dev.json`, beside `"./src/**/*.test.tsx"`. Change nothing else in that file. Test: `pnpm tsc --listFilesOnly -p tsconfig.dev.json | grep -c '\.stories\.tsx'` prints 18 and the same command with `-p tsconfig.dist.json` prints 0 (stories stay out of the shipped-source program).
- [x] 2.2 [PKG:map-toolkit] Confirm stories add no type errors and that the story typing guards the layer props (depends on 2.1). Run `pnpm typecheck:dev`, then `pnpm typecheck`. Then, as a temporary experiment only, add `notAProp={1}` to the `<mgrsLayer>` in `src/deckgl/grid-layers/mgrs/layer.stories.tsx`, run `pnpm typecheck:dev` once, and revert the edit. Test: `typecheck:dev` reports the same error count as the 1.1 baseline with none in a `*.stories.tsx` file, and `pnpm typecheck` exits 0; the experiment run reports `TS2322 ... not assignable to type 'MGRSLayerProps'` on that story file; after the revert `git status --short` lists no `*.stories.tsx` file. Record the before and after `typecheck:dev` wall times.
- [x] 2.3 [PKG:map-toolkit] Correct `ARCHITECTURE.md` lines 29-30 so `tsconfig.dist.json` is described as shipped source (stories and tests excluded; `pnpm typecheck`) and `tsconfig.dev.json` as tests, test helpers, stories and `.storybook/*.tsx` (`pnpm typecheck:dev`, advisory). Write each description from the actual `include` and `exclude` of the two files and the `tsc --listFilesOnly` output, not from memory. Check the rest of `ARCHITECTURE.md` (including §8) for any other statement that puts stories in the dist program and fix it in the same edit. Test: `grep -n 'stories' ARCHITECTURE.md` shows no line that assigns stories to `tsconfig.dist.json`, each described file class matches the `--listFilesOnly` result for its program, and `pnpm run format:check` passes for the file. Depends on 2.1 only for the final wording, so it can run in parallel with Slice 3.

## 3. Verify the symptom in Storybook (manual)

Dependencies: Slice 2 (2.1). Deliverable: the six grid stories draw their grid and two other stories load, with no `React is not defined` error, recorded as evidence. This is a manual run by design (Decision 3); no automated browser test is added.

- [x] 3.1 [PKG:map-toolkit] Start `pnpm preview` (Storybook dev, port 6007) and load the six grid stories at 1280x720 in a browser (headless Chromium through Playwright, as the research did, or by hand): MGRS `Default` (zoom 9), `CustomColor` (zoom 5), `Interactive` (zoom 7), and GARS `Default`, `CustomColors`, `Interactive` (zoom 7). Do not use the existing `storybook-static` output (gitignored, built 2026-12-05 from different story code). Test: for every story the console has no `ReferenceError: React is not defined`; the Interactive stories show the story and not the Storybook error display and `#storybook-root` has children; the decorator stories show grid lines and labels over the basemap. Reference values if the deck.gl layers are inspected (research, centre -77.0369 / 38.9072): MGRS Default draws GZD 4 lines and 1 label and 10km 336 lines and 198 labels, with 100km empty; MGRS CustomColor draws GZD 48 lines and 12 labels; MGRS Interactive draws GZD 16 lines and 100km 75 lines; GARS draws 30-minute 256 lines and 128 labels. In each Interactive story, hovering a cell adds a `gridcell:hover` line to the story's log panel and clicking adds a `gridcell:click` line (log text, not the emitted `gridCell:*` bus names), and the click payload `mapId` equals that story's map id.
- [x] 3.2 [PKG:map-toolkit] Smoke-check two non-grid stories in the same session: the `SymbolLayer` decorator story, and one story from another feature directory such as `viewport` or `map-mode`. Then stop the Storybook process you started (by its task or process id) and remove any browser or temp output you created outside the repo. Test: neither story logs `React is not defined` and both render content; if any story fails for another reason, list the story and error as a separate finding and do not fix it here; `git status --short` shows no change outside the three files named in the design and no `storybook-static` change is staged.

## 4. Verification gate and changeset decision

Dependencies: Slices 1-3. Deliverable: the gate results recorded as evidence (build, typecheck, test, lint, format, `format:check`, `lint:fs`), an unchanged `dist` hash, and the no-changeset decision confirmed.

- [x] 4.1 [PKG:map-toolkit] Run the gate from the repo root in AGENTS.md order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`; then `pnpm run format:check` and `pnpm run lint:fs`. If `pnpm run format` or `pnpm run build` adds license headers or regenerates a barrel, keep only the new test file's header and revert nothing else without checking `git diff`. Test: every command exits 0; `pnpm typecheck:dev` in `MT` still matches the 1.1 baseline error count with none in stories; the content hash of `dist` from 1.1 is identical after the build (if it differs, diff the files and confirm the cause is unrelated to this change, because no file under `dist` should change); report the before and after `typecheck:dev` times from 2.2.
- [x] 4.2 [PKG:map-toolkit] Confirm no changeset is needed and hand off the evidence. Test: `git status --short` lists only `tsconfig.dev.json`, `ARCHITECTURE.md` and this change's `openspec/changes/fix-grid-layer-storybook-rendering/` files; no `.changeset/*.md` was added (Decision 4: config, test and docs only, no `dist` change, so no semver impact); nothing was committed or pushed. The final report lists each command run with pass or fail, the `typecheck:dev` before and after counts and times, the Storybook run results from 3.1 and 3.2, and the follow-ups left out of scope.

## Parallelization Strategy

The work is small and mostly sequential by nature (baseline, fix, verify, gate), so parallel gains are limited.

### Dependencies (Must Complete First)

- **Slice 2** must wait for task 1.1 (baselines), so the typecheck comparison has a reference.
- **Slice 3** must wait for task 2.1 (the `tsconfig.dev.json` edit), because Storybook compiles stories correctly only after it.
- **Slice 4** must wait for Slices 1-3, because the gate runs on the finished change.

**Independent tasks (can run in parallel):**
- Task 2.3 (`ARCHITECTURE.md`) and Slice 3 (manual Storybook run) touch different files and are independent → can run simultaneously after 2.1.
- Task 2.3 and task 2.2 are independent (docs vs typecheck) → can run simultaneously after 2.1.

**Sequential dependencies:**
- Task 2.2 before 3.1: 2.2 temporarily edits `src/deckgl/grid-layers/mgrs/layer.stories.tsx`, which 3.1 loads in Storybook. Finish and revert 2.2 first.

**Critical path:**
1.1 → 2.1 → 2.2 → 3.1 → 3.2 → 4.1 → 4.2 (fix, then the manual Storybook run, then the gate)

**Recommended implementation order:**
1. Slice 1: record baselines (1.1).
2. Task 2.1, then 2.2.
3. Task 2.3 in parallel with Slice 3 (3.1, 3.2).
4. Slice 4 (4.1, 4.2).
