---
change: typecheck-test-files-all-packages
created_at: "2026-12-08T18:39:20Z"
started_at: "2026-12-08T19:14:33Z"
completed_at: "2026-12-08T20:07:02Z"
specs_touched: []
decisions:
  - id: D1
    choice: "Solution-style dist/dev split in every package that has or may get tests (reverses the earlier single all-files tsconfig.json). tsconfig.json is files [] plus references. tsconfig.dist.json is today's config and excludes every test pattern. tsconfig.dev.json extends dist, include ./src, exclude node_modules, noEmit. tsdown sets tsconfig to tsconfig.dist.json. bus keeps its split. design-foundation is reconciled to it. icons and ntds are exempt. postcss-tailwind-css-modules keeps its single tsconfig.json and gets only a typecheck script (Open Question 4, answer a)."
    rationale: "One layout in every package. Tests and helpers get strict, paths and ambient types in the editor. A package with no tests today checks a future test automatically. Source and tests are separate programs, so a source-only flag such as isolatedDeclarations can be added later. tsdown reads only compilerOptions, so output is unchanged."
    alternatives: ["one all-files tsconfig.json per package (the earlier default: keeps bare tsc --noEmit meaningful and adds no files, but cannot hold a flag such as isolatedDeclarations for source only)", "non-solution tsconfig.dev.json", "Vitest typecheck mode"]
  - id: D2
    choice: "Fix type errors at the cause, in tests unless the source is wrong: test edits in core, predicates, stream, dataset and logger, and a local type fix in temporal timers. If logger's errors need an upstream type change, stop and ask the engineer."
    rationale: "Each error is a real type mismatch. Both tiers must be green for the CI gate, and fixing the cause needs no suppressions."
    alternatives: ["exclude failing files from tsconfig.dev.json", "suppress with ts-expect-error or any", "fallback only, after asking: point logger typecheck at tsconfig.dist.json like the two toolkits"]
  - id: D3
    choice: "design-toolkit and map-toolkit keep their split. typecheck targets tsconfig.dist.json (shipped source), an advisory typecheck:dev targets tsconfig.dev.json, and ./image.d.ts is added to map-toolkit dev include. Their dev errors stay and typecheck:dev stays out of CI. Follow-up: retarget typecheck to dev once clean."
    rationale: "Their layout is already the target. Making their 186 existing test-program errors blocking is a separate change."
    alternatives: ["fix all 186 errors in this change", "delete the inert vitest typecheck.tsconfig option"]
  - id: D4
    choice: "One typecheck script (revised by the engineer; replaces the two-tier typecheck and typecheck:dev plan). In every converted package typecheck is pnpm tsc --noEmit -p tsconfig.dev.json, which covers shipped source and tests because dev extends dist and includes all of ./src. There is no typecheck:dev there. design-toolkit and map-toolkit keep typecheck as pnpm tsc --noEmit -p tsconfig.dist.json (their test-program errors, 64 and 122, are not fixed here) and keep an advisory typecheck:dev as pnpm tsc --noEmit -p tsconfig.dev.json that is not in CI. postcss-tailwind-css-modules gets typecheck only, as pnpm tsc --noEmit. None in icons and ntds."
    rationale: "Fixed names give one command to document and one turbo task per tier. package.json scripts are not published API, so no semver impact. It replaces design-toolkit's false-clean tsc --noEmit."
    alternatives: ["root script looping over packages with -p flags", "reuse test to run tsc"]
  - id: D5
    choice: "Prove no output change with a per-package dist/ diff: pnpm tsdown before and after the edit, diff -r, and a git status check for package.json rewrites."
    rationale: "This is the method the research used for bus. A passing diff is the evidence behind no changeset."
    alternatives: ["trust the research finding that include, exclude and the tsconfig file name do not change tsdown output"]
  - id: D6
    choice: "Fix stale docs in this change: ARCHITECTURE.md sections 6, 8 and 9, the AGENTS.md gate lines, and the tsconfig lines in each converted package's ARCHITECTURE.md (design-foundation and map-toolkit included)."
    rationale: "Stale guidance caused the false-clean confusion the research documents."
    alternatives: []
  - id: D7
    choice: "CI gate runs one typecheck task: typecheck in every package that defines it. One turbo task with dependsOn ^build and no outputs, one root typecheck script (no --filter), and one ci.yml step after build. Approved by the user (gate), revised to a single tier by the engineer. Follow-up: retarget typecheck in design-toolkit and map-toolkit to tsconfig.dev.json once their test-program errors are fixed."
    rationale: "Without a gate nothing stops type errors from returning. A stale workspace dist makes typecheck fail, hence ^build. The two toolkits' existing errors would otherwise block every PR."
    alternatives: ["no gate", "two tiers with a second typecheck:dev CI step (the earlier plan)", "gate the toolkits' dev program too"]
  - id: D8
    choice: "dev runs tsdown --watch --no-clean in the 20 packages that define dev. Chosen by the user."
    rationale: "tsc --watch emits into dist/ over tsdown's paths and a wider program would emit test outputs. tsdown watch builds with the package's own config, and --no-clean keeps the existing dist/."
    alternatives: ["leave dev unchanged", "keep tsc --watch and add noEmit"]
