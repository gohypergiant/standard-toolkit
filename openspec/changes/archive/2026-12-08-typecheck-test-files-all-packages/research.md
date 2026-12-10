Snapshot: 2026-12-08T18:13:39Z @ 7417e4a0

# Research Findings

# Research findings: type-checking test files across packages

Method: read-only inspection of the repo, plus experiments in copy-on-write clones under /tmp/qrspi-research (`repo/` and `builds/A..D`). Builds, `tsc -b`, `tsc --watch`, scratch configs and scratch test files ran only in the clones. The real repo is unchanged. TypeScript 5.9.3, tsdown 0.18.1, rolldown-plugin-dts 0.19.1, turbo 2.11.5, vite-tsconfig-paths 5.1.4, pnpm 12.21.0, Node 24. The `pnpm tsc` wrapper adds about 0.3s to timings.

**Specs of record.** No spec in `openspec/specs/INDEX.md` covers tsconfig, build, CI or type-check tooling. The "type-checked" scenarios in `density-variant-type`, `table-density` and `table-state-management` describe consumer-facing component type behaviour. `api-doc-generation` only maps package names to docs sections. `openspec/config.yaml` lines 100-102 and 259-260 state: design-toolkit and map-toolkit use solution-style tsconfigs, never type-check against the solution file, and use `tsconfig.dev.json` for direct tsc on tests.

**sem impact.** `getBanner` is defined at `scripts/license.js:55-57` and depends on `getFormattedHeader` (47-53). sem reports no dependents, but grep finds `getBanner` imported by 24 `tsdown.config.ts` files (22 packages plus 2 tooling). `getFormattedHeader` is also used by `HEADER_MSG` in `scripts/build-index.ts`.

**Local environment caveat.** `packages/icons/dist` was built 2026-12-03, before the Dec 4 commit that added the land-defense icons. As a result, `tsc -p tsconfig.dist.json` in design-toolkit currently exits 2 with 7 TS2339 errors, all in `src/icons/catalog.tsx`. This is a stale dependency dist, not a source error.

---

## Q1: bus configs, branch vs main

State is staged, not committed (HEAD 7417e4a0, main 9ff3d429). `packages/bus` is identical on main and HEAD.

| File | Content |
|---|---|
| `tsconfig.json` (branch) | `{"files": [], "references": [{"path": "./tsconfig.dist.json"}, {"path": "./tsconfig.dev.json"}]}` |
| `tsconfig.dist.json` | Byte-identical to main's `tsconfig.json`. Extends `@accelint/typescript-config/tsc/dom/library`. `include ["./src"]`. `exclude ["node_modules","**/*.bench.ts","**/*.test.ts","**/*.test-d.ts"]`. Options: `jsx react-jsx`, `lib ["ESNext","DOM"]`, `rootDir src`, `outDir dist`, `paths {"@/*":["./src/*"]}`, `types ["@testing-library/jest-dom"]`. |
| `tsconfig.dev.json` | `extends ./tsconfig.dist.json`. `include ["./src","./.storybook/*.tsx","**/*.bench.ts","**/*.test-d.ts"]`. `exclude ["node_modules"]`. `noEmit: true`. |
| `tsdown.config.ts` | Only change vs main is the added line `tsconfig: 'tsconfig.dist.json'`. |

Dev's `include` and `exclude` replace the dist values, so `*.test.ts` becomes included. `rootDir` and `outDir` are inherited. `$schema` is present in all three.

## Q2: files in each program (package-local files)

- **dist (8 files):** `src/index.ts`, `src/broadcast/{constants,index,types}.ts`, `src/react/{index.ts,ponyfill.ts,index.test.tsx}`, `src/test/setup.ts`.
- **dev (9 files):** the same 8 plus `src/broadcast/index.test.ts`.
- **Only in dist:** none. **Only in dev:** `src/broadcast/index.test.ts`.
- `index.test.tsx` and `test/setup.ts` are in dist because dist excludes only `**/*.test.ts`, not `.tsx`.
- Solution `tsconfig.json`: 0 files.
- `--extendedDiagnostics` file totals including libs: dist 404, dev 406.

## Q3: command behaviour in bus

| Command | Result |
|---|---|
| `pnpm tsc --noEmit` | Solution tsconfig. 0 files, silent, exit 0, writes nothing. |
| `... -p tsconfig.dist.json` | 404 files, exit 0, no output, writes nothing, about 0.8s. |
| `... -p tsconfig.dev.json` | 406 files, exit 0, no output, writes nothing, about 0.8s. |
| `tsc -b` (sandbox) | Exit 0 in about 1.2s. Builds dist then dev. Emits `.js`, `.js.map` and `.d.ts` into `dist/`, overwriting tsdown output. Also emits test outputs `dist/react/index.test.{js,d.ts,js.map}` and `dist/test/setup.*`. Writes `tsconfig.dist.tsbuildinfo` and `tsconfig.dev.tsbuildinfo` at the package root. Both `dist` and `*.tsbuildinfo` are gitignored. |
| `pnpm tsc --watch` (the `dev` script) | Prints "Starting compilation in watch mode... Found 0 errors. Watching for file changes." and never exits. On the solution tsconfig an md5 tree diff showed nothing written. `--watch -p tsconfig.dist.json` does emit into `dist/`. |

## Q4: `extends` semantics

