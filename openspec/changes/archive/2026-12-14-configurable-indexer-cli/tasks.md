# Tasks

Package tags: `[PKG:indexer]` is `tooling/indexer` (`@accelint/indexer`). `[PKG:root]` is the repository root. `[PKG:index-packages]` is the 16 packages that define an `index` script (bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, websocket, worker). `[PKG:docs]` is `apps/docs`.

Slice order: slice 1 proves the whole path for one real package with zero diff. Slices 2 and 3 widen it (option surface, barrels mode, dedupe). Slice 4 switches the repository over and removes the old script. Slice 5 is the final gate. Each slice's tests and docs land inside that slice. Slice 1 is grouped by the pipeline stage only because it ports existing logic with a committed-barrel oracle, and each task there still ends in a passing test.

All Open Questions in `design.md` are answered, so no assumption is left unstated. The AGENTS.md approvals in task 1.1 are the only gate before work starts.

## 1. Walking skeleton: `indexer packages/core` reproduces the committed barrel

**Deliverable:** the built `indexer` bin reproduces the committed `src/index.ts` for core, geo and temporal with zero `git diff`, with config loading, Biome formatting and exit codes covered by tests. Tasks 1.3 to 1.8 are ordered by pipeline stage because they port existing logic against a committed-barrel oracle. Each ends in a passing test, and `run()` exercises the whole pipeline from 1.6 on.