---

# Design

## Context

See proposal.md for motivation and scope. Figures below come from `research.md` (TypeScript 5.9.3, tsdown 0.18.1, rolldown-plugin-dts 0.19.1, vite-tsconfig-paths 5.1.4, turbo 2.11.5).

### Current State

Test-like files are: `*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts`, setup/helper files (`src/test/*`, `src/test.setup.ts`) and `__fixtures__`.

| Shape | Packages | Test-like files in the `tsc` program today |
|---|---|---|
| Plain `tsconfig.json`, tests excluded (most lack `**/*.test.tsx`) | constants, converters, core, dataset, formatters, geo, logger, math, predicates, stream, stream-devtools, temporal, web-worker, websocket | none, or helpers/fixtures only (`core` 1 of 54, `stream` 2 of 20) |
| Plain, tests included | hotkey-manager (19 of 19, excludes only bench and test-d), postcss-tailwind-css-modules (1 of 1) | all |
| Plain `tsconfig.json` plus a `tsconfig.dist.json` that extends it (the reverse of solution-style) | design-foundation | none (`css.test.ts` is in neither) |
| Solution-style (`files: []` + `references`) | design-toolkit, map-toolkit (since `07f88447`, `fd267767`), bus (staged on this branch) | dev config only; bus dist also holds `src/react/index.test.tsx` (it excludes only `*.test.ts`) |
| No test-like files | icons, ntds | n/a |

Who reads the package tsconfig files:

```
 tsconfig*.json (per package)
   |-- tsdown ........... the file named by `tsconfig`, else the nearest tsconfig.json;
   |                      compilerOptions only, include/exclude ignored (Q24, Q25).
   |                      A `references` config with no `tsconfig` option fails dts (Q25, Q31)
   |-- vite-tsconfig-paths  scans every tsconfig.json, follows `references`; a resolver
   |                      applies only to importers its include matches (Q37)
   |-- tsserver ......... nearest tsconfig.json; solution-style: first referenced
   |                      project that contains the file, else an inferred project (Q44)
   `-- tsc CLI .......... bare `tsc --noEmit` reads ./tsconfig.json
                          (solution-style: 0 files, exit 0, "false-clean")
