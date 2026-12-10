# Proposal

## Why

Driving requirement: type-check test files (`*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts`, and test helper or setup files) in every `packages/*` package. Source is `ticket.md` at the repo root. This proposal was derived from the research record, not the ticket text, so reconcile scope at review.

Today most test files are never type-checked:

- Most packages use one `tsconfig.json` that excludes some or all test-like files, so bare `tsc --noEmit` skips them. In the editor, tsserver puts excluded tests in an inferred project (no `strict`, no `@/*` alias).
- Vitest does not type-check (`typecheck` is off everywhere). `core` has 7 `*.test-d.ts` files that nothing exercises.
- No CI workflow, hook, or turbo task runs a per-package `tsc`. Only `typecheck:scripts` (root `scripts/`) runs.
- The packages that already type-check tests (`design-toolkit`, `map-toolkit`) report 64 and 122 errors under `tsconfig.dev.json`, and no gate runs it.
- `bus` on this branch (staged, uncommitted) is already split into solution-style dist and dev configs, and `design-foundation` has the reverse arrangement (a plain `tsconfig.json` with a `tsconfig.dist.json` that extends it).

A scratch run that adds all test files to each package's existing config shows a small, bounded problem: 9 packages report 0 errors, `core`/`predicates`/`stream`/`dataset` report 22 errors in test files, `temporal` reports 2 in source, and `logger` reports 82 in two test files.

## What Changes