- [x] 1.1 [PKG:root] Get and record the AGENTS.md approvals before creating any file: new published package `tooling/indexer`; dependencies `commander ^14.0.0`, `globby ^14.1.0`, `oxc-parser ^0.149.0` and optional peer `@biomejs/biome`; root `package.json` devDependency `@accelint/indexer: workspace:*`; new root `indexer.config.mjs`; later deletion of `scripts/build-index.ts`; first-release semver (`minor`, "Initial release").
  - [x] Test: each approval is quoted in the PR description or the conversation, and `tooling/indexer` does not exist yet when it is checked. (Approval recorded: the user's answer "Approve all" in the session; `tooling/indexer` did not exist when checked.)
  - Depends on: none. Blocks every other task.

- [x] 1.2 [PKG:indexer] Scaffold the package modeled on `tooling/constellation-tracker` and `packages/dataset`. Add `package.json` (name, title, description, `subPath`, `owner: default/pathfinder`, keywords `dev-tk` and `tooling`, `bin.indexer`, `files`, `publishConfig.access`, `engines`, scripts `prepare`, `pre-build`, `test`, `typecheck`, `lint`, `format`, `check`, `license`, `lint:package`, `constellation-tracker`). Add dependencies, `tsdown.config.ts` with explicit entries `src/main.ts` and `src/index.ts` and `getBanner()`, solution-style tsconfigs (`tsconfig.json`, `.dist`, `.dev`), `vitest.config.js` re-exporting `@accelint/vitest-config/no-dom`, a `src/main.ts` stub with the shebang, and a hand-written `src/index.ts` exporting `generatedNotice`. Run `pnpm install` and the `constellation-tracker` script to create `catalog-info.yaml`.
  - [x] Test: `pnpm --filter @accelint/indexer pre-build` writes an executable `dist/main.mjs` that starts with `#!/usr/bin/env node`; `node tooling/indexer/dist/main.mjs --version` exits 0; `pnpm --filter @accelint/indexer typecheck`, `pnpm --filter @accelint/indexer lint:package`, `pnpm lint:deps` and `pnpm lint:fs` pass; `git diff pnpm-lock.yaml` adds only importer and workspace entries, with no new resolved versions; `catalog-info.yaml` is generated without a validation error.
  - Depends on: 1.1.

- [x] 1.3 [PKG:indexer] Port default-mode extraction into `src/extract.ts`: `getNamedExports`, `getDeclarationNames`, `codeFileExports` and the `// __private-exports` check, with names and logic unchanged so the diff reads as a move. A syntax error is thrown as an error that names the file and the first parser message. Add co-located `extract.test.ts` with an `it.each` row per export form in research Q9 (value and type forms, `export declare` forms, overloads, destructured, namespace, lists, `export ... from`, `export *`, default, `export =`, `export import`) and per marker case (honored on `.ts` and `.tsx`; not honored for CRLF, trailing space, trailing text, BOM, uppercase, leading blank line, after a comment, after a license header, `//__private-exports`).
  - [x] Test: `pnpm --filter @accelint/indexer test -- extract` passes, and every scenario under "Inline declarations are hoisted", "Other export forms are skipped without a diagnostic" and "Private-exports marker" in `specs/barrel-generation/spec.md` has at least one row.
  - Depends on: 1.2. Can run in parallel with 1.4 and 1.5.

- [x] 1.4 [PKG:indexer] Port tree building into `src/tree.ts`: `compareNames`, `aggregateExports`, `sortExports`, and the specifier computation, now relative to the output file's directory (`INDEX_REGEX` and `EXT_REGEX` unchanged, backslashes normalized). Add co-located `tree.test.ts`: the research Q17 specifier table (`./top`, `./foo`, `./deep/er`, `./foo.module`, `./foo.css`, `./comp`, `./Idx/Index`, `./x.d`, `./dtsdir/index.d`, plus `../shared/tokens`), output identical for shuffled input order, and name order `B, _u, a, e-acute`.
  - [x] Test: `pnpm --filter @accelint/indexer test -- tree` passes and covers both scenarios under "Specifiers are relative to the output file" and "Output order is deterministic".
  - Depends on: 1.2. Can run in parallel with 1.3 and 1.5.

- [x] 1.5 [PKG:indexer] Implement `src/config.ts` and export `defineConfig` and the types from `src/index.ts`: find `indexer.config.{mjs,js,mts,ts}` from the target directory up to the filesystem root (nearest wins, no merge, that order within a directory), `--config` path bypass, load by `import()`, hand validation of keys and types (unknown key, wrong type, load failure), and the `.ts` load error that tells the user to use `.mjs`. Add `config.test.ts` on real temp directories.
  - [x] Test: `pnpm --filter @accelint/indexer test -- config` passes for nearest-wins, no merge, no file found, a missing explicit path, unknown key `header`, `client: 'yes'`, and an `.mjs` config; each error message names the file and the key; confirm the Node version floor for `.ts` configs and record it in the test or README.
  - Depends on: 1.2. Can run in parallel with 1.3 and 1.4.

- [x] 1.6 [PKG:indexer] Build the generation pipeline for default mode: `src/discover.ts` (resolve dir and output, `globby` with `cwd = dirname(output)`, `include` and `exclude` passed verbatim, built-in excludes always on, output file removed from inputs), `src/render.ts` (optional `'use client';` directive, banner, statements, default `generatedNotice`) and a write-once step with the `none` formatter. No inputs prints one notice and writes nothing. Add `run.test.ts` rows on real temp directories with `formatter: 'none'`.
  - [x] Test: `pnpm --filter @accelint/indexer test -- run` passes for the default layout (`src/array/concat/index.ts` becomes `./array/concat`), nested `dist`, `node_modules` and `__tests__` skipped, `dist.ts`, `my-examples.ts`, `mock-data.ts` and `__internal__/clear.ts` kept, a second run byte-identical, a stub package with only `src/index.ts` writing nothing, and `include` matching nothing leaving a hand-written barrel byte-identical.
  - Depends on: 1.3, 1.4, 1.5.

- [x] 1.7 [PKG:indexer] Add `src/formatters/biome.ts` and `none.ts`. The `biome` formatter runs `node <biome bin> check --stdin-file-path=<absolute output path> --linter-enabled=false --write` with the text on stdin and the target directory as cwd, resolves the bin with `createRequire` anchored at the target, and returns stdout. Format in memory, then write once. A missing or failing Biome exits 1 with a message that names `@biomejs/biome` and `none` and leaves the file unchanged. Create test temp directories where Biome resolves from the workspace, plus one outside it for the missing case.
  - [x] Test: `pnpm --filter @accelint/indexer test -- run` passes for a throwing formatter leaving an existing barrel byte-identical and not creating a missing one, the missing-Biome case, and one Biome smoke test that checks 80-column wrapping, one name per line, trailing comma and single quotes; the smoke test also shows stdin mode works on the installed Biome 2.5.13.
  - Depends on: 1.6.

- [x] 1.8 [PKG:indexer] Wire `src/main.ts` and `src/run.ts`: `run(argv, io)` returns an exit code, `main.ts` only sets `process.exitCode`, commander declares `[dir]`, `--config`, `--help` and `--version` for now, the target must be an existing directory, and every failure path (usage, target, config, parse error, formatter, write) exits 1 with one diagnostic on stderr naming the cause.
  - [x] Test: `run.test.ts` rows pass for help and version exiting 0, a bad target exiting 1 with the path in the message, a syntax error in `src/a.ts` exiting 1 naming `src/a.ts` and leaving the barrel unchanged, and a read-only output exiting 1; one test spawns the built `dist/main.mjs` and checks the real process exit code; `grep -rn "process.exit(" tooling/indexer/src` finds nothing.
  - Depends on: 1.7.

- [x] 1.9 [PKG:root] Slice acceptance. Add the root devDependency `@accelint/indexer: workspace:*` and `pnpm install`, then add root `indexer.config.mjs` whose `banner` is `getFormattedHeader('.ts')` from `scripts/license.js` followed by `generatedNotice`. Run the built bin in place for `packages/core`, then `packages/geo` (alias list `_identifyErrors` stays out of the barrel) and `packages/temporal` (marker on line 13 stays unhonored).
  - [x] Test: `pnpm --filter @accelint/indexer pre-build && node tooling/indexer/dist/main.mjs packages/core` leaves `git diff -- packages/core/src/index.ts` empty, and the same for geo and temporal; `git diff pnpm-lock.yaml` shows only the root importer entry.
  - Depends on: 1.8.

## 2. Full option surface and path handling

**Deliverable:** every option (`output`, `include`, `exclude`, `banner`, `client`, `formatter`, `--config`) works from flags and config in any path form, three of the four issue layouts pass, and discovery matches the old script on the 39-file fixture.

- [x] 2.1 [PKG:indexer] Declare `--output <path>`, `--include <glob>` and `--exclude <glob>` (both repeatable), `--banner <text>`, `--client` and `--formatter <name>` (`biome` or `none`), and merge flags over config over defaults, with lists replaced and not merged. `--client` is a switch, `--client=false` is a usage error, and a second positional or an unknown flag such as `--js` exits 1.
  - [x] Test: `run.test.ts` and `config.test.ts` rows pass for flag-over-config on `output`, a repeated `--exclude` replacing the config list while built-ins still apply, `indexer --client packages/ntds` keeping `packages/ntds` as the target, `--client=false` exiting 1, `--js` and a second positional exiting 1, and `--formatter prettier` exiting 1 and listing `biome` and `none`.
  - Depends on: 1.8.

- [x] 2.2 [PKG:indexer] Path forms and layouts. Accept relative, `./`, `../`, absolute and trailing-slash targets and start-directory independence. Reject a missing target, a file target and a glob-looking target such as `packages/*` with exit 1 and no writes. Require the output directory to exist (error names `output`). Resolve `include` and `exclude` against the output file's directory, support an `include` that reaches `../shared`, omit type exports for `.js`, `.jsx` and `.mjs` outputs, and verify the `client` directive and custom banner placement. Check that `globby` accepts `../` patterns with `cwd = dirname(output)`; if not, stop and amend the spec to the rejecting alternative named in the design risk before continuing.
  - [x] Test: `run.test.ts` passes for each scenario in "Target directory accepts any path form", "Target must be an existing directory and is never a glob", "Output directory must exist", "Include and exclude resolve against the output file's directory" and "JavaScript output omits type exports", plus three issue layouts: all `ts` and `tsx` into `src/index.ts`, `*/index.ts` into `src/components/index.ts`, and `*.css.ts` and `types.ts` minus spec, stories and test files into `src/vanilla.ts`.
  - Depends on: 2.1.

- [x] 2.3 [PKG:indexer] Support a function `formatter` from config (receives `{ filePath, text, cwd }`, sync or async) and write `README.md` for the options built so far: install and bootstrap note (`pnpm install` or `pnpm run pre-build` after `pnpm clean:dist`), a table with one row per option (flag, config key, default), config discovery and `--config`, precedence, formatter options with an example that wraps `oxfmt`'s `format()`, an exit-code table, and the `--js` and positional-ignore-list removals with their replacements (`output`, `--exclude`).
  - [x] Test: a `run.test.ts` row passes for a config function returning transformed text with the absolute output path as `filePath`; every code block in the README runs as written in a temp directory, including the `oxfmt` example against the installed oxfmt 0.82.0.
  - Depends on: 2.2.

- [x] 2.4 [PKG:indexer] Discovery parity against the old script, while `scripts/build-index.ts` still exists. Rebuild the 39-file fixture from research Q4 and Q5 in a scratch directory under the repository root that is never committed (dist and nested dist, `__tests__/deep`, `node_modules`, `__fixture__`, `__mock__`, `__test__`, kept `dist.ts`, `my-examples.ts`, `__internal__/i.ts`, `x.d.ts`, `y.visual.tsx`, `z.css.ts`, unmatched `.mts`, `.mjs`, `s.TS`, `.json`, dot-directories). Run the old script and the new CLI with the same Biome formatting.
  - [x] Test: the two `src/index.ts` outputs are byte-identical and the lists of indexed files match; delete the scratch directory and confirm `git status` shows no stray files. This closes the globby 14 versus zx glob risk.
  - Depends on: 2.2.

## 3. Barrels mode and dedupe

**Deliverable:** `--barrels` mode and dedupe work end to end: nested curated barrels emit each export once, conflicting names exit 1 naming both origins, and the README documents both.

- [x] 3.1 [PKG:indexer] Port `barrelFileExports` into `src/extract.ts` unchanged: read `node.specifiers` and ignore `declaration`, type-ness from `node.exportKind` or `specifier.exportKind`, names from `specifier.exported`, shared marker check. Add an `extract.test.ts` table: export list, `b as c`, `export type { }`, `export { x } from`, skipped inline declarations, `export *`, `export default`, marker, and a file that yields zero exports.
  - [x] Test: `pnpm --filter @accelint/indexer test -- extract` passes and each scenario under "Barrels mode reads export specifiers" has a row.
  - Depends on: 1.3.

- [x] 3.2 [PKG:indexer] Add the `--barrels` switch and config key `barrels`. It swaps the default `include` to `**/index.{ts,tsx,js,jsx}`, keeps built-ins and `exclude` active, and ports the banner-only output when inputs exist but yield no exports. Add `run.test.ts` rows over nested `index.ts` files.
  - [x] Test: `run.test.ts` passes for `--barrels --client` over nested barrels (first line `'use client';`, banner next, specifiers like `./ui`), the `**/index.{ts,tsx}` into `src/index.ts` layout, an explicit `include` replacing the default, `exclude` applied in barrels mode, `--barrels packages/ntds` keeping the directory, and a package with no curated `index.*` barrels producing a banner-only file.
  - Depends on: 3.1, 2.1.

- [x] 3.3 [PKG:indexer] Add `src/dedupe.ts` part one: origin resolution for specifier exports with a source (relative specifiers only, same extension and `index` rules as specifiers, depth-first, visited set against cycles, chains leaving the indexed files end at the specifier string), and same-origin collapse that keeps the entry closest to the origin. Wire it into the pipeline after extraction. Add `dedupe.test.ts`.
  - [x] Test: `pnpm --filter @accelint/indexer test -- dedupe` passes for the `ui/index.ts` -> `ui/button/index.ts` -> `ui/button/button.ts` chain emitting `Button` once from `./ui/button`, a two-index cycle terminating, and two index files that both re-export `z` from `zod` emitting it once.
  - Depends on: 3.2.

- [x] 3.4 [PKG:indexer] Dedupe part two: conflicting origins for one name (value and value, type and type, value and type) exit 1 naming the export and both origins with no write; one origin exporting a value and a type of the same name becomes one value export. Verify with `tsc` on a throwaway fixture that `export { X }` carries both meanings, and note the result in the PR description. Hoisting and the marker rule stay unchanged.
  - [x] Test: `dedupe.test.ts` and `run.test.ts` pass for `format` in `src/latlon/format.ts` and `src/mgrs/format.ts` exiting 1 naming both files and leaving `src/index.ts` byte-identical, `Token` as a value in `a.ts` and a type in `b.ts` exiting 1, the marker on `b.ts` letting the run succeed, and `Side` as a const plus a type emitted once as a value export.
  - Depends on: 3.3.

- [x] 3.5 [PKG:indexer] Extend `README.md` with barrels mode, the dedupe rules and error messages, how to resolve a conflict (`exclude` one file or mark it private), and the downstream migration (`indexer --barrels --client` from the package directory replaces `<runner> ../../scripts/build-index.ts packages/<dir> --barrels --client`). Re-measure run time on a nested-barrel fixture because dedupe may parse files outside the input set.
  - [x] Test: README commands run as written against the fixture; `/usr/bin/time -p` timings with machine and Node version are noted in the PR description, and dedupe adds no more than a few tens of milliseconds on a package-sized fixture (otherwise add a per-run parse cache before continuing).
  - Depends on: 3.4, 2.3 (extends the README that 2.3 creates).

## 4. Switch the repository over and retire the script

**Deliverable:** all 16 packages run `indexer` with zero `git diff`, `scripts/build-index.ts` and the root `oxc-parser` dependency are gone, and the docs point at the new CLI.

- [x] 4.1 [PKG:root] Side-by-side parity on a clean tree. Save `turbo run build --dry=json` output as the baseline. For each of the 16 packages, run the old `pnpm zx ../../scripts/build-index.ts packages/<dir>` flow and the new `indexer`, and compare the files. Re-run the 39-file fixture from 2.4.
  - [x] Test: all 16 outputs are byte-identical to each other and to the committed files (`git diff -- 'packages/*/src/index.ts'` is empty); the fixture result still matches.
  - Depends on: 1.9, 2.4, 3.4.

- [x] 4.2 [PKG:index-packages] Change every `index` script to `indexer` in the 16 manifests. Confirm that root `pnpm indexer` still runs the root script `pnpm turbo run index` and not the bin of the same name. Leave `turbo.json` untouched.
  - [x] Test: `pnpm indexer` exits 0 and `git diff -- 'packages/*/src/index.ts'` is empty; `pnpm --filter @accelint/core index` runs `indexer` and leaves `packages/core/src/index.ts` unchanged; `turbo run build --dry=json` for the `index`, `build`, `license`, `check`, `format` and `format:check` tasks matches the saved baseline; `git diff --stat turbo.json` is empty.
  - Depends on: 4.1.

- [x] 4.3 [PKG:root] Delete `scripts/build-index.ts`. Keep the root `oxc-parser` dependency: `scripts/audit-docblocks.mjs` also imports it (found while applying; design says remove it only if nothing else imports it). Keep `zx`. Run `pnpm install`.
  - [x] Test: `git grep -n "build-index"` outside `openspec/changes/archive` finds only the intentional migration note in `tooling/indexer/README.md` and the historical `EPISTEMIC-MAP.md`; `pnpm run typecheck:scripts`, `pnpm lint:deps` and `pnpm install --frozen-lockfile` pass; `pnpm indexer` still leaves every `src/index.ts` unchanged.
  - Depends on: 4.2.

- [x] 4.4 [PKG:docs] Update the docs that name the old script. Add `tooling/indexer` to `ARCHITECTURE.md` (tooling tree and count, and the `pnpm index` versus `pnpm indexer` wording), replace the `scripts/build-index.ts` mentions in `openspec/config.yaml`, and add the `apps/docs` tooling page and its `.index.json` entry. Read `apps/docs/.index.json` first and use the `accelint-api-docs` skill. Do not edit archived changes or `.agents/components.md` (out of scope).
  - [x] Test: `git grep -n "scripts/build-index" -- ARCHITECTURE.md openspec/config.yaml apps/docs` finds nothing; `node scripts/validate-docs-index.js` reports no new errors or warnings beyond today's baseline (37 errors, 126 warnings); the `apps/docs` build passes.
  - Depends on: 4.3.

## 5. Final verification

**Deliverable:** timings are within the baseline, the changeset exists, and the full verification gate passes with its evidence ready for the PR description.

- [x] 5.1 [PKG:root] Re-time on a clean tree with `/usr/bin/time -p pnpm indexer` and `/usr/bin/time -p pnpm index` in each of the 16 packages, and compare with the design baseline (root 4.9 to 5.3 s; per package 0.69 to 0.74 s; design-toolkit 0.80 s; websocket 0.47 s).
  - [x] Test: no run is slower than the baseline range, and the numbers with machine and Node version are noted in the PR description; any regression is investigated before the next task.
  - Depends on: 4.4.

- [x] 5.2 [PKG:root] Add the changeset `.changeset/<kebab-name>.md` with `"@accelint/indexer": minor` and the text "Initial release" (follow `.changeset/cool-moons-stop.md`). Run the verification gate in order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`, then `pnpm run pre-build`, `pnpm run format:check`, `pnpm run lint:fs`, `pnpm run lint:deps`, `pnpm run lint:rac`, `pnpm run lint:package` and `pnpm run typecheck:scripts`. Draft the PR description from `.github/PULL_REQUEST_TEMPLATE.md`: issue link, test instructions, the breaking-change note and migration for downstream copies, the `ai` label, the list of the six unhonored markers as a follow-up, and the evidence from 3.4, 3.5 and 5.1.
  - [x] Test: every command exits 0; `git status` after `build` and `format` shows only intended changes, and `git diff -- 'packages/*/src/index.ts'` is empty; `pnpm changeset status` lists `@accelint/indexer` as `minor`; the commands, results, regenerated files and any gap that could not be run are written in the PR description.
  - Depends on: 5.1.

## Workflow follow-up

- Archive the change with `accelint-qrspi-archive` after the PR is reviewed and merged.
- Nothing is published as part of this work. The first release goes through the normal changesets release flow.
- Separate changes, not part of this one: a `--check` mode or CI gate, a named `oxfmt` formatter, honoring the six unhonored markers, and the stale `.agents/components.md` guidance.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 1** must complete first. Task 1.1 (approvals) blocks everything, and slice 1 creates the package every later slice edits.
- **Slice 2** must wait for Slice 1, because it extends the CLI built in 1.8.
- **Slice 3** must wait for task 2.1 of Slice 2, because 3.2 adds `--barrels` to the option merge that 2.1 builds.
- **Slice 4** must wait for Slices 1 to 3 (4.1 needs 1.9, 2.4 and 3.4). Tasks 2.4 and 4.1 also need the old script, which 4.3 deletes.
- **Slice 5** must wait for Slice 4, because timings and the gate need the switched repository.

**Independent tasks (can run in parallel):**
- Inside Slice 1: tasks 1.3, 1.4 and 1.5 touch different files (`extract.ts`, `tree.ts`, `config.ts`) and can run together after 1.2.
- Inside Slice 2: tasks 2.3 (README and function formatter) and 2.4 (discovery parity) both depend only on 2.2 and can run together.
- Task 3.1 depends only on 1.3, so it can start while the rest of Slice 1 is still running.
- No two whole slices are independent. Slices 2 and 3 share `run.ts`, `config.ts` and `README.md`, so running them at the same time would cause merge conflicts.

**Sequential dependencies:**
- 1.6 -> 1.7 -> 1.8 -> 1.9 (pipeline, formatter, CLI, acceptance run).
- 3.2 -> 3.3 -> 3.4 -> 3.5 (barrels flag, origin resolution, conflicts, docs). 3.5 also needs 2.3, which creates the README it extends.
- 4.1 -> 4.2 -> 4.3 -> 4.4 (parity before the script lines change, before deletion, before docs).

**Critical path:**
1.1 -> 1.2 -> 1.3 -> 1.6 -> 1.7 -> 1.8 -> 2.1 -> 3.2 -> 3.3 -> 3.4 -> 4.1 -> 4.2 -> 4.3 -> 4.4 -> 5.1 -> 5.2 (each task needs the output of the one before it).

**Recommended implementation order:**
1. Slice 1: 1.1 and 1.2, then 1.3, 1.4 and 1.5 in parallel, then 1.6 to 1.9 in order.
2. Slice 2: 2.1 and 2.2, then 2.3 and 2.4 in parallel.
3. Slice 3: 3.1 to 3.5 in order (3.1 may start earlier).
4. Slice 4: 4.1 to 4.4 in order.
5. Slice 5: 5.1, then 5.2.