```

Facts that shape the approach:

- `include`, `exclude` and `files` in a child config replace the base values; they are not merged (TS docs, verified with `--showConfig`).
- Changing `include`/`exclude` did not change tsdown output (bus: `include: ["./nonexistent"]` plus `exclude: ["**/*"]` gave a byte-identical `dist/`). Building bus with `tsconfig.dist.json` and with main's `tsconfig.json` gave a byte-identical `dist/` and unchanged `package.json`.
- `tsc -b` emits into `dist/`, so it is not a check command. No workflow, hook or turbo task runs a per-package `tsc`, and `turbo run typecheck` fails today (no task).
- The scratch program "all test-like files in each package" (same `compilerOptions`, `include ["./src"]`, `exclude ["node_modules"]`) is exactly the new dev config. It gives 0 errors in bus, converters, design-foundation, formatters, geo, hotkey-manager, math, postcss, stream-devtools; 6 in core, 5 in predicates, 9 in stream, 2 in dataset (tests only); 2 in `temporal/src/timers/index.ts`; 82 in logger (two test files). Causes: `noImplicitAny`, `noUncheckedIndexedAccess`, a generic mismatch, third-party plugin typing, and one ambient-order effect. None came from missing vitest, jest-dom, Node or DOM types.
- `temporal` declares `let timeout: number | undefined` and assigns `setTimeout(...)`. That only type-checks while the DOM overload wins. With vitest in the program, `@types/node` globals load first and the call returns `Timeout`.

### Desired End State

- Every converted package has a solution-style `tsconfig.json`, a `tsconfig.dist.json` (shipped source, no test patterns) and a `tsconfig.dev.json` (everything under `src`). Converted: bus, constants, converters, core, dataset, design-foundation, formatters, geo, hotkey-manager, logger, math, predicates, stream, stream-devtools, temporal, web-worker, websocket. design-toolkit and map-toolkit already have it.
- `pnpm typecheck` checks shipped source and tests (`*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts` and helpers) through `tsconfig.dev.json`. In `design-toolkit` and `map-toolkit` it checks shipped source through `tsconfig.dist.json` and an advisory `typecheck:dev` checks the rest. Bare `tsc --noEmit` checks 0 files in the split packages, on purpose.
- tsdown output, `package.json` `exports` and `dist/` contents are identical to today. Each converted `tsdown.config.ts` names `tsconfig.dist.json`.
- CI runs `typecheck` in every package that defines it (D7). Guidance in `ARCHITECTURE.md`, `AGENTS.md` and package docs matches the real configs.

```
Every converted package (and design-toolkit, map-toolkit)       CI (after build)

 tsconfig.json  { files: [], references: [dist, dev] }           pnpm run typecheck
  |-- tsconfig.dist.json   shipped source; no test patterns        `-> turbo typecheck, all packages
  |     `- tsdown (`tsconfig` option)  compilerOptions only          (one gate step, all 20 packages)
  `-- tsconfig.dev.json    extends dist; include ./src
        `- pnpm typecheck       tsc --noEmit -p dev  (source + tests; the two toolkits use dist)
