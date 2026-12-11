# Tasks

Slices run in order. Finish each task's `Test:` before starting the next task, and each slice's tests before starting the next slice. "Scratch clone" means a throwaway `git clone` or copy of the working tree under `/tmp`, installed with `pnpm install --frozen-lockfile`. Nothing is committed or pushed. Verification results from every task go into the PR description verification record.

Slice dependencies: 1 gates everything. 2 needs 1. 3 needs 2.3 (the root `generate` task). 4 needs 2.3, and 4.3 also needs 3.1. 5 needs 2, 3 and 4.

## 1. Approvals, baseline and feasibility spikes

This slice proves the two design fallbacks (Decision 9 and Decision 6) before any repo file changes. It is a thin slice on purpose, so a failed spike stops the work early.

Deliverable: approval recorded, a stored "before" baseline, and both design fallbacks (Decision 9 and Decision 6) either confirmed unnecessary or triggered.

- [x] 1.1 [PKG:root] [PKG:ntds] Get explicit approval for the edits `AGENTS.md` gates: the root `turbo.json` change (new `generate` task, `build` gains `generate`; all packages see a new `generate` task node, only ntds, icons and design-foundation have a script), the ntds `@accelint/smeegl: workspace:*` devDependency (rationale: Decision 5), and the `openspec/config.yaml` and `ARCHITECTURE.md` build-orchestration wording updates.
  Test: approval is recorded in the conversation or PR description. Tasks 2.1, 2.3 and 2.8 do not start before it exists.

- [x] 1.2 [PKG:ntds] [PKG:icons] [PKG:design-foundation] Capture the "before" baseline from the unmodified HEAD in a scratch clone: run `pnpm run build` once, restore `packages/ntds/src/core/index.ts` and `packages/ntds/src/spritesheets/masked.{json,png,ts}` to the committed files (`git checkout`) and re-run `pnpm exec tsdown` in `packages/ntds`, so ntds `dist` is built from the committed barrel order and the committed spritesheet (the current pipeline rewrites `masked.*` when `spreet` is installed, and tsdown copies them into `dist/spritesheets`), then store each package's `dist/**` file list with checksums and its `package.json` `exports` keys outside the repo. Also record `git status --porcelain` after the first build (expected: `packages/ntds/src/core/index.ts`, plus `masked.*` when `spreet` is on `PATH`), the output of `spreet --version`, and the wall time of `pnpm turbo run index --filter=@accelint/ntds`.
  Test: the baseline directory holds a sorted checksum list for `dist/**` and an `exports` key list for each of the three packages, plus the two recorded timings and status outputs, and the `spreet` version. Task 5.1 and 5.4 read these files.

- [x] 1.3 [PKG:root] Spike S1, cache restore over tracked files. In a scratch Turbo fixture that mirrors the planned `generate` task (explicit `inputs` that exclude the output directory, `outputs` set to that directory, a script that rewrites tracked files), check three cases: (a) a cache hit rewrites a hand-edited output file to the cached bytes, (b) a cache hit over unmodified tracked outputs leaves `git status` clean, (c) editing only an output file does not change the task hash.
  Test: all three cases pass and the result is noted in the PR description. If (a) or (b) fails, apply the Decision 9 fallback (`cache: false` on `generate`) in tasks 2.3, 2.4, 3.2 and 4.2, and revise the spec scenarios "Immediate second build", "Source asset changes" and "Generated file edited by hand" with `openspec-update-change` before continuing.