- Give every package that has or may get tests the same solution-style layout as `design-toolkit`, `map-toolkit` and the staged `bus`: `tsconfig.json` (`files: []` plus `references`), `tsconfig.dist.json` (today's config for shipped source, excluding every `*.test.ts(x)`, `*.test-d.ts` and `*.bench.ts`) and `tsconfig.dev.json` (extends dist, `include ["./src"]`, `exclude ["node_modules"]`, `noEmit`). Per-package `jsx`, `types`, `lib`, `rootDir` and `paths` stay as today.
- Set `tsconfig: 'tsconfig.dist.json'` in the `tsdown.config.ts` of the 15 converted packages that lack it (dts fails on a `references` config otherwise). `tsdown` reads only `compilerOptions`, so build output is unchanged (re-verified per package).
- Keep the staged `bus` split (it was to collapse; that answer is superseded), with two fixes: dist also excludes `*.test.tsx`, and dev drops globs that match nothing.
- Reconcile `design-foundation` to the same layout (its config moves into `tsconfig.dist.json`; `tsconfig.json` becomes solution-style).
- Fix the type errors the dev program surfaces so both tiers are green: test-only edits in `core`, `predicates`, `stream`, `dataset` and `logger`, and a one-line local type annotation in `temporal/src/timers/index.ts` (`number` to `ReturnType<typeof setTimeout>`). If `logger` cannot be cleared without an upstream type change, stop and ask the engineer.
- Leave `design-toolkit` and `map-toolkit` layouts alone. Add `./image.d.ts` to `map-toolkit/tsconfig.dev.json` (fixes TS2307 on `atlas.png`). Their dev errors are not fixed here.
- Scripts: in the 17 converted packages `typecheck` is `pnpm tsc --noEmit -p tsconfig.dev.json`, which covers source and tests (engineer decision, design Open Question 5; there is no `typecheck:dev` there). In `design-toolkit` and `map-toolkit`, `typecheck` is `pnpm tsc --noEmit -p tsconfig.dist.json` (replacing `design-toolkit`'s false-clean `tsc --noEmit`) and an advisory `typecheck:dev` is `pnpm tsc --noEmit -p tsconfig.dev.json`, not in CI. `postcss-tailwind-css-modules` gets `typecheck` only. Replace `dev` (`pnpm tsc --watch`) with `tsdown --watch --no-clean` in the 20 packages that define one (approved, design Open Question 3).
- Correct stale guidance: `ARCHITECTURE.md` §6, §8 and §9, `AGENTS.md` verification lines, and the `tsconfig` lines in each converted package's `ARCHITECTURE.md`.
- Add a CI gate (approved, design Open Question 2; one tier after the engineer's revision): one turbo task `typecheck` (`dependsOn: ["^build"]`, no outputs), one root `typecheck` script, and one `ci.yml` step. It runs in every package that defines `typecheck`. Follow-up: retarget the two toolkits' `typecheck` to the dev config once their test errors are fixed. This is the last slice and is separable.

Out of scope:

- Fixing the 64 and 122 errors in `design-toolkit` and `map-toolkit`, and enabling both CI tiers for them (a recorded follow-up).
- `icons` and `ntds`: no test files and none expected, so no config change and no `typecheck` script.
- Splitting `postcss-tailwind-css-modules` (design Open Question 4, answer a): it keeps its single `tsconfig.json` and gets only a `typecheck` script. It has no `files` field, so its tsconfig files are published, which is why it is not split here.
- Config and script files outside `src` (`tsdown.config.ts`, `vitest.config.*`, `vite.config.ts`, `scripts/*.mjs`, `.storybook/{main,manager,preview}.ts`).
- `isolatedDeclarations`: the split leaves room to enable it for dist configs only later, but no config sets it here.
- Enabling Vitest `typecheck` mode, changing `@accelint/vitest-config`, or changing `@accelint/typescript-config` presets (`tooling/*`).

## Capabilities

### New Capabilities

None. This is tooling and configuration. No spec in `openspec/specs/` covers tsconfig, build, or type-check behavior.

### Modified Capabilities

None. No requirement changes, so `.openspec.yaml` sets `skip_specs: true`.

## Impact

- **Packages touched (config, 17 converted):** `bus`, `constants`, `converters`, `core`, `dataset`, `design-foundation`, `formatters`, `geo`, `hotkey-manager`, `logger`, `math`, `predicates`, `stream`, `stream-devtools`, `temporal`, `web-worker`, `websocket`. `bus` keeps its staged files (with two fixes) and `design-foundation` already has a `tsconfig.dist.json`. `design-toolkit` and `map-toolkit` get scripts (and the `map-toolkit` include). `icons`, `ntds` and `postcss-tailwind-css-modules` get no tsconfig change.
- **`tsdown.config.ts` edit (15):** every converted package except `bus` and `design-foundation`, which already set `tsconfig` (as do `design-toolkit` and `map-toolkit`).
- **New files:** 31 (`tsconfig.dist.json` and `tsconfig.dev.json` in 15 packages, plus `design-foundation/tsconfig.dev.json`). None is published (every converted package has a `files` field that lists `dist/**` and metadata).
- **Packages touched (code):** test files in `core`, `predicates`, `stream`, `dataset`, `logger`; one source line in `temporal`.
- **Packages touched (scripts):** `typecheck` (dev config) in the 17 converted packages; `typecheck` (dist config) plus advisory `typecheck:dev` in `design-toolkit` and `map-toolkit`; `typecheck` only in `postcss-tailwind-css-modules`; and `dev` in the 20 packages that define it (all except `icons` and `postcss-tailwind-css-modules`).
- **Docs:** `ARCHITECTURE.md`, `AGENTS.md`, and the `ARCHITECTURE.md` of each converted package (including `design-foundation`, `map-toolkit` and `bus`).
- **Root configs (approved in design Open Question 2):** `turbo.json`, root `package.json` and `.github/workflows/ci.yml`.
- **Breaking changes:** none. No exports, `package.json` `exports` or `dist/` contents change. Downstream workspace dependents are unaffected because no emitted JS or `.d.ts` should change. The per-package `dist/` diff (before versus after) is the evidence for "no output change".
- **Changeset:** none expected if every per-package `dist/` diff is empty. The edits are config, tests, docs and one local type annotation. If a diff appears, add a patch changeset for that package.
- **Known risk:** the `dev` change (design Decision 8) has not been run. Check per package that `tsdown --watch --no-clean` leaves `package.json` unchanged and works with the custom build steps in `design-foundation` and `ntds`. Bare `tsc --noEmit` checks 0 files in every split package by design, so docs name `typecheck` as the entry point. Source is no longer type-checked alone in the 17 converted packages (engineer-accepted: source should not import test-only types).