```

`icons` and `ntds` keep their plain config (no tests); `postcss-tailwind-css-modules` keeps its single `tsconfig.json` (its test is already in the program) and gets only a `typecheck` script (Open Question 4). Accessibility, frame-budget and Storybook sections do not apply: no component, hook, layer or runtime code changes, and no story is added.

## Goals / Non-Goals

**Goals:**

- One layout everywhere that makes a test file's type errors visible to the CLI, the editor and CI, with shipped source checked separately from tests.
- Keep shipped output byte-identical, and remove errors at their cause so `typecheck` (the dev program) is green in every converted package.

**Non-Goals:**

- Paying down the `design-toolkit` (64) and `map-toolkit` (122) test-program errors. Retargeting their `typecheck` to the dev config is a follow-up once those are fixed (D7).
- Typing config and script files outside `src` (`tsdown.config.ts`, `vitest.config.*`, `vite.config.ts`, `scripts/*.mjs`, `.storybook/{main,manager,preview}.ts`). They stay in inferred projects.
- Vitest `typecheck` mode, `@accelint/vitest-config` or `@accelint/typescript-config` changes, or a new dependency.
- `isolatedDeclarations`. The split leaves room: it could later be set in the dist configs only, with the dev configs setting `isolatedDeclarations: false`. The shared preset sets `allowJs: true` (Q58), which TypeScript rejects together with `isolatedDeclarations` (TS5053, per the reviewer, not measured here). Enabling it needs `allowJs: false` per package or a change to the shared preset under `tooling/*` (needs approval). No config in this change sets the flag.

## Patterns to Follow

- `packages/bus/tsconfig.{json,dist.json,dev.json}` (staged): the template. `design-toolkit` and `map-toolkit` use the same layout, but do not copy their dev globs that match nothing.
- Research method for checking a package: a throwaway `tsconfig.scratch.json` in the package that extends its config with `include ["./src"]`, `exclude ["node_modules"]`, `noEmit`.

## Patterns to Avoid

- A `tsconfig.dist.json` that extends the solution-style `tsconfig.json` (today's `design-foundation` arrangement is the reverse of this and is reconciled).
- A converted package whose `tsdown.config.ts` leaves `tsconfig` unset: dts fails on a `references` config.
- Silencing errors with `any`, `@ts-nocheck` or broad `@ts-expect-error`.
- Globs that match nothing in a dev config: `**/*.bench.ts`, `**/*.test-d.ts` and `./.storybook/*.tsx` in bus today (no such files).
- `tsc -b` as a check command (it emits into `dist/`).

## Resolved Decisions

### Decision 1: Solution-style dist/dev split in every package

**Choice:** In each converted package (list under Desired End State):

- `tsconfig.json`: `files: []` plus `references` to `./tsconfig.dist.json` then `./tsconfig.dev.json` (dist first: tsserver takes the first reference that holds a file).
- `tsconfig.dist.json`: today's package config, unchanged except `exclude`, which gains whichever of `**/*.bench.ts`, `**/*.test.ts`, `**/*.test.tsx`, `**/*.test-d.ts` it lacks (hotkey-manager lacks `.test.ts` and `.test.tsx`, logger and most others lack `.test.tsx`). Existing extra excludes (`**/__fixtures__`, `**/__snapshots__` in geo and predicates) stay, and helper files (`src/test/*`, `src/test.setup.ts`) stay in dist as today. `jsx`, `jsxImportSource`, `types`, `lib`, `rootDir` and `paths` stay as today; stream-devtools keeps `jsx: preserve` with `jsxImportSource: solid-js`.
- `tsconfig.dev.json`: `extends ./tsconfig.dist.json`, `noEmit: true`, `include ["./src"]`, `exclude ["node_modules"]`. Tests, test-d, bench and helpers are covered, and no glob can match nothing.
- `tsdown.config.ts`: `tsconfig: 'tsconfig.dist.json'` in the 15 packages that lack it. bus, design-foundation, design-toolkit and map-toolkit already set it.
- `bus` keeps its staged split with two fixes: dist adds `**/*.test.tsx`, and dev drops the three globs that match nothing.
- `design-foundation` is reconciled: its config body moves into `tsconfig.dist.json` (extends the preset, `rootDir "./"`, `types ["node"]`, all test patterns excluded), `tsconfig.json` becomes solution-style, and `tsconfig.dev.json` is added.
- Exempt: `icons` and `ntds`. They have no test files and none are expected (generated source, no `test` script, no vitest config), and no `tsc` run over their generated code has been measured. `postcss-tailwind-css-modules`: not split (Open Question 4, answer a). Its single `tsconfig.json` already covers its test, so it gets only `"typecheck": "pnpm tsc --noEmit"`.

**Rationale:**

- Reviewer decision: one layout in every package.
- The dev config equals the research scratch config, so the error table is what the change will produce.
- tsdown ignores `include`/`exclude` and the dist config keeps every `compilerOptions` value, so output is unchanged (D5 proves it).
- `constants`, `web-worker` and `websocket` have no tests now; the split checks a future test automatically.
- Cost: 31 new files (15 packages times 2, plus `design-foundation/tsconfig.dev.json`), 15 tsdown edits, and bare `tsc --noEmit` checking 0 files (Risks).

**Alternatives considered:**

- One all-files `tsconfig.json` per package (the earlier default; drop the test excludes, collapse bus). Rejected: it keeps bare `tsc --noEmit` meaningful and adds 0 files, but cannot hold a flag such as `isolatedDeclarations` for source only.
- A `tsconfig.dev.json` that is not solution-style. Rejected: tsserver never selects it, so tests stay in inferred projects.
- Vitest `typecheck` mode. Rejected: it covers only `*.test-d.ts`, runs tsc inside the test run, and needs a `@accelint/vitest-config` change.

### Decision 2: Fix errors at the cause, in tests unless the source is wrong

**Choice:**

- `core` (6, `const emptyArr = []`), `predicates` (5), `stream` (9) and `dataset` (2): edit the test files so the types are honest (typed empty arrays, guards for `noUncheckedIndexedAccess`, the right generic arguments).
- `logger` (82): the errors share one cause, the optional two-argument `onBeforeDataOut(params, loglayer)` hook called with one argument. Add a small typed helper local to the two test files. If it cannot clear the errors without an upstream type change, the task stops and asks the engineer. The fallback then is to point `logger`'s `typecheck` at `tsconfig.dist.json` like the two toolkits, and record the debt.
- `temporal`: change `let timeout: number | undefined` to `ReturnType<typeof setTimeout> | undefined` in both timers. It is a local variable, so the exported signature and emitted JS do not change.

**Rationale:** Each error is a real type mismatch, and the `temporal` one is a latent ambient-order dependence in shipped source. The CI gate needs the dev program green in these packages.

**Alternatives considered:** exclude failing files from the dev config (recreates the unchecked state); suppress with `@ts-expect-error` or `any` (`any` is banned, blanket expectations hide regressions); the old "split logger" fallback no longer exists because every package is split.

### Decision 3: `design-toolkit` and `map-toolkit` keep their layout

**Choice:** `typecheck` becomes `pnpm tsc --noEmit -p tsconfig.dist.json` and an advisory `typecheck:dev` is added (replacing design-toolkit's false-clean `tsc --noEmit`). Add `./image.d.ts` to `map-toolkit/tsconfig.dev.json` `include` to clear TS2307 on `./atlas.png`. Leave their other dev errors and their dev `include` lists alone: normalizing them to `./src` would change the measured programs. `typecheck:dev` stays out of the CI gate for these two (D7).

**Rationale:** Their layout is the target already. Fixing 186 errors (deck.gl mock typing, Storybook `StoryAnnotations`) is a separate change.

**Alternatives considered:** fix all 186 errors here (broad, mostly third-party generics); delete `design-toolkit/vitest.config.ts` `typecheck.tsconfig` (out of scope: the option is inert but harmless).

### Decision 4: One `typecheck` script on the dev config (two toolkits excepted)

**Choice (revised by the engineer, replacing the two-script plan):** In every converted package: `"typecheck": "pnpm tsc --noEmit -p tsconfig.dev.json"` (the dev program holds all of `./src`, so it checks source and tests; source files should not import test-only types anyway, so a separate source-only pass is dropped). No `typecheck:dev` there. In `design-toolkit` and `map-toolkit` ("when possible" does not hold yet): `"typecheck": "pnpm tsc --noEmit -p tsconfig.dist.json"` and an advisory `"typecheck:dev": "pnpm tsc --noEmit -p tsconfig.dev.json"`, not in CI. Same `pnpm tsc` form as the old `dev` script. `postcss-tailwind-css-modules` gets `typecheck` only, as `pnpm tsc --noEmit` (its tsconfig is not split, Open Question 4). `icons` and `ntds` get none.

**Rationale:** Fixed names give one command to document and one turbo task per tier. Scripts are not published API, so no semver impact.

**Alternatives considered:** a root script that loops over packages with `-p` flags (needs per-package knowledge); reusing `test` to run `tsc` (changes what `pnpm test` means and its cache inputs).

### Decision 5: Prove "no output change" with a `dist/` diff, per package

**Choice:** Before editing, build each package from a clean `dist/` with `pnpm tsdown` and copy it aside. After editing, rebuild and run `diff -r`. Also check `git status` for any `packages/*/package.json` rewrite. `stream-devtools` d.ts chunk names are non-deterministic across builds, so compare its `.js` and `.js.map` exactly and its d.ts after normalizing chunk-name suffixes. Use `pnpm tsdown` per package (not `pnpm build`, which rewrites tracked generated files).

**Rationale:** This is the research method for bus (A versus B). It matters more now because 15 tsdown configs gain a `tsconfig` option. A passing diff is the evidence behind "no changeset".

**Alternatives considered:** trust the research. Rejected: it was proven on bus only, and `design-foundation` has a custom copy and exports step.

### Decision 6: Fix stale docs in this change

**Choice:** Update `ARCHITECTURE.md` §6 (CI steps), §8 (gate and type-checking caveat) and §9 (the false-clean debt line), the `AGENTS.md` lines that name the gate and the false-clean packages, and the `tsconfig` lines in each converted package's `ARCHITECTURE.md` tree (`design-foundation` and `map-toolkit` included; map-toolkit's dev description is wrong because its stories are in dist). The new text says: `pnpm typecheck` checks source and tests through `tsconfig.dev.json` (shipped source only in the two toolkits), bare `tsc --noEmit` checks 0 files in split packages, and `typecheck:dev` exists only in the two toolkits and is advisory there. Report, do not edit: `openspec/changes/table-option-passthrough/design.md:114` (calls the dist command a CI gate) and `openspec/config.yaml` lines 100-102 and 259-260 (name only the two toolkits as solution-style; project DNA needs the engineer's approval).

**Rationale:** The guidance is what agents and engineers run; stale statements caused the false-clean confusion the research documents.

### Decision 7: CI gate runs one `typecheck` task

**Choice:** Add one turbo task `typecheck` with `dependsOn: ["^build"]` and no outputs. Add the root script `typecheck` (`pnpm turbo run typecheck`), with no `--filter` and no root `typecheck:dev`. Add one step after `build` in `.github/workflows/ci.yml`. `typecheck` runs in the 20 packages that define it (17 converted on the dev config, the two toolkits on the dist config, and `postcss-tailwind-css-modules`). The toolkits' advisory `typecheck:dev` is not a turbo task. Approved root files: `turbo.json`, root `package.json`, `ci.yml` (Open Question 2). It is the last slice and does not block the rest.

**Follow-up:** once the toolkits' test-program errors (64 and 122, recount in tasks 4.1 and 4.2) are fixed, retarget their `typecheck` to `tsconfig.dev.json` and drop their `typecheck:dev`. Their source-only `typecheck` already runs in CI.

**Rationale:** Without a gate nothing stops type errors from returning. A stale workspace `dist/` makes `typecheck` fail, hence `^build`. Keeping the filters in the root script makes the later removal a one-line edit.

**Alternatives considered:** no gate; two tiers with a second `typecheck:dev` step (the earlier plan, replaced); gate the toolkits' dev program too (their existing errors would block every PR).

### Decision 8: `dev` runs `tsdown --watch --no-clean`

**Choice:** In the 20 packages that define `dev` (all except `icons` and `postcss-tailwind-css-modules`), replace `pnpm tsc --watch` with `tsdown --watch --no-clean`. Chosen by the user (Open Question 3). `tsdown --help` in 0.18.1 lists `--watch` and `--no-clean`.

**Rationale:** `tsc --watch` emits `.js` and `.d.ts` into `dist/` over tsdown's paths. `tsdown --watch` builds with the package's own config, and `--no-clean` keeps the existing `dist/` at start. In `design-toolkit` and `map-toolkit` the current `dev` emits nothing (solution-style), so this starts producing `dist/` there.

**Alternatives considered:** leave `dev` unchanged (the earlier recommendation); keep `tsc --watch` and add `noEmit`.

## Risks / Trade-offs

- [Bare `tsc --noEmit` checks 0 files in every split package, the cost of Decision 1] -> D6 docs name `typecheck` as the entry point; `dev` no longer runs `tsc`.
- [Test errors now fail `typecheck` in converted packages, and source is no longer checked alone (a source file that imports test-only types would pass; accepted by the engineer, and tsdown still builds from the dist config), and unseen ones may appear as code moves on] -> D2 clears all of them first after a fresh scratch run; the logger fallback needs the engineer's answer.
- [A tsdown config without `tsconfig` fails dts on a `references` config] -> task step C4 plus the per-package `pnpm tsdown` diff.
- [vite and vitest read tsconfig through solution-style roots] -> bus passed under both layouts (Q37); every package runs `pnpm test` after conversion.
- [tsserver picks the first reference for helper files that are in both programs, as `src/test/setup.ts` is] -> dist is listed first; verified on bus (Q44).
- [`dev` changes in 20 packages] -> D8, not yet run. Check per package that watch mode leaves `package.json` unchanged and works with the custom steps in `design-foundation` and `ntds`. `--no-clean` leaves stale files in `dist/` during a watch session; every `tsdown.config.ts` sets `clean: true`.
- [Stale workspace `dist/` makes a typecheck fail with TS2307 or TS2339, as `icons` does today in `design-toolkit`] -> `^build` in the turbo tasks; rebuild locally before checking.
- [Including vitest in the dev program changes global type resolution, as in `temporal`] -> covered by D2 for all 15 packages that have test-like files.
- [Not measured] -> `tsc --noEmit` on `icons` and `ntds` source (hence no script), vitest under solution-style roots outside bus, and the CI wall-clock cost of two typecheck steps.

## Migration Plan

1. Baseline: clean `pnpm tsdown` build per package, copy `dist/` aside (D5). Re-run the scratch program to confirm the error table.
2. Fix errors (D2) before converting, so each package is green when its configs change.
3. Convert per package (D1): configs, `tsdown.config.ts`, scripts (D3, D4, D8), `ARCHITECTURE.md` tree. Start with `bus` as the tracer.
4. Verify per package: `typecheck` exits 0 on the dev config, a deliberate test-file error fails `typecheck`, the dist list still excludes test files, `pnpm tsdown` then `diff -r`, and `pnpm test`.
5. Update docs (D6), then add the CI gate (D7) last.
6. Run the repository gate: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`, then `format:check`, `lint:package` and `lint:deps`. Report any tracked file that build or format regenerated.
7. Changeset: none if every `dist/` diff is empty. Otherwise add a patch for the package that differs.
8. Rollback: each package is independent (revert its tsconfig files, `tsdown.config.ts` line and scripts together). No published artifact changes. Land per package or group.
9. Follow-up, not in this change: retarget `typecheck` to the dev config in `design-toolkit` and `map-toolkit` (D7).

## Open Questions

1. **What to do with the staged `bus` split?** The recommendation was to collapse `bus` to the old Decision 1 (3 test files, 0 errors, so its tiers added no signal), which needed approval to unstage and delete `tsconfig.dist.json` and `tsconfig.dev.json`, restore `tsconfig.json`, and revert the `tsconfig: 'tsconfig.dist.json'` line in `tsdown.config.ts`. If the split stayed: remove the globs that match nothing from its dev `include`, keep the tsdown line (required with `references`), give it `typecheck` and `typecheck:dev`, and update `packages/bus/ARCHITECTURE.md` and the `AGENTS.md` gate line.
   - **Answer (user, superseded):** Collapse. `bus` follows Decision 1. **Superseded by the review decision that reversed Decision 1:** `bus` keeps its split, nothing is unstaged or deleted, and the "if the split stayed" steps now apply (tasks 1.3 and 1.4).
2. **Add a CI gate for per-package type-checking?** Needs approval (`turbo.json`, root `package.json`, `.github/workflows/ci.yml`). Proposed: a turbo `typecheck` task with `dependsOn: ["^build"]` and no outputs, a root `typecheck` script, and a step after `build` in `ci.yml`, running `typecheck` only. Local per-package timings are 0.6 to 5.4 s; the CI cost is not measured. The slice is independent of the rest of the change.
   - **Answer (user):** Approved. Revised by the review: the gate runs `typecheck` in every package that defines it. **Revised again by the engineer (see Open Question 5):** one turbo task and one CI step, not two. The turbo task uses `dependsOn: ["^build"]` and no outputs. See Decision 7.
3. **Should `dev` (`pnpm tsc --watch`) change?** It emits `.js` and `.d.ts` into `dist/` and overlaps tsdown's paths. Recommendation was to leave it. Unknown: whether any workflow (for example `apps/next` development) relies on those emitted files.
   - **Answer (user):** Change it. `dev` becomes `tsdown --watch --no-clean`. See Decision 8.
4. **Does `postcss-tailwind-css-modules` get the split?** Its single `tsconfig.json` (`exclude ["node_modules"]`) already covers its one test with 0 errors. It has no `files` field, so `pnpm pack` publishes `tsconfig.json`, `src/index.test.ts` and `tsdown.config.ts` (Q56). A split would publish two more JSON files and change a published one, likely needing a patch changeset, and would need the tsdown `tsconfig` option. It has no `typescript` devDependency and no `dev` script. Options: (a) keep the tsconfig and add only `"typecheck": "pnpm tsc --noEmit"`; (b) split it like the others; (c) add a `files` field first (a published-surface change). **Recommendation: (a).** It type-checks tests today and any future test, changes no published file, and can adopt the split when a `files` field exists. As asked, the package would stay untouched, `typecheck` would run in 19 packages and not 20, and `pnpm tsc` resolution (root 5.9.3 per Q22) was not yet verified there.
   - **Answer (user):** (a). Keep the tsconfig and add only `"typecheck": "pnpm tsc --noEmit"`. Task 2.8 verifies that `pnpm tsc` resolves the root 5.9.3 binary there. See Decisions 1, 4 and 7.
5. **Should `typecheck` cover source and tests, with no `typecheck:dev`?** Engineer answer: yes where possible. Source files should not import test-only types anyway, so the isolated source-only check is not needed. Options were: (1) point `typecheck` at `tsconfig.dev.json`; (2) chain dist then dev; (3) keep two scripts. Recommendation was (2) to keep the isolated source check.
   - **Answer (user):** Option 1. In the 17 converted packages `typecheck` is `pnpm tsc --noEmit -p tsconfig.dev.json` and `typecheck:dev` is removed. `design-toolkit` and `map-toolkit` keep `typecheck` on `tsconfig.dist.json` and keep an advisory `typecheck:dev` (not in CI) so their 64 and 122 test errors stay measurable; once clean, their `typecheck` is retargeted to the dev config. Gate: one turbo task, one root script, one CI step. See Decisions 3, 4 and 7. Already-converted packages need the script-only follow-up in task 2.9.

## Recorded amendments (engineer-approved)

- Task 3.5 (`temporal`): the baseline `diff -r` may differ in `dist/timers/index.js.map` only, because the map embeds the edited source text and type name. Emitted `.js` and `.d.ts` stay identical.
- Task 2.7 (`ntds`): `.d.ts` files are compared after normalizing the `react_jsx_runtime<N>` identifier suffix, as in 2.4 (tsdown output varies between identical builds).