- [x] 1.4 [PKG:ntds] Spike S2, Biome export order. Independent of 1.1 to 1.3. In a scratch clone with a current smeegl `dist` (`pnpm run pre-build`), run `pnpm --filter @accelint/ntds exec smeegl --in ./icons/core --out ./src/core --target REACT`, then `pnpm --filter @accelint/ntds run license`, then `pnpm --filter @accelint/ntds run check --linter-enabled=false`. Repeat after adding `aa-a.svg`, `mm-c.svg` and `zz-b.svg` (any valid SVG body) to `icons/core`.
  Test: `git diff --exit-code packages/ntds/src/core` is empty for the first run, and `src/core/index.ts` exports the three new icons in the order `aa-a`, `mm-c`, `zz-b` for the second run. If either check fails, apply the Decision 6 fallback (sort in `tooling/smeegl/src/build-react-files.ts`). That fallback needs fresh approval for `tooling/*` and a patch changeset for smeegl, so stop and ask before editing it. Linux read order cannot be run locally and is recorded as a remaining gap.

## 2. NTDS core icons, end to end

Deliverable: one `pnpm run build` takes a new `icons/core` SVG to `src/core`, `src/index.ts` and `dist`, on a clean checkout, with smeegl built from current source. Depends on: 1.1, 1.3, 1.4.

- [x] 2.1 [PKG:ntds] Add `"@accelint/smeegl": "workspace:*"` to `packages/ntds/package.json` `devDependencies` (keep the existing key order that syncpack expects) and run `pnpm install`. Depends on: 1.1.
  Test: the `pnpm-lock.yaml` diff is limited to the ntds importer gaining the smeegl link, `packages/ntds/node_modules/.bin/smeegl` exists, and `pnpm run lint:deps` and `pnpm run lint:package` pass.