- Docs: "`files`, `include`, and `exclude` from the inheriting config file _overwrite_ those from the base" (typescriptlang.org/tsconfig#extends). Also: "All relative paths found in the configuration file will be resolved relative to the configuration file they originated in."
- Experiment (`--showConfig`): each of `include`, `exclude` and `files` is replaced independently, not merged.
- `include`, `exclude`, `rootDir` and `outDir` resolve against the declaring file (for example `../base/a`).
- `paths` resolved against the declaring base: a child file importing `@/a` resolved to `base/a/a.ts`.
- `types` resolves from the extending (root) config's directory: a `types` entry declared in the base failed with TS2688 when the package existed only in `base/node_modules`.

## Q5: `rootDir` with `noEmit`

Files outside `rootDir` are still reported with `noEmit: true` as `error TS6059: File '...' is not under 'rootDir' ... 'rootDir' is expected to contain all source files`. Exit 2. The same error appears with `noEmit: false`. Docs: `rootDir` "enforces that all files which need to be emitted are underneath the `rootDir` path."

## Q6: solution-style configs

- `tsc --noEmit` on `files: []` plus `references`: 0 files, exit 0. `files: []` without references gives TS18002.
- `tsc -b` builds the referenced projects (bus: exit 0).
- Docs (project-references): "Referenced projects must have the new `composite` setting enabled." Also: "starting with 3.0, it is no longer an error to have an empty `files` array if you have at least one `reference`."
- Container exemption (empirical): a container with no inputs referencing non-composite leaves gives no error under `-p` or `-b`. A config that has files and references a non-composite or noEmit project gets TS6306, TS6310 and TS6305.
- `@accelint/typescript-config/tsc/dom/library` does not set `composite`. Only the `*/library-monorepo` presets set `composite: true` and `declarationMap`, and no package extends them.

## Q7: bus dev globs

`**/*.bench.ts` and `**/*.test-d.ts` match nothing in `packages/bus`. This includes `dist/` and `coverage/`, which contain no such names. Explicit `exclude: ["node_modules"]` disables the implicit outDir exclusion, but there are still no matches.

## Q8: `.storybook`

`.storybook` exists only in design-toolkit (`docs.tsx`, `main.ts`, `manager.ts`, `preview.ts`) and map-toolkit (`docs.tsx`, `preview.tsx`, `main.ts`, `manager.ts`). bus and ntds have none, so `./.storybook/*.tsx` in `bus/tsconfig.dev.json` and `ntds/tsconfig.json` matches nothing. ntds `./icons` holds 110 `.svg` files and no ts or js, so it also matches nothing.

## Q9 and Q10: design-toolkit and map-toolkit

Both packages: `jsx react-jsx`, `lib [ESNext, DOM]`, `rootDir "./"`, `outDir dist`, `paths @/*`. Dev extends dist and sets `exclude ["node_modules"]` and `noEmit: true`.

| | design-toolkit dist | design-toolkit dev | map-toolkit dist | map-toolkit dev |
|---|---|---|---|---|
| `include` | `./src` | `src/**/*.test.ts(x)`, `src/**/*.stories.tsx`, `src/test/**/*`, `.storybook/*.tsx`, `**/*.bench.ts`, `**/*.test-d.ts` | `./src`, `.storybook/*.tsx`, `./image.d.ts` | `src/**/*.test.ts(x)`, `src/test/**/*`, `.storybook/*.tsx`, `**/*.bench.ts`, `**/*.test-d.ts` |
| `exclude` | node_modules, bench, css, module.css, test.ts(x), stories, test-d, `./scripts/**`, `.storybook/*` | node_modules | node_modules, bench, test.ts(x), test-d, `**/examples/**` | node_modules |
| `types` | css-modules, node | `@testing-library/jest-dom/vitest`, css-modules, node | `@testing-library/jest-dom`, node | `@testing-library/jest-dom/vitest`, node |

Program contents (`--listFilesOnly`, files in the package only):

| Category | dt dist | dt dev | mt dist | mt dev |
|---|---|---|---|---|
| Total | 397 | 577 | 188 | 215 |
| `*.test.ts` | 0 | 34 | 0 | 49 |
| `*.test.tsx` | 0 | 74 | 0 | 18 |
| `*.test-d.ts` | 0 | 1 | 0 | 0 |
| `*.stories.tsx` | 0 | 72 | 18 | 0 |
| `src/test/setup.ts` | 1 | 1 | 1 | 1 |
| `.storybook/*.tsx` | 0 | 1 (`docs.tsx`) | 2 | 2 |
| `__fixtures__` | 5 | 5 | 8 | 7 |
| `image.d.ts` | 0 | 0 | 1 | 0 |

- No `*.bench.ts` or `examples/` directory exists in either package, so `**/examples/**` matches nothing.
- Design-toolkit dev does not include `./src` itself; non-test source enters only via imports.
- Files outside `src` matched by includes: dt dev gets `.storybook/docs.tsx`. mt dist gets `.storybook/docs.tsx`, `.storybook/preview.tsx` and `image.d.ts`. mt dev gets the two `.storybook` files but not `image.d.ts`.
- `rootDir "./"` means tsc emit would go to `dist/src/**`, unlike tsdown's flat layout.
- `.storybook/main.ts`, `manager.ts` and `preview.ts` are not matched by `*.tsx`.

## Q11: design-toolkit scripts

- `pnpm typecheck` runs `tsc --noEmit` on the solution `tsconfig.json`. It prints only `$ tsc --noEmit`, checks 0 files and exits 0 in about 0.5s (false-clean).
- `dev` (`pnpm tsc --watch`) is the same no-op shape (verified on bus).
- `typecheck` is not run by turbo. `turbo run typecheck --dry` fails with "Could not find task `typecheck` in project" (exit 1). No workflow, lefthook or script invokes it.
- Only `typecheck:scripts` (root, `tsc --noEmit -p scripts`) is in `ci.yml`.

## Q12: commit history

`07f88447` (2025-12-10, PR #665, "update ts configs to remove bogus errors post upgrade"):
- Split design-toolkit's single `tsconfig.json` into solution `tsconfig.json`, `tsconfig.dist.json` and new `tsconfig.dev.json`.
- Changed `.storybook/main.ts` `tsconfigPath` to `../tsconfig.dev.json`.
- Added `typecheck.tsconfig: ./tsconfig.dev.json` to `vitest.config.ts`, added `@vitejs/plugin-react`, and changed `src/test/setup.ts` to `jest-dom/vitest` plus a `/// <reference types>`.
- No changeset.

`ee56dbca` (2026-01-27, #766): one line, adds `./src/**/*.stories.tsx` to dev `include`, fixing module resolution in stories files. No changeset.

Other commits touching these configs:

| Commit | Package | Change | Changeset in commit |
|---|---|---|---|
| `fd267767` (#717 edit shapes) | map-toolkit | Created dist/dev and made `tsconfig.json` a solution file; also added the manual `@` alias in `vitest.config.js` | yes, as part of a feature PR |
| `7c62ee38` | map-toolkit | Added `**/examples/**` exclude | yes |
| `998dee6d` | map-toolkit | Added `./image.d.ts` | yes |
| `6640aba4` (#568) | map-toolkit | Added `.storybook/*.tsx`, `rootDir "./"`, `node` types | no |
| `56d5af89` | map-toolkit | Initial package | yes |
| `f3a9fb35`, `b48a3bda` | design-toolkit | Touched `tsconfig.json` | yes |
| `a6ed96ee` | design-toolkit | Move | no |

Changeset counts are for the whole commit, not the tsconfig change alone.

## Q13: design-foundation

- `tsconfig.json` is a normal config: extends `tsc/dom/library`, `include ["./src"]`, `exclude [node_modules, bench, test.ts, test-d]`, `rootDir "./"`, `types ["node"]`, `jsx react-jsx`.
- `tsconfig.dist.json` is `{extends ./tsconfig.json, exclude [./src/**/*.test.ts, ./src/**/*.test.tsx]}`. Its `exclude` replaces the base `exclude`.
- Both resolve the same 6 files: `src/lib/{css,utils,vite,webpack}.ts` and `src/tokens/{index,types}.ts`. `src/lib/css.test.ts` and `scripts/` are matched by neither. `vite.config.ts`, `vitest.config.ts` and `tsdown.config.ts` are also outside both.
- tsdown reads `tsconfig.dist.json` (explicit option).
- vitest uses the shared no-dom config, so `vite-tsconfig-paths` scans every `tsconfig.json` in the workspace (see Q37).
- `vite.config.ts` uses `vite-tsconfig-paths` the same way.
- tsserver picks `tsconfig.json` for `src/lib/css.ts`; `css.test.ts`, `scripts/*.mjs` and `vite.config.ts` fall to inferred projects. tsserver never selects `tsconfig.dist.json`.
- History: both files were created in `674ac9a3` as a copy of the old design-toolkit pair, and design-foundation was not updated when design-toolkit was split.

## Q14: docs accuracy

- `design-foundation/ARCHITECTURE.md` lists `tsconfig.json` as "Solution-style TypeScript config" and `tsconfig.dist.json` as "Source build TypeScript config". The first is wrong: it is a regular config with `include`/`exclude` and no `files: []` or `references`.
- design-toolkit and map-toolkit docs list solution, dist and dev. design-toolkit's "Tests and stories" is accurate. map-toolkit's "Test and Storybook" for dev is partly off: its stories are in dist, not dev.
- bus: "TypeScript config for DOM-oriented library build" was accurate on main. On the branch there are three tsconfig files and a solution-style root.
- Every other package says "TypeScript library configuration". This is accurate in that all extend `tsc/dom/library`, but it does not capture per-package `types`, `lib` or JSX differences (for example stream-devtools solid JSX).

## Q15: design-foundation node types

- `src/**` has no Node API use. Only `src/lib/{vite,webpack}.ts` import types from `vite` and `webpack`.
- Node APIs are used in `scripts/generate-{tokens,variants}.mjs` (`node:fs`, `node:path`, `node:url`) and `vite.config.ts` (`node:path`, `__dirname`). None is in any tsconfig `include`.
- Sandbox: `types: []` also gives 0 errors on the 6 files, so `types: ["node"]` currently has no visible effect on diagnostics.
- `rootDir "./"` only affects emit layout: `tsc -p tsconfig.json` emitted 18 files under `dist/src/{lib,tokens}/...`. tsdown output is flat.
- Outside-`src` files in any include: none.

## Q16: simple tsconfig.json files

- Semantically identical (`extends tsc/dom/library`, `include ./src`, `exclude [node_modules, bench, test.ts, test-d]`, `rootDir src`, `outDir dist`, `paths @/*`): constants, converters, core, dataset, formatters, math, temporal, web-worker, websocket.
- `websocket` differs only in key order (`exclude` before `include`).
- `geo` adds `**/__fixtures__` and `**/__snapshots__` to `exclude`.
- `predicates` adds `**/__fixtures__` to `exclude`.

## Q17: jsx, lib, types, rootDir, paths

All have `paths {"@/*":["./src/*"]}`. The default `lib` is `["es2023","dom","dom.iterable"]`.

| Package | jsx | jsxImportSource | lib | types | rootDir |
|---|---|---|---|---|---|
| bus | react-jsx | - | esnext, dom | `["@testing-library/jest-dom"]` | src |
| design-foundation | react-jsx | - | esnext, dom | `["node"]` | `./` |
| hotkey-manager | react-jsx | - | esnext, dom | jest-dom | src |
| icons | react-jsx | - | default | unset | src |
| logger | react-jsx | - | esnext, dom | jest-dom | src |
| ntds | react-jsx | - | default | `[]` | `.` |
| stream | react-jsx | - | esnext, dom | jest-dom | src |
| stream-devtools | preserve | solid-js | esnext, dom | unset | src |

Ambient loading (from program file lists):
- With `types` set, only the listed entries auto-load; anything else enters only via imports.
- bus, hotkey-manager, stream and logger: jest-dom plus vitest (imported by setup files). `@types/react` arrives by import in bus, hotkey-manager and stream. No `@types/node`.
- design-foundation: `@types/node` (66 files) via `types`. No react or vitest.
- ntds: only `@types/react` (by import).
- icons and stream-devtools: `types` is unset, so everything under `node_modules/@types` of the package and its ancestors loads. Root has `@types/node`, so the program includes it (66 files), plus `@types/react` by import.
- Vitest globals types are never loaded (no `vitest/globals` anywhere).

## Q18: test-like files in the program today

Config is `tsconfig.json`, or `tsconfig.dist.json` where it exists. Counts are test-like files in the program versus on disk.

| Package | In program (names) |
|---|---|
| bus | 2 of 3: `src/react/index.test.tsx`, `src/test/setup.ts`; the `.test.ts` is excluded |
| core | 1 of 54: `src/object/lens/__fixtures__/lens-objects.ts`; test-d and tests are excluded |
| design-foundation | 0 of 1 |
| design-toolkit dist | 6: `src/test/setup.ts` + 5 `__fixtures__` |
| hotkey-manager | 19 of 19: 18 `*.test.ts` + `src/test/setup.ts`, because it excludes only bench and test-d |
| logger | 1 of 5: `src/test.setup.ts`; `*.test.ts` is excluded |
| map-toolkit dist | about 27-29: 18 stories, 2 `.storybook`, 8 fixtures, `src/test/setup.ts` |
| postcss-tailwind-css-modules | 1 of 1: `src/index.test.ts`, because it excludes only node_modules |
| predicates | 1 of 32: `src/test.setup.ts`; fixtures and bench are excluded |
| stream | 2 of 20: `src/test/{setup,utils}.ts`; `.test.ts(x)` is excluded |
| stream-devtools | 0 of 3 |
| geo, converters, dataset, formatters, math, temporal | 0 |
| constants, icons, ntds, web-worker, websocket | none exist |

No package-local `tsconfig.json` in the repo covers `*.bench.ts` or `*.test-d.ts` except via the explicit design-toolkit and map-toolkit dev configs and bus dev (which has no such files).

## Q19: stream-devtools JSX

- `src/components/*.tsx` (solid) are typed via `jsx preserve` plus `jsxImportSource solid-js`.
- `src/react/plugin.tsx` and `src/react/__tests__/plugin.test.tsx` carry `/** @jsxImportSource react */`. `src/react/panel.tsx` has no JSX.
- tsdown auto-resolves `tsconfig.json`. Changing `jsx` from `preserve` to `react-jsx` changed the JS of the react `plugin-*.js` chunk (new hash). Removing only `jsxImportSource` changed nothing, because the pragma governs that file. Solid files are compiled by `vite-plugin-solid` (excludes `src/react/`).
- Vitest: `vite-plugin-solid({exclude: /src[/\\]react[/\\]/})` plus `esbuild.jsx: 'automatic'`; 12 tests pass in the sandbox.
- Scratch tsc including the tests: 0 errors, with or without the pragma.

## Q20: stream-devtools build

- Entries are `src/index.ts`, `src/production.ts`, `src/react/index.ts` and `src/react/production.ts`. `unbundle: false`, `exports: false`, `platform: browser`.
- The package.json `exports` are hand-maintained (`.`, `./production`, `./react`, `./react/production`, `./package.json`).
- `dist/` after a build: 10 `.js`, 7 `.js.map`, 7 `.d.ts`, including hashed chunks `7TSS377A-*`, `VN5QTPB3-*`, `components-*`, `plugin-*`, `store-*`, `web-*` and d.ts chunks `panel-*`, `store-*`, `types-*`.
- No `__tests__` output. With `eager` unset, the dts program roots are the entry modules only (see Q25), so declaration output never pulls in tests.

## Q21: icons

- `src/svg`: 266 `.svg`. `src/icons`: 266 generated `.tsx` plus `index.ts` (267 files, tracked). `src/template.js` is the svgr template that stamps "THIS IS A GENERATED FILE". `src/index.ts` is a header plus a biome-ignore comment (18 lines, no exports).
- tsdown entry: `src/icons/**/*.{ts,tsx}`.
- Scripts: `generate:icons` (`svgr --no-prettier --config-file svgr.config.mjs -- src/svg`), `build` = `pnpm generate:icons && pnpm tsdown && pnpm run license && pnpm run check --linter-enabled=false`, `check` (`biome check --write .`), `license`.
- devDependencies: biome-config, typescript-config, vitest-config, `@svgr/cli`, `@types/react`, `@types/react-dom`, prettier, tsdown. No `typescript` and no `vitest`.
- No `test` script and no vitest config. The tsc program is 269 files (the `.js` template is included via `allowJs`).

## Q22: tsc resolution

For icons and postcss-tailwind-css-modules (no `typescript` devDependency), `pnpm tsc` and `pnpm exec tsc` both run the workspace-root `node_modules/.bin/tsc`, version 5.9.3. Root `package.json` has `typescript ^5.9.3`. `.npmrc` holds only `registry` and `fund=false`. `pnpm-workspace.yaml` has `publicHoistPattern` for `*@vitest/coverage-istanbul*` and `*prettier-plugin-tailwindcss*` only, and `linkWorkspacePackages: false`.

## Q23: `@types/node` and Node usage

- `@types/node ^24` is declared in root, design-foundation, design-toolkit, map-toolkit, ntds, postcss-tailwind-css-modules, tooling smeegl and constellation-tracker, and apps docs and next. syncpack pins it to `^24`.
- `packages/*/src` has no `node:*` imports, no `Buffer` and no `__dirname`.
- `process.env.NODE_ENV` appears in `map-toolkit/src/map-cursor/store.ts:100`. stream-devtools `src/index.ts` and `src/react/index.ts` use a local `declare const process`.
- Node APIs appear in package-root configs and scripts: `vite.config.ts` and `vitest.config.js` (`node:path`, `__dirname`) in design-toolkit, design-foundation and map-toolkit, and `design-foundation/scripts/*.mjs`.
- Test, bench and setup files use no Node globals.

## Q24: tsdown tsconfig option

- `tsconfig` is set in 4 configs: bus (`tsconfig.dist.json`), design-toolkit, design-foundation and map-toolkit. The other 18 do not set it.
- When unset, `findTsconfig(cwd)` is `up('tsconfig.json', {cwd})`, the nearest `tsconfig.json` (the package's own file). tsdown passes that path to rolldown and to rolldown-plugin-dts.
- Rolldown (docs, `string` mode): the resolver uses `compilerOptions.paths` and `baseUrl`; the transformer uses select compiler options (jsx, decorators and so on). `references` and `include`/`exclude` are used only in `tsconfig: true` auto-discovery, which tsdown does not use.
- rolldown-plugin-dts parses the full file (`include`, `exclude`, `files`, `references`) but only `compilerOptions` change output (see Q25).
- Experiment: with `include ["./nonexistent"]` and `exclude ["**/*"]` in bus dist, the build output was byte-identical.

## Q25: dts production

- With `isolatedDeclarations` unset, `oxc` is false and the TypeScript path is used. For each module it calls `createTsProgram`: `parseJsonConfigFileContent(tsconfigRaw, ..., dirname(tsconfig))`, then `ts.createProgram` with `rootNames = [id, ...entries]`, where `entries` are the rolldown entry modules (`eager` unset).
- `parsedConfig.fileNames` is used as roots only when `eager: true`. Programs are reused across modules, and each file is emitted with `program.emit(file, ..., emitOnlyDtsFiles=true, forceDtsEmit=true)`.
- Plugin default options are spread first and tsconfig `compilerOptions` override them. The defaults are `declaration: true`, `noEmit: false`, `emitDeclarationOnly`, `noEmitOnError: true` and `skipLibCheck: true`. `noEmit: true` in a tsconfig is overridden with a warning when printed.
- So `include`/`exclude` do not affect emitted declarations. Only `compilerOptions` apply.
- If the config has `references` and a file is not in the program, the plugin throws "Unable to load ...; You have "references" in your tsconfig file. Perhaps you want to add `dts: { build: true }`". This is why bus needs `tsconfig: 'tsconfig.dist.json'`: building bus with the solution tsconfig and no option fails with that error (exit 1).
- Experiments on bus: building with `tsconfig.dev.json` (tests included, `noEmit: true`) produced a dist byte-identical to the dist.json build.

## Q26: options that affect emitted JS

Empirical (sandbox rebuilds, comparing JS):
- **`paths`:** emptying `paths` in hotkey-manager produced `UNRESOLVED_IMPORT` warnings and left bare `@/actions/...` imports in the output, with exit 0. With `paths`, alias imports become relative `.js` imports (for example `"../../stores/event-store/index.js"`).
- **`jsx`:** stream-devtools, `preserve` to `react-jsx` changed the react plugin chunk.
- **`useDefineForClassFields=false` and `target=es2015`:** both changed bus `broadcast/index.js` (it has a class).
- No observed effect: `verbatimModuleSyntax=false` (bus, hotkey-manager, stream-devtools), `jsx` in bus (no JSX), `target` in stream-devtools and hotkey-manager, and `jsxImportSource` alone.
- Non-test sources importing `@/*`: core (12 files), design-toolkit (62), geo (6), hotkey-manager (25), map-toolkit (34). Test-only alias users: bus (1), design-toolkit (14), hotkey-manager (14), map-toolkit (9).
- No built JS or `.d.ts` contains an unresolved `@/` import.

## Q27: dist contents by extension

All dists on disk (built 2026-12-03 to 2026-12-08, so stale relative to HEAD in places):

| Package | Files by extension |
|---|---|
| bus | js 6, js.map 4, d.ts 6 |
| constants | js 4, js.map 3, d.ts 4 |
| converters | js 10, js.map 8, d.ts 8 |
| core | js 52, js.map 47, d.ts 52 |
| dataset | js 4, js.map 2, d.ts 4 |
| design-foundation | js 6, js.map 5, d.ts 6, css 4 |
| design-toolkit | js 388, js.map 323, d.ts 386, css 65 |
| formatters | js 5, js.map 2, d.ts 5 |
| geo | js 46, js.map 43, d.ts 46 |
| hotkey-manager | js 34, js.map 19, d.ts 34 |
| icons | js 260, js.map 259, d.ts 260 |
| logger | js 8, js.map 7, d.ts 8 |
| map-toolkit | js 152, js.map 127, d.ts 97 |
| math | js 5, js.map 4, d.ts 5 |
| ntds | js 51, js.map 49, d.ts 51, json 1, png 1 |
| postcss-tailwind-css-modules | cjs 2, d.cts 1, d.ts 1, js 1, js.map 1, map 1 |
| predicates | js 32, js.map 31, d.ts 31 |
| stream | js 22, js.map 19, d.ts 22 |
| stream-devtools | js 10, js.map 7, d.ts 7 |
| temporal | js 3, js.map 2, d.ts 3 |
| web-worker | js 2, js.map 1, d.ts 2 |
| websocket | js 1, d.ts 1 |

No `.d.ts.map` exists anywhere. No dist contains `*.test.*`, `*.bench.*`, `*.test-d.*`, `__fixtures__`, `__tests__`, `test.setup` or `src/test` outputs.

## Q28: package.json rewrites

tsdown 0.18.1 `writeExports` rewrites `main`, `module`, `types` and `exports` (plus `publishConfig.exports` for dev exports), and only writes when the serialized content differs. `exports` is `true` in all packages except design-foundation, ntds and postcss (object with `customExports`) and stream-devtools (`false`). I ran `tsdown` per package in a sandbox clone for all 22 packages from the committed package.json: all exit 0 and no `package.json` changed. This was not a real `git status` after `pnpm build`, because the sandbox has no git and I did not run `pnpm build` (pre-steps would rewrite tracked files).

## Q29: reproducibility

- `getBanner()` embeds only `new Date().getFullYear()` (currently 2026), plus the fixed license text. No date, version or git data.
- Repeated clean builds (3-5 runs) were byte-identical for bus, core, geo, postcss, design-foundation and stream, including maps, d.ts and filenames.
- stream-devtools (`unbundle: false`) is not deterministic for declarations: JS and maps were identical across 5 builds, but d.ts chunk names and identifier suffixes varied run to run (`panel-nbIZxxkd.d.ts`, `panel-Ca7QIaym.d.ts`, `panel-bfo_DFGj.d.ts`; `react_jsx_runtime1/3`, `_tanstack_devtools0/1`). The real `dist/` has `panel-bfo_DFGj.d.ts`, one of the observed outcomes.

## Q30: build steps beyond tsconfig

- **design-foundation:** `build` = `pnpm generate && pnpm tsdown`. `generate` = `gen:tokens` (zx), `gen:variants` (node), `license`, `format`. These rewrite tracked `src/tokens` (7 files) and `src/variants` (3 files), and run license/format `--write`. tsdown `rollup-plugin-copy` (`src/**/*.css` to `dist`, `writeBundle`) plus `customExports` adds `./styles` = `./dist/index.css`.
- **ntds:** `build` = `build:icons:color` + `build:icons:masked` (smeegl from `icons/` into tracked `src/core` (48) and `src/spritesheets` (3)), `license`, `format`, then tsdown. A copy plugin copies spritesheet `json` and `png` to `dist/spritesheets`; `customExports` adds those exports.
- **icons:** `generate:icons`, tsdown, `license`, `check --linter-enabled=false`. These rewrite tracked `src/icons`.
- **postcss-tailwind-css-modules:** `build` is just `pnpm tsdown` (esm + cjs, `customExports` only reorders the `.` export).
- None of the generators reads a tsconfig.
- Not executed here: the full `build` scripts (they write tracked files). I ran only tsdown.

## Q31: bus build comparison

Three sandbox bus variants were built with `tsdown`:
- (A) branch config with `tsconfig.dist.json`;
- (B) main's `tsconfig.json` and `tsdown.config.ts`;
- (C) solution `tsconfig.json` with no `tsconfig` option.

A and B: identical file lists (16 files) and `diff -r` shows byte-identical dist; `package.json` unchanged in both. C failed at dts with the Q25 error (exit 1).

## Q32: vitest configs

Shared no-dom (`@accelint/vitest-config/no-dom`):
- plugin `vite-tsconfig-paths`.
- `test.watch false`, `clearMocks`, `mockReset`, `restoreMocks` all true, `passWithNoTests true`.
- coverage: istanbul, reporters `json`, `json-summary`, `lcov`, `text`, `enabled true`, `clean true`, `reportsDirectory ./coverage`.
- `passWithNoTests` is also set inside `coverage`, where it is likely a no-op.
- `typecheck` is not set.

Shared dom adds `@vitejs/plugin-react`.

| Package | Base | Environment, globals, setup |
|---|---|---|
| bus | dom | jsdom, `globals: true`, `./src/test/setup.ts` |
| hotkey-manager | dom | happy-dom, `globals: true`, `./src/test/setup.ts` |
| logger | dom | jsdom, `globals: true`, `./src/test.setup.ts` |
| stream | dom | jsdom, `globals: true`, `./src/test/setup.ts` |
| design-toolkit | dom | jsdom, `globals: true`, `./src/test/setup.ts`; `exclude ['./storybook-static']`, tailwind plugin, `typecheck.tsconfig` |
| map-toolkit | dom | jsdom, `globals: true`, `./src/test/setup.ts`; manual `@` alias, `server.deps.inline` |
| predicates | no-dom | `./src/test.setup.ts` (fast-check config) |
| stream-devtools | no-dom | solid plugin, esbuild automatic JSX, `env.NODE_ENV=development` |
| temporal, constants, web-worker, websocket | dom | defaults (node env) |
| converters, core, dataset, formatters, geo, math, postcss, design-foundation | no-dom | defaults (node env) |

`@vitest-environment` docblocks: only in stream-devtools (`production-noop.test.ts` and `plugin.test.tsx`, both jsdom).

## Q33: test-d and typecheck

- `pnpm test` (`vitest --dir=src`) does not discover any `*.test-d.ts`. `vitest list` in core showed 0 test-d and 46 `.test.ts`. With `--typecheck.only` all 7 appear.
- Vitest `typecheck` is not enabled in any package (no `typecheck.enabled`).
- design-toolkit `typecheck.tsconfig: ./tsconfig.dev.json` is inert: `vitest list` there also discovers 0 test-d files, although `src/lib/types.test-d.ts` exists.
- In core, all 7 test-d files are excluded from tsconfig, so nothing exercises them.
- design-toolkit's `tsconfig.dev.json` does include `src/lib/types.test-d.ts`, and it currently has 1 error (TS2344).

## Q34: vitest APIs without imports

A scan of every test, bench, test-d and helper file found no use of ambient `describe`, `it`, `expect`, `vi`, `beforeEach` and so on without importing from `vitest`. Two scanner hits (predicates `is-noyes` `index.bench.ts` and stream `stream-client-provider.test.tsx`) were false positives (`regex.test(...)`, `<div>test</div>`). So `globals: true` (bus, hotkey-manager, logger, stream, design-toolkit, map-toolkit) is not needed by test source today. At runtime it exposes globals, which matters for Testing Library auto-cleanup and for the bare `@testing-library/jest-dom` entry. For types it has no effect, because `vitest/globals` is never in `types`.

## Q35: jest-dom typing

- `@testing-library/jest-dom` (main): `types/index.d.ts` references `jest.d.ts`, which augments the global `jest.Matchers`. Vitest's `Assertion` extends `jest.Matchers`, so matchers type-check.
- `@testing-library/jest-dom/vitest`: `types/vitest.d.ts` augments `vitest`'s `Assertion` and `AsymmetricMatchersContaining`.
- `@testing-library/jest-dom/matchers`: standalone matcher object types, no augmentation. It is used with `expect.extend(matchers)`.
- Verified on bus with a scratch test using `toBeInTheDocument()`: `types: ["@testing-library/jest-dom"]` OK; `["@testing-library/jest-dom/vitest"]` OK; `[]` gives TS2339; `["@testing-library/jest-dom/matchers"]` gives TS2339.
- Setup files: bus, hotkey-manager, stream and map-toolkit import `/matchers` and `expect.extend`. logger imports `/vitest`. design-toolkit imports `/vitest` plus `/// <reference types="@testing-library/jest-dom/vitest"/>`.
- jest-dom matcher usage: no test files in bus, hotkey-manager, logger or stream-devtools; 1 file in stream; 70 in design-toolkit; 4 in map-toolkit.

## Q36: test helpers and tsdown negations

Helper files:
- `src/test/setup.ts`: bus, hotkey-manager, design-toolkit, map-toolkit, stream.
- `src/test/utils.ts`: stream.
- `src/test.setup.ts`: logger, predicates.
- `__fixtures__`: core 1, geo 1, predicates 3, design-toolkit 5, map-toolkit 8.

Negations:
- bus, hotkey-manager and map-toolkit: `!src/test`.
- design-toolkit: `!src/test` and `!**/__*__`.
- stream: `!src/test/**`.
- logger: `!src/test.setup.ts/` (trailing slash).
- predicates: `!src/test.setup.ts`.
- design-foundation: `!**/__*__`.
- Others: `!**/__fixtures__` plus the `.{d,stories,test,test-d,bench}` pattern.

None of these helper files appear in any dist.

## Q37: vite-tsconfig-paths 5.1.4

- With no `projects` option it runs `tsconfck.findAll(workspaceRoot, ['tsconfig.json','jsconfig.json'])`, where `workspaceRoot` is Vite's `searchForWorkspaceRoot` (the repo root). It reads every `tsconfig.json` in the workspace (skipping `.git` and `node_modules`) and does not discover `tsconfig.dist.json` or `tsconfig.dev.json` unless referenced.
- For a config with `references`, it adds the referenced projects, re-inserts the parent and creates no resolver for the parent when `files` is empty and `include` is missing ("skipping ... no files can be matched").
- Each resolver applies only to importers matched by that config's `include`/`exclude`. This is why dist and dev resolvers split source and tests.
- map-toolkit's manual `@` alias in `vitest.config.js` was added in `fd267767`, the same commit that made its tsconfig solution-style.
- bus tests pass under both main's layout and the branch layout (2 files, 52 tests each in the sandbox).

## Q38: workspace imports from tests

- **Test and bench files importing `@accelint/*`:**
  - converters importing `@accelint/predicates` (type-only, 3 files).
  - formatters importing `@accelint/constants/units` (type-only).
  - stream-devtools importing `@accelint/stream` (value, 2 files).
  - bus importing `@accelint/core` (`uuid`) and `@accelint/vitest-config/mocks/broadcast-channel` (a `.ts` file).
  - design-toolkit importing icons, core, bus and predicates.
  - map-toolkit importing core, bus, geo, hotkey-manager and predicates.
- **Resolution:** workspace links are `workspace:*` symlinks. The packages' `exports` map to `./dist/*.js`. TypeScript (bundler resolution) and Vitest both resolve through `dist`.
- **Unbuilt dist:** removing `stream/dist` makes `vitest` in stream-devtools fail ("Failed to resolve entry for package "@accelint/stream"") and `tsc` fail with TS2307.
- **Turbo `dependsOn`:** `build` = `["index","^index","^build"]`; `test` = `["^build"]`; `bench` = `["^build"]`. `turbo run test --dry` for converters shows deps `constants#build`, `math#build`, `predicates#build` and tooling builds.

## Q39: benches and other files

- `*.bench.ts` exist only in `predicates` (`is-noyes`, `is-number`, `is-string`).
- 14 packages have a `bench` script (`vitest bench --run --dir src`), and turbo `bench` is wired, but most have no bench files.
- Within `packages/*`, `*.stories.tsx` are only in design-toolkit (72) and map-toolkit (18). `.storybook` is only in those two. `examples/` and `*.visual.tsx` do not exist in `packages/*`.
- `*.visual.tsx` files exist only in `apps/next` (outside the question's scope).

## Q40: undeclared test imports

Scanning bare specifiers in test-like files (including stories) against `dependencies`, `devDependencies`, `peerDependencies` and `optionalDependencies`:
- Only one is undeclared: `geojson` in map-toolkit (10 files, type-only). It is provided via declared `@types/geojson`, which exists in `map-toolkit/node_modules/@types`.
- Everything else is declared. `bus` `type-fest` and `@accelint/vitest-config` are declared but not CJS-resolvable by my script (types-only or exports without `./package.json`).
- `jsdom` is declared only by design-toolkit and `happy-dom` only by hotkey-manager. bus, logger, stream and map-toolkit use `environment: 'jsdom'` without declaring `jsdom`. It resolves through vitest's pnpm peer linking.

## Q41 and Q42: scratch tsc over all test-like files

Scratch configs in the sandbox extended each package's own config with `include ["./src"]`, `exclude ["node_modules"]` and `noEmit`. Every test-like file was in the program (for example core 54/54, geo 24/24). Run time was 0.7-1.1s per package.

| Package | Errors | By code | Cause |
|---|---|---|---|
| core | 6 | TS7034 x2, TS7005 x4 (`array/every` and `array/some` tests, `const emptyArr = []`) | `strict` / noImplicitAny |
| predicates | 5 | TS2532 x4 (`is-between`, `is-not-between`), TS7053 x1 (`is-noyes`) | `noUncheckedIndexedAccess`; noImplicitAny |
| stream | 9 | TS2532 x9 (`transport.test.ts`, `use-websocket-stream.test.tsx`) | `noUncheckedIndexedAccess` |
| logger | 82 | TS2722 x27, TS2554 x27, TS18048 x25, TS2352 x3, all in `callsite.test.ts` and `environment.test.ts` | third-party plugin typing (loglayer optional `onBeforeDataOut(params, loglayer)`), CallSite casts |
| dataset | 2 | TS2322 x2 (`lenses.test.ts:645,692`) | first-party generic mismatch (`LayerDataset<"GEOJSON","WFS">`) |
| temporal | 2 | TS2322 in non-test `src/timers/index.ts:53,96` ("Timeout" not assignable to number) | ambient: including vitest changes the load order of `@types/node` globals so `setTimeout` resolves to the Node overload |
| geo, hotkey-manager, converters, math, stream-devtools, formatters, design-foundation, postcss-tailwind-css-modules, bus | 0 | - | - |

Classification across all packages:
- **Missing ambient types:** none from vitest, jest-dom, node or DOM lib. The ambient effect is the temporal ordering case. In design-toolkit and map-toolkit there are also TS2307 (`./atlas.png`, because `image.d.ts` is not in map-toolkit's dev program) and TS5097 (a `.tsx` extension import).
- **Strict flags:** `noUncheckedIndexedAccess`, `noImplicitAny` and strictNullChecks dominate. No `verbatimModuleSyntax`, `noImplicitOverride` or `isolatedModules` diagnostics appeared.
- **JSX typing:** none.
- **Third-party generics and shapes:** logger, dataset, map-toolkit deck.gl `Layer` mocks (TS2740), design-toolkit Storybook `StoryAnnotations`.

For reference, design-toolkit's current dev program has 64 errors: TS2532 x40 and TS18048 x9 (mostly `segment-configs.test.ts`), TS2339 x7 (stale icons dist), TS7006 x2, TS2345 x2, TS2322 x2, TS5097 x1, TS2344 x1. map-toolkit's dev program has 122 errors in test files (labels.test.ts 59, display-shape-layer 19, and so on) across TS2322, TS2739, TS2345, TS2740, TS18047 and TS2532. map-toolkit dist is clean.

## Q43: errors in a test file under each config (bus, scratch files in sandbox)

- `.test.ts` error: reported only under `-p tsconfig.dev.json`. It is excluded from dist and not reported under the solution file.
- `.test.tsx` error: reported by dist and dev.
- Solution `tsconfig.json` (and bare `tsc --noEmit`): reports nothing, exit 0.
- `tsc -b`: reports both, exit 1.
- Note: a `x.test.ts` and `x.test.tsx` with the same basename are deduplicated by TypeScript's extension priority.

Timings (wall clock, single run, direct tsc unless noted):

| Package | solution | dist | dev |
|---|---|---|---|
| bus | 0.2-0.34s (0.34s via pnpm) | 0.64-0.83s | 0.71-0.82s |
| design-toolkit | 0.28s | 3.4s | 5.4s |
| map-toolkit | 0.22s | 3.2s | 2.6s |

## Q44: tsserver project selection

- TS 3.9 release notes ("Support for 'Solution Style' tsconfig.json Files") say the language server walks up for a `tsconfig.json` and, for a `files: []` plus `references` container, looks for the referenced project that contains the file.
- Empirical `projectInfo` with TS 5.9.3 on bus:
  - `src/broadcast/index.ts`, `src/react/index.test.tsx` and `src/test/setup.ts` map to `tsconfig.dist.json`.
  - `src/broadcast/index.test.ts` maps to `tsconfig.dev.json`.
  - `tsdown.config.ts` and `vitest.config.js` map to inferred projects.
  - With the `references` order reversed, the shared files all map to `tsconfig.dev.json`, so the first listed reference wins.
- design-toolkit: `src/lib/types.ts` maps to dist, and stories, tests and `.storybook/docs.tsx` map to dev. `.storybook/main.ts` maps to an inferred project.
- design-foundation: `src/lib/css.ts` maps to `tsconfig.json`; `css.test.ts` maps to an inferred project. core: `index.test.ts` and `index.test-d.ts` map to inferred projects. hotkey-manager `*.test.ts` maps to `tsconfig.json`.

## Q45: files outside `src` in no tsconfig

Not in any tsconfig program: `tsdown.config.ts` (every package), `vitest.config.js` or `.ts` (every package that has one), `typedoc.mjs` (most packages), plus:
- design-foundation: `prettier.config.js`, `vite.config.ts`, `scripts/*.mjs`.
- design-toolkit: `.storybook/{main,manager,preview}.ts`, `postcss.config.mjs`, `prettier.config.js`, `vite.config.ts`.
- map-toolkit: `.storybook/{main,manager}.ts`, `.storybook/assets/js_cols.min.js`, `postcss.config.mjs`, `vite.config.js`.
- icons: `svgr.config.mjs`.
- tooling: `constellation-tracker/test/**`, `smeegl/test/**`, `vitest-config/{dom,no-dom}.js` and `mocks/broadcast-channel.ts`, `prettier-config/prettier.config.js`.
- apps: docs and next config files.

tsserver puts these in inferred projects (verified). `.vscode/settings.json` sets no implicit project config, so editor defaults apply (not verified here).

## Q46: VS Code and root tsconfig

- `.vscode/settings.json` TypeScript-related setting: `js/ts.tsdk.path: node_modules/typescript/lib` (workspace TS). It also sets Biome as the formatter for ts, js and json, with `source.organizeImports.biome` on save.
- `.vscode/extensions.json` is recommendations only (no TypeScript-specific extension).
- There is no root `tsconfig.json`. Root-level `scripts/*.ts` are covered by `scripts/tsconfig.json` (`extends tsc/no-dom/app`, `include ["./*.ts"]`, `noEmit`, `types ["node"]`), run through `typecheck:scripts` (about 0.8s). It includes only `build-index.ts` and `rac-deps.ts`, not the `.mjs` or `.js` scripts.

## Q47: references to tsconfig names (outside the tsconfig files)

- `tsdown.config.ts` `tsconfig:` option: bus, map-toolkit, design-foundation and design-toolkit (all `tsconfig.dist.json`).
- `design-toolkit/.storybook/main.ts:58` `tsconfigPath: '../tsconfig.dev.json'`. `design-toolkit/vitest.config.ts:27` `typecheck.tsconfig: './tsconfig.dev.json'`.
- `vite-tsconfig-paths` usage: `tooling/vitest-config/no-dom.js`, `design-toolkit/vite.config.ts`, `design-foundation/vite.config.ts`. It resolves `tsconfig.json` names implicitly.
- Docs and config mentions: `AGENTS.md`, `ARCHITECTURE.md`, `openspec/config.yaml`, package `ARCHITECTURE.md` trees, `apps/docs` vitest-config docs, `tooling/vitest-config/README.md`, and archived openspec tasks.
- No script, workflow or `scripts/` file references tsconfig by name.
- typedoc is never invoked: no script, workflow or dependency. `typedoc.mjs` files are stubs `{name: '@accelint/...'}`.

## Q48: scripts invoking tsc

- `dev: pnpm tsc --watch` exists in 20 packages. icons and postcss have no `dev`. Only design-toolkit has `typecheck`. `apps/docs` has `types:check`.
- Turbo `dev` task: `dependsOn ["^build"]`, `persistent: true`, `cache: false`. `turbo run dev --dry` shows `pnpm tsc --watch` for those 20.
- In core (`rootDir src`, preset `declaration: true`, no `noEmit`), `tsc --watch` wrote into `dist/` (sandbox): 8 new files (including `__fixtures__/lens-objects.{js,d.ts,js.map}` and `.js.map`) and all 53 `.js` files rewritten, so it overlaps tsdown's flat output paths. Packages with `rootDir "./"` (design-foundation, ntds, design-toolkit, map-toolkit) would emit `dist/src/**`. Solution-style packages (bus, design-toolkit, map-toolkit) emit nothing from `tsc --watch`.

## Q49: turbo

- A script with no `tasks` entry is not runnable: `turbo run typecheck --dry` returns "Could not find task `typecheck` in project" (exit 1), even though design-toolkit has the script.
- There is only a root `turbo.json`; no package-level files.
- Tasks and `dependsOn`:

| Task | `dependsOn` | `outputs` | Caching |
|---|---|---|---|
| `index` | - | `src/index.ts` | `cache: false` |
| `pre-build` | - | `dist/**`, `build/**` | cached |
| `build` | `index`, `^index`, `^build` | `dist/**`, `build/**`, `.next/**`, `!.next/cache/**` | cached |
| `test` | `^build` | `coverage/**` | cached |
| `bench` | `^build` | - | cached |
| `lint`, `lint:package` | none | - | cached |
| `dev` | `^build` | - | `cache: false`, persistent |
| `preview` | `^build` | - | `cache: false`, persistent |
| `check` | `license` | - | `cache: false` |
| `license` | `index` | - | `cache: false` |
| `format`, `format:check` | `license` | - | `cache: false` |
| `constellation-tracker` | `^constellation-tracker` | - | `cache: false` |
| `context` | `index` | - | cached |

## Q50: workflows

`ci.yml` (push to main, pull_request opened/synchronize) runs one job in order: checkout, cache, setup pnpm, `pnpm install`, `pre-build`, `build`, `format:check`, `lint`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`, `test`. No package `tsc`.

| Workflow | build | lint | test | tsc |
|---|---|---|---|---|
| `release.yml` | yes (via `changeset:release` = `pnpm run build && changeset publish`) | no | no | no |
| `release-beta.yml` | yes | yes | yes | no |
| `publish-experimental.yml` (`workflow_dispatch`) | yes | yes | no | no |
| `visual-regression.yml` | yes | no | no | no |
| `memlab.yml` | yes | no | no | no |
| `coverage-comment.yml` (main and PR) | yes | no | yes | no |

`security.yml`, `experimental-age-tracker.yml`, `copilot-setup-steps.yml` and `visual-regression-update.yml` run none of these.

CI durations for recent successful runs (job total, Build / Lint / Test / lint:fs):
- Run 47895801939: 317s; Build 104s, Lint 2s, Test 119s, lint:fs 49s.
- Run 47893931921: 201s; Build 65s, Test 66s, lint:fs 35s.
- Run 48109838081: 188s; Build 3s (turbo cache hit), Test 111s, lint:fs 29s.

## Q51: release docs vs workflows

- `EXPERIMENTAL_RELEASE.md`: "Quality Bar: Minimal (build + types + lint only)". Gates: build, "Types pass (no TypeScript errors)", lint. Workflow: build and lint only, no tsc step.
- tsdown exits 0 on type errors (verified by appending a type error to bus `src/index.ts`: build exit 0, `tsc` reports TS2322), so the "types" gate is not enforced.
- `BETA_RELEASE.md`: "Quality Bar: Full"; the quality checks line says "build, lint, and test". `release-beta.yml` runs exactly that. The doc's other mention lists only `pnpm run build`.
- `release.yml` publishes stable with build only.
- `documentation/workflows.md` principle 2 lists "Type-checking" as a quality gate, which no workflow runs.

## Q52: hooks

`lefthook.yml`: pre-commit runs `pnpm run check && pnpm run format:deps` (`stage_fixed: true`); pre-push runs `pnpm run audit:docblocks || true`. `.pre-commit-config.yaml` has detect-secrets, check-yaml and a trufflehog docker hook. No hook runs `tsc`. Installed hooks in `.git/hooks`: pre-commit, pre-push, prepare-commit-msg (lefthook).

## Q53: statements about tsc commands and solution tsconfigs

| Source | Statement | Accurate? |
|---|---|---|
| `ARCHITECTURE.md` §8 gate | `pnpm tsc --noEmit -p tsconfig.dist.json` in design-toolkit and map-toolkit | Correct for them, but omits bus, which is solution-style on this branch. Locally design-toolkit currently fails because of the stale icons dist. |
| §8 | "Their `tsconfig.json` is solution-style ... and reports false-clean" | True (verified). |
| §8 | "Other packages have a single `tsconfig.json` and `pnpm tsc --noEmit` works as expected" | Not accurate: bus is solution-style on the branch, design-foundation has `tsconfig.dist.json`, and for most packages the bare config does not check tests. |
| §8 | "CI additionally runs ... `typecheck:scripts`" | True; CI runs no package tsc. |
| §9 | design-toolkit `typecheck` is false-clean | True. |
| `AGENTS.md` lines 62, 64, 65, 78 | Same gate and false-clean statements, plus "test-file errors low priority" | Consistent with the above. |
| `openspec/config.yaml` 100-102, 259-260 | Solution tsconfigs in design-toolkit and map-toolkit are a no-op for tsc | True. |
| `openspec/changes/table-option-passthrough/design.md:114` | Calls `pnpm tsc --noEmit -p tsconfig.dist.json` "the existing CI type gate" | Incorrect: CI has no such step. |
| design-toolkit and map-toolkit `ARCHITECTURE.md` | Mention type-checking via split configs or scripts | Consistent, though map-toolkit's dev description is partial (see Q14). |

`CONTRIBUTING.md`, `README.md`, `.agents/*.md`, `.claude/commands` and package `README.md` files say nothing about tsc.

## Q54: package docs and AGENTS

`ARCHITECTURE.md` trees describe `tsconfig.json` as "TypeScript library configuration" in most packages. The exceptions are in Q14. None of the 22 package-level `AGENTS.md` files mentions a verification command, `tsc` or type-checking.

## Q55: changesets

- `.changeset/config.json`: `ignore: []`, `updateInternalDependencies: patch`, `privatePackages {version:false, tag:false}`, `baseBranch main`.
- `workflows.md` line 39: a changeset is required "If changes are being made to `src/*` files or 'config' for artifact output". The PR template line: "Added changeset (for bug fixes / features)".
- Config-only history: `ee56dbca` (design-toolkit tsconfig only), `07f88447`, `ba841a4f` (logger tsdown and package.json) and `ba4ab0af` (map-toolkit tsdown and package.json) have no changeset. `55541616` and `9b38ec22` (map-toolkit `tsdown.config.ts` only) each have a patch changeset, but their published output changed. `a7d3a1ee` (tsdown and package.json) has one.
- By Changesets design (not verified here), a package gets a version bump and CHANGELOG entry only if a changeset names it, regardless of whether published files changed.

## Q56: publint and syncpack

- `publint` (`lint:package`) runs per package. For bus it packs with `pnpm pack`, lints, and gives one suggestion (`repository.url` could be a full git URL).
- `syncpack lint` (`lint:deps`) reports "No issues found". Config: caret ranges by default, tilde for deck.gl, react-aria and similar, `workspace:*` for `@accelint/**`, `react`/`@types/react` `^19`, deck.gl `~9.2`, `@types/node` `^24`.
- `files` field: 21 of 22 packages list `./dist/**` plus `catalog-info.yaml` (and usually `CHANGELOG.md`, `package.json`, `README.md`). design-foundation and design-toolkit list only `./dist/**` and `catalog-info.yaml`. hotkey-manager and icons use `dist/**`.
- postcss-tailwind-css-modules has no `files` field. `pnpm pack --dry-run` there lists `src/index.ts`, `src/index.test.ts`, `tsconfig.json`, `tsdown.config.ts`, `vitest.config.js`, `AGENTS.md` and `ARCHITECTURE.md`, plus local `coverage/` when present. So in that package tsconfig and a test file are published; no other package publishes tsconfig, test or `src` files.

## Q57: tooling over new JSON files

- Root `biome.json` includes `**/*.json`. `pnpm biome format .` in bus lists `tsconfig.json`, `tsconfig.dev.json` and `tsconfig.dist.json` as checked, and both `biome format` and `biome check` reported "No fixes applied" (exit 0). The `references` layout difference from design-toolkit is not flagged.
- `pnpm run license` handles only `.js`, `.ts`, `.mts`, `.tsx`, `.jsx`, `.mjs`, `.css`, `.md` and `.mdx`, so JSON is untouched. `ls-lint` has no JSON rule.
- `pnpm run format` and `format:check` depend on `license`, which depends on `index`. Turbo runs those first and they can rewrite headers and barrels. I did not run the turbo form to avoid writes.

## Q58: presets

All of `tsc/dom/{app,library,library-monorepo}`, `tsc/no-dom/*` and `bundler/*` set: `esModuleInterop`, `skipLibCheck`, `target es2022`, `allowJs`, `resolveJsonModule`, `moduleDetection force`, `isolatedModules`, `verbatimModuleSyntax`, `strict`, `noUncheckedIndexedAccess` and `noImplicitOverride`.

| Preset group | `declaration` | `composite` | `noEmit` | `module` | `moduleResolution` | `lib` |
|---|---|---|---|---|---|---|
| `tsc/*/app` | unset | unset | unset | esnext | bundler | `es2023, dom, dom.iterable` (`es2023` for no-dom) |
| `tsc/*/library` | true | unset | unset | esnext | bundler | same as app |
| `tsc/*/library-monorepo` | true | true (+`declarationMap`) | unset | esnext | bundler | same as app |
| `bundler/{dom,no-dom}` | unset | unset | true | preserve | unset | `es2022, dom, dom.iterable` (or `es2022`) |

No preset sets `types`. Who extends what:
- `tsc/dom/library`: every package, plus `apps/next`.
- `tsc/no-dom/library`: tooling smeegl and constellation-tracker.
- `tsc/no-dom/app`: `scripts/tsconfig.json`.
- `apps/docs` extends nothing.
- No consumer of `library-monorepo` or `bundler/*`.

## Q59: small packages

- **constants:** `src/{index.ts, coordinates, color, units}`. Has `vitest.config.js` (dom base) but no `test` script and no tests.
- **icons:** see Q21.
- **ntds:** 53 files under `src` (generated `core/*.tsx`, `constants.ts`, `index.ts`). No `test` script and no vitest config. The tsconfig `./icons` (svg only) and `./.storybook` entries match nothing.
- **web-worker:** `src/index.ts` and `src/worker/index.ts`. It uses `Worker`, `SharedWorker`, `MessagePort` and `self` typed as `Window & typeof globalThis`, so it relies on the DOM lib. It has a vitest config but no `test` script.
- **websocket:** `src/index.ts` is a license header plus `// TODO` (an empty stub). It has a vitest config but no `test` script. It uses no DOM or worker globals.
- `passWithNoTests` is set at `test` level in the shared config, so `vitest` exits 0 with no test files. Only `postcss-tailwind-css-modules` runs `vitest run` without `--dir`.

## Q60: generated files

- Committed generated files: `icons/src/icons` (267 tracked), `ntds/src/core` (48), `ntds/src/spritesheets` (3), `design-foundation/src/tokens` (7) and `src/variants` (3). `src/svg` (266) is tracked input.
- 20 `packages/*/src/index.ts` barrels are tracked and generated by `scripts/build-index.ts` (via `pnpm index` / `pnpm indexer`).
- No generation step (svgr, smeegl, `generate-tokens.mjs`, `generate-variants.mjs`, `build-index.ts`) reads a tsconfig.

## Q61: DOM and environment APIs in tests

- **hotkey-manager** (happy-dom, `globals: true`): `window`, `document`, `navigator`, `KeyboardEvent` in `handle-on-key-down`, `handle-on-key-up`, `is-input-field`, `is-mac`, `is-client`, `global-bind` and `global-unbind` tests.
- **logger** (jsdom): `window` in `default/bootstrap.test.ts`.
- **stream** (jsdom): `EventSource`, `WebSocket`, `MessageEvent`, `Event`, `window` in `__tests__` and in `test/{setup,utils}.ts`. The setup installs mocks because jsdom ships neither.
- **geo:** none.
- Type resolution comes from the package `lib: ["ESNext","DOM"]` (or the preset's `dom` libs). No jsdom or happy-dom types load, and scratch tsc reported no DOM-related errors.

## Q62: geo, fast-check and geodesy

- `fast-check` is used in 4 test files (`distance`, `midpoint`, `bearing`, `great-circle-points`) and `src/geodesy/__fixtures__/arbitraries.ts`. It is a devDependency.
- The geo sources import `geodesy/latlon-spherical`, `geodesy/mgrs` and `geodesy/utm`. Tests do not import `geodesy` directly; they exercise it through geo (`index.test.ts` documents the patched behaviour).
- `patches/geodesy@2.4.0.patch` is a JS-only patch to `mgrs.js` (latitude band `toFixed(12)` guard) and `utm.js` (northing bounds 9328094 to 9331738 and 1118414 to 1116914). It has no type changes.
- geodesy ships no types. They come from `@types/geodesy ^2.2.8`, declared as a runtime dependency of geo.
- Scratch tsc over geo including tests: 0 errors.

<!-- qrspi:complete -->