- [x] 2.2 [PKG:ntds] In `packages/ntds/package.json`, rename `build:icons:color` to `generate:core`, rename `build:icons:masked` to `generate:masked` and append `&& pnpm run license && pnpm run check --linter-enabled=false` to it, add `generate` = `pnpm run generate:core && pnpm run license && pnpm run check --linter-enabled=false`, and set `build` to `pnpm tsdown`. Depends on: 2.1, 1.4.
  Test: after `pnpm run pre-build` (the working copy's smeegl `dist` can be stale), `pnpm --filter @accelint/ntds run generate` exits 0 and leaves `git status --porcelain` empty on a clean tree. `pnpm --filter @accelint/ntds run build` runs only tsdown. `rg "build:icons:(color|masked)"` finds nothing outside implementation and current documentation surfaces; exclude `EPISTEMIC-MAP.md`, `openspec/changes/**`, archived OpenSpec changes, and `CHANGELOG.md` files.

- [x] 2.3 [PKG:root] In root `turbo.json`, add a `generate` task with no `dependsOn` and default caching, and add `generate` to `build.dependsOn`. Also create `packages/design-foundation/turbo.json` with `"extends": ["//"]` first and `generate` set to `dependsOn: ["^build"]` only. design-foundation's generators import `@accelint/converters` and `@accelint/predicates` from `dist`, and its existing `generate` script becomes a task here, so without this edge it could run before those packages are built on a cold tree. Task 4.2 adds inputs and outputs to the same file. Depends on: 1.1.
  Test: `pnpm turbo run build --filter=@accelint/ntds --dry=json` shows `@accelint/ntds#generate` as a dependency of `@accelint/ntds#build`. Packages without a `generate` script show command `<NONEXISTENT>` and run nothing. `pnpm turbo run build --filter=@accelint/design-foundation --dry=json` lists `@accelint/converters#build` and `@accelint/predicates#build` before `@accelint/design-foundation#generate`. In a scratch clone with no `dist` anywhere, `pnpm turbo run build --filter=@accelint/design-foundation` succeeds. Until task 4.1, design-foundation's `generate` runs twice per build (as this task and inside its `build` script), which is idempotent.

- [x] 2.4 [PKG:ntds] Create `packages/ntds/turbo.json` with `"extends": ["//"]` first. `generate`: `dependsOn: ["^pre-build"]`, `inputs: ["icons/core/**", "biome.json", "$TURBO_ROOT$/biome.json", "$TURBO_ROOT$/tooling/biome-config/*.json", "$TURBO_ROOT$/scripts/license.js", "$TURBO_ROOT$/scripts/license.mjs"]`, `outputs: ["src/core/**"]`. `index`: `dependsOn: ["generate"]`. Keep the listed explicit inputs as the cache-key documentation; package `turbo.json` must remain strict JSON. Depends on: 2.1, 2.2, 2.3.
  Test: `pnpm turbo run build --filter=@accelint/ntds --dry=json` lists `@accelint/smeegl#pre-build`, `@accelint/ntds#generate`, `@accelint/ntds#index` and `@accelint/ntds#build` in that dependency order. The `generate` input list contains no `src/**` or `icons/masked/**` file. `pnpm turbo run index --filter=@accelint/ntds --dry=json` adds only `smeegl#pre-build` and `ntds#generate`, with no other package's `generate`.

- [x] 2.5 [PKG:ntds] Verify the clean-tree scenarios in a scratch clone with the change applied and `spreet` hidden from `PATH` (it is installed on this machine, so run with a `PATH` that excludes its directory): cold `pnpm install` then `pnpm run build`, then a second `pnpm run build`. Depends on: 2.4.
  Test: the first build exits 0 and `git status --porcelain` shows only this change's own edits (no `packages/ntds/src/core/index.ts` reorder, `masked.json`, `masked.png` and `masked.ts` unchanged). The second build reports a cache hit for `smeegl#pre-build`, `ntds#generate` and `ntds#build`. Covers the spec scenarios "Cold build on a clean checkout", "Immediate second build" and "Build without spreet installed".

- [x] 2.6 [PKG:ntds] Verify the change scenarios in the same scratch clone: (a) add `icons/core/zz-test.svg` and run `pnpm run build` once, (b) edit one existing core SVG, (c) hand-edit `src/core/air-friend.tsx`, (d) add `aa-a.svg`, `mm-c.svg` and `zz-b.svg`. Remove every temporary file and revert the `exports` key afterwards. Depends on: 2.5.
  Test: (a) `src/core/zz-test.tsx` exists, `src/core/index.ts` and `src/index.ts` both export `SvgZzTest`, and `dist/index.js` contains it after one build. (b) `ntds#generate` reports a cache miss. (c) after `pnpm run build`, `git diff packages/ntds/src/core/air-friend.tsx` is empty. (d) exports appear in the order `aa-a`, `mm-c`, `zz-b`. Covers "New NTDS core icon appears after one build", "Source asset changes", "Generated file edited by hand" and "Export order does not depend on directory read order".

- [x] 2.7 [PKG:ntds] Verify generator freshness in fresh scratch clones: (a) `pnpm install --ignore-scripts` then `pnpm run build`, (b) make `tooling/smeegl/dist` stale (build it with a temporary extra `import type { JSX }` line in `src/utils/merge-svg-into-react-template.ts`, then revert the source edit) and run `pnpm run build`, (c) `spreet` is installed on this machine, so record `spreet --version` (it is unpinned, and the committed `masked.png` predates it). First run `pnpm --filter @accelint/ntds run generate:masked` with no SVG change and record whether the `masked.json` or `masked.png` bytes change. That is information for Decision 7, not a failure. Then add a test SVG to `icons/masked` and rerun. Then run it once more with a `PATH` that excludes `spreet`'s directory. Depends on: 2.4.
  Test: (a) completes with no `MODULE_NOT_FOUND` for `tooling/smeegl/dist/main.mjs`. (b) smeegl is rebuilt before `ntds#generate` and `git status` shows no change to `packages/ntds/src/core/*.tsx`. (c) with the test SVG, `masked.json`, `masked.png` and `masked.ts` change to include the new sprite id, `masked.ts` has the license header and `masked.json` matches Biome formatting. With `spreet` hidden from `PATH`, `masked.*` stay unchanged and `git status` is clean. Restore `masked.*` and remove the test SVG afterwards. Covers "Explicit masked regeneration". If (c) cannot be run, record that scenario as unverified in the PR description.

- [x] 2.8 [PKG:ntds] [PKG:root] Update docs owed by this slice. `apps/docs/content/docs/packages/ntds/index.mdx` ("add new symbols" steps): core icons need only `pnpm build`, masked icons need `pnpm --filter @accelint/ntds run generate:masked` (requires `spreet`), and the separate `pnpm index` step goes away. `packages/ntds/AGENTS.md` and `packages/ntds/ARCHITECTURE.md`: name `generate` and `generate:masked` and say masked generation is manual. Root `ARCHITECTURE.md` section 6 "Build orchestration" (add the `generate` task, per-package `turbo.json`, the `license` to `index` edge, and correct the stale pre-commit and pre-push sentence to match `lefthook.yml`) and section 8 "Generated code". `openspec/config.yaml` "Build orchestration" and the lefthook lines. Depends on: 2.4, 1.1. Do not add pages, so `apps/docs/.index.json` stays unchanged.
  Test: every command the edited files name exists as a script (`rg` the names, then read `packages/ntds/package.json` and `turbo.json`), `index.mdx` has no `pnpm index` step for core icons, `git diff --stat apps/docs/.index.json` is empty, and `pnpm run format:check` and `pnpm run lint:fs` pass. Covers "NTDS docs name the right commands".

## 3. SVGR icons, end to end

Deliverable: one `pnpm run build` takes a new `packages/icons/src/svg` file to `src/icons`, the icons barrel and `dist`, without changing any existing icon. Depends on: 2.3.

- [x] 3.1 [PKG:icons] In `packages/icons/package.json`, add `generate` = `pnpm generate:icons && pnpm run license && pnpm run check --linter-enabled=false` (keep `generate:icons` as the raw svgr step) and set `build` to `pnpm tsdown`. Depends on: 2.3.
  Test: `pnpm --filter @accelint/icons run generate` exits 0 and `git diff --exit-code packages/icons/src` is empty on a clean tree. `pnpm --filter @accelint/icons run build` runs only tsdown and leaves `git status` clean.

- [x] 3.2 [PKG:icons] Create `packages/icons/turbo.json` with `"extends": ["//"]` first. `generate`: `inputs: ["src/svg/**", "src/template.js", "svgr.config.mjs", "biome.json", "$TURBO_ROOT$/biome.json", "$TURBO_ROOT$/tooling/biome-config/*.json", "$TURBO_ROOT$/scripts/license.js", "$TURBO_ROOT$/scripts/license.mjs"]`, `outputs: ["src/icons/**"]`. Keep the listed explicit inputs as the cache-key documentation; package `turbo.json` must remain strict JSON. Depends on: 3.1.
  Test: `pnpm turbo run build --filter=@accelint/icons --dry=json` lists `@accelint/icons#generate` before `@accelint/icons#build`, and the `generate` input list contains no `src/icons/**` file. A second `pnpm run build` reports cache hits for both tasks, and editing one `src/svg` file makes `icons#generate` miss.

- [x] 3.3 [PKG:icons] Verify the scenarios in a scratch clone: add `src/svg/zz-test.svg` (`viewBox="0 0 24 24"`, `currentColor` fill) and run `pnpm run build` once, then compare existing files with the 1.2 baseline. Remove the test files afterwards. Depends on: 3.2, 1.2.
  Test: `src/icons/zz-test.tsx` exists, `src/icons/index.ts` exports it and `dist/zz-test.js` and `dist/zz-test.d.ts` exist after one build. `git diff --stat` shows no modified existing `.svg` or `.tsx`. `src/icons/radar.tsx`, `src/svg/radar.svg` and `dist/radar.js` match the committed or baseline checksums. `pnpm run lint:package` passes. Covers "New SVGR icon appears after one build" and "Existing icons stay byte-identical", and keeps the `land-defense-icons` scenarios passing.

- [x] 3.4 [PKG:icons] Fix `packages/icons/README.md`: "Build Process" lists `pnpm generate:icons`, `license` and `check --linter-enabled=false` as the `generate` script, and `tsdown` as the `build` script, matching `package.json` (it currently lists `format` as step 4). "Adding New Icons" tells the contributor that `pnpm build` runs generation. Depends on: 3.1.
  Test: each command in the README exists in `packages/icons/package.json` and the step order matches the scripts. `pnpm run format:check` and `pnpm run lint:fs` pass.

## 4. design-foundation tokens and design-toolkit ordering, end to end

Deliverable: a token or variant change reaches `themes.css`, `variants.css` and the published CSS import chain (`dist/index.css` → `dist/theme.css` → `dist/tokens/themes.css`) in one build, and design-toolkit's CSS formatter never reads design-foundation or icons files mid-generation. Depends on: 2.3. Task 4.3 also depends on 3.1.

- [x] 4.1 [PKG:design-foundation] In `packages/design-foundation/package.json`, set `build` to `pnpm tsdown`. Leave `generate` (`gen:tokens`, `gen:variants`, `license`, `format`) as it is. Depends on: 2.3.
  Test: after building `@accelint/converters` and `@accelint/predicates`, `pnpm --filter @accelint/design-foundation run generate` exits 0 and leaves `git status` clean. `pnpm --filter @accelint/design-foundation run build` produces `dist/index.css` through tsdown alone.

- [x] 4.2 [PKG:design-foundation] Extend the `packages/design-foundation/turbo.json` that task 2.3 created. It already has `"extends": ["//"]` first and `generate` `dependsOn: ["^build"]` (the generators import `@accelint/converters` and `@accelint/predicates` from `dist`); keep both. On `generate`, add `inputs: ["src/tokens/primitive.json", "src/tokens/semantic.json", "src/variants/variants.json", "scripts/**", "src/theme.css", "oxfmt.config.ts", "biome.json", "$TURBO_ROOT$/biome.json", "$TURBO_ROOT$/tooling/biome-config/*.json", "$TURBO_ROOT$/tooling/oxfmt-config/config.js", "$TURBO_ROOT$/scripts/license.js", "$TURBO_ROOT$/scripts/license.mjs"]`, `outputs: ["src/tokens/tokens.css", "src/tokens/themes.css", "src/tokens/index.ts", "src/variants/variants.css"]`. Keep the listed explicit inputs as the cache-key documentation; package `turbo.json` must remain strict JSON. Depends on: 4.1, 2.3.
  Test: `pnpm turbo run build --filter=@accelint/design-foundation --dry=json` lists `@accelint/converters#build` and `@accelint/predicates#build` before `@accelint/design-foundation#generate`, which comes before `@accelint/design-foundation#build`. No generated output file is in the `generate` input list. A second `pnpm run build` hits the cache for `generate` and `build`. In a scratch clone, adding a color token to `semantic.json` and building once puts it in `src/tokens/themes.css` and `dist/tokens/themes.css`; `dist/index.css` imports `dist/theme.css`, which imports that token stylesheet. A cold build leaves `git status` clean. Covers "Token change reaches the stylesheet after one build".

- [x] 4.3 [PKG:design-toolkit] Create `packages/design-toolkit/turbo.json` with `"extends": ["//"]` first. `format`, `format:check` and `check`: `dependsOn: ["$TURBO_EXTENDS$", "^generate"]`. Depends on: 3.1, 4.2.
  Test: `pnpm turbo run format --filter=@accelint/design-toolkit --dry=json` lists `@accelint/design-foundation#generate` and `@accelint/icons#generate` as dependencies of `@accelint/design-toolkit#format`, and `license` is still a dependency. The same holds for `format:check` and `check`. `pnpm turbo run format --filter=@accelint/geo --dry=json` is unchanged from before. Covers "design-toolkit formatting reads design-foundation CSS".

- [x] 4.4 [PKG:design-foundation] [PKG:design-toolkit] Spike S6, oxfmt rewrite of unchanged CSS. In a scratch clone run `pnpm turbo run format check format:check --filter=@accelint/design-foundation --filter=@accelint/design-toolkit` three times with checksums of `src/theme.css`, `src/tokens/themes.css` and `src/variants/variants.css` taken before and after. Depends on: 4.3.
  Test: all three checksums are identical across runs, so `^format` is not needed. If any checksum changes, add `^format` to the three design-toolkit tasks in `packages/design-toolkit/turbo.json` and rerun this task.

- [x] 4.5 [PKG:design-foundation] Update `packages/design-foundation/src/tokens/README.md` and `src/variants/README.md`: generation runs as the Turbo `generate` task ahead of `build`, `pnpm --filter @accelint/design-foundation run generate` (or `pnpm gen:tokens` and `pnpm gen:variants`) regenerates directly, and the variants output path is `src/variants/variants.css`. Depends on: 4.2.
  Test: each command named exists in `packages/design-foundation/package.json`, the output paths named exist on disk, and `pnpm run format:check` and `pnpm run lint:fs` pass.

## 5. Integration checks and verification gate

Depends on: slices 2, 3 and 4. This slice adds no feature work and re-checks the whole change. Slices 2 to 4 each carry their own scenario tests, so nothing here is deferred testing.

Deliverable: published artifacts, determinism, cache keys and hook cost checked against the baseline, the full verification gate green, and the changeset decision recorded.

- [x] 5.1 [PKG:ntds] [PKG:icons] [PKG:design-foundation] Published artifact comparison (spike S4). In a scratch copy of the final working tree, run a cold `pnpm run build` and compare each package's `dist/**` and `package.json` `exports` keys with the 1.2 baseline. Depends on: 1.2, slices 2 to 4.
  Test: `dist/**` file lists and `exports` key lists match (ntds 54 keys including `./spritesheets/*.png` and `./spritesheets/*.json`, icons 268, design-foundation 8). Checksum differences must be limited to the accepted manifest: NTDS declaration alias numbering; icons declaration alias numbering and source maps; and icons `dist/index.js` import order. Add patch changesets for NTDS and icons. Covers "Build output comparison".

- [x] 5.2 [PKG:root] Determinism and second-run check (spike S7). Make two fresh scratch copies of the final working tree, run cold `pnpm run build` in each, then run it again in each. Depends on: slices 2 to 4.
  Test: `git status --porcelain` is the same in both copies and shows only this change's own edits. Checksums of `packages/ntds/src/core/**`, `packages/icons/src/icons/**` and the four design-foundation generated files are identical across the two copies. In each copy the second build hits the cache for the ntds, icons and design-foundation `generate` and `build` tasks (`index` tasks still show bypass).

- [x] 5.3 [PKG:root] Check cache-key scenarios and save the graph snapshot. Edit one setting in `tooling/biome-config/formatter.json` in a scratch clone and rerun `pnpm run build`, then revert. Save `pnpm turbo run build --dry=json` output for the `generate`, `index` and `build` edges of ntds, icons, design-foundation and design-toolkit (Turbo `^2.11.5` can change `extends` handling between minors). Depends on: 5.2.
  Test: `ntds#generate`, `icons#generate` and `design-foundation#generate` all report a cache miss after the formatter edit. After reverting, NTDS and icons hit immediately. design-foundation has one expected cache miss because `generate` formats its `src/theme.css` input; a second unchanged build must return to the original task hash and report a cache hit. The snapshot shows the edges listed in `design.md` "Desired End State", and its location is noted in the PR description. Covers "Formatter config changes".

- [x] 5.4 [PKG:root] Pre-commit hook cost (spike S5). In a scratch clone with a staged change under `packages/ntds/src`, time `pnpm turbo run index --filter='[HEAD]'` on a cold cache and on a warm cache, and compare with the 1.2 timing. Depends on: 1.2, slices 2 to 4.
  Test: the warm run shows cache hits for `smeegl#pre-build` and `ntds#generate`, `git status` is unchanged by the warm run, and both timings sit in the PR description next to the baseline. Report the cold-cache increase for the user to judge.

- [x] 5.5 [PKG:root] Run the verification gate in the real working tree in this order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`. Then run `pnpm run pre-build`, `pnpm run format:check`, `pnpm run lint:fs`, `pnpm run lint:deps`, `pnpm run lint:rac`, `pnpm run lint:package` and `pnpm run typecheck:scripts`. Depends on: 5.1 to 5.4. Create a changeset only if 5.1 found differences, otherwise skip it and say so.
  Test: every command exits 0. `git status` lists only the planned files (the four `turbo.json` files, root `turbo.json`, ntds and icons and design-foundation `package.json`, `pnpm-lock.yaml`, the docs named in 2.8, 3.4 and 4.5, and this change's artifacts). The PR description records each command, any tracked file that build or format regenerated, the changeset decision, the unverified items (Linux read order, and `generate:masked` if task 2.7(c) could not be run), and walks through each scenario in `specs/generation-task-orchestration/spec.md` with its result.

## Workflow follow-up

These are not tracked tasks, so they have no checkboxes. Archive the change with `accelint-qrspi-archive` after the project's review requirements are satisfied. Two follow-ups sit outside this change: adding `git diff --exit-code` after `pnpm run build` in `ci.yml` (design Open Question 1, deferred by the user), and pinning and installing `spreet` in CI with a non-zero smeegl exit on failure (design Open Question 3, out of scope).

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 2** must wait for 1.1 (approval), 1.3 (spike S1) and 1.4 (spike S2), because the spikes decide whether the Decision 9 and Decision 6 fallbacks apply.
- **Slices 3 and 4** must wait for 2.3 (the root `generate` task).
- **Task 4.2** must wait for 2.3 and 4.1, because it extends the design-foundation `turbo.json` that 2.3 creates.
- **Task 4.3** must also wait for 3.1, because it orders design-toolkit after icons `generate`.
- **Slice 5** must wait for slices 2, 3 and 4.

**Independent tasks (can run in parallel):**
- 1.2, 1.3 and 1.4 are independent → can run simultaneously in separate scratch clones.
- Once 2.3 has landed, slice 3 and slice 4 (except 4.3) are independent of each other and of 2.4 to 2.8, because they edit different packages → can implement simultaneously.
- After 2.4, the scratch-clone checks 2.5 to 2.7 and the docs task 2.8 are independent.
- 5.1, 5.2 and 5.4 read separate scratch copies → can run simultaneously.

Use separate scratch clones for anything run in parallel. Do not run two builds in the same working tree.

**Sequential dependencies:**
- 2.1 → 2.2 → 2.4 → 2.5 → 2.6: the scripts need the dependency, the Turbo config needs the scripts, and the scenarios need the config.
- 3.1 → 3.2 → 3.3, and 4.1 → 4.2 → 4.3 → 4.4: each package's scripts come before its Turbo config.
- 5.2 → 5.3, and 5.5 runs last in the real working tree after 5.1 to 5.4.

**Critical path:**
1.1, 1.3, 1.4 → 2.1 → 2.2 → 2.3 → 2.4 → 2.5 → 2.6 → 5.2 → 5.3 → 5.5 (each step needs the output of the one before it).

**Recommended implementation order:**
1. Request approval (1.1) and run 1.2, 1.3 and 1.4 in parallel.
2. Implement 2.1 to 2.4 in order.
3. Run slice 3, slice 4 (4.3 after 3.1) and tasks 2.5 to 2.8 in parallel.
4. Run 5.1, 5.2 and 5.4 in parallel, then 5.3, then 5.5.
