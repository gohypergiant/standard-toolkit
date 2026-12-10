Snapshot: 2026-12-08T17:27:26Z @ 7417e4a0

# Research Questions

1. In `packages/bus`, what are the exact contents of `tsconfig.json`, `tsconfig.dist.json`, `tsconfig.dev.json` and `tsdown.config.ts` on the current branch (`chore/typecheck-tests`) compared with `main`? How do the files relate through `extends`, `include`, `exclude`, `files`, `references` and `compilerOptions`?

2. In `packages/bus`, what is the full list of files under the package that TypeScript resolves for `tsconfig.dist.json` and for `tsconfig.dev.json` (for example `tsc -p <config> --listFilesOnly` filtered to the package directory)? Which files appear in only one of the two lists?

3. In `packages/bus`, what do these commands do and print (exit code, files checked, files written to disk)? Run them so that no emitted files are left behind.
   - `pnpm tsc --noEmit`
   - `pnpm tsc --noEmit -p tsconfig.dist.json`
   - `pnpm tsc --noEmit -p tsconfig.dev.json`
   - `pnpm tsc -b`
   - `pnpm tsc --watch` (the package's `dev` script)

4. In TypeScript 5.9, when a config that `extends` another sets `include`, `exclude` or `files`, are the inherited values replaced or merged? Are relative paths in `include`, `exclude`, `paths`, `rootDir`, `outDir` and `types` resolved against the file that declares them or the file that extends it?

5. In TypeScript 5.9, with `rootDir` set explicitly and `noEmit: true`, are input files outside `rootDir` (for example a file under `.storybook/` or at the package root) reported as errors? Which diagnostic code is used?

6. In TypeScript 5.9, what do `tsc --noEmit` and `tsc -b` each do when run against a `tsconfig.json` containing `"files": []` plus `references`? What do the TypeScript docs say about the `composite` requirement for referenced projects? Does `@accelint/typescript-config/tsc/dom/library` set `composite`?

7. In `packages/bus/tsconfig.dev.json`, `include` has the globs `**/*.bench.ts` and `**/*.test-d.ts` and `exclude` is only `["node_modules"]`. Which files anywhere under `packages/bus` do those patterns match, including `dist/` and `coverage/` if present?

8. Does a `.storybook` directory exist in `packages/bus` or `packages/ntds`? What do the `./.storybook/*.tsx` entries in `packages/bus/tsconfig.dev.json` and `packages/ntds/tsconfig.json` match?

9. In `packages/design-toolkit` and `packages/map-toolkit`, how do `tsconfig.dist.json` and `tsconfig.dev.json` differ in `include`, `exclude`, `types`, `rootDir` and other `compilerOptions`? Which file categories does each one cover: `*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts`, `*.stories.tsx`, `src/test/**`, `.storybook/*`, `examples/**`, `image.d.ts`?

10. In `packages/design-toolkit` and `packages/map-toolkit`, `rootDir` is `"./"`, while most other packages use `src`. Which files outside `src` are matched by the `include` lists of these two packages?

11. What do the `typecheck` script in `packages/design-toolkit/package.json` (`tsc --noEmit`) and the `dev` script (`pnpm tsc --watch`) do when run? What are the output and exit code? Is `typecheck` invoked by any turbo task, workflow, git hook or other script?

12. What changed in commits `07f88447` ("update ts configs to remove bogus errors post upgrade") and `ee56dbca` (stories module resolution) for `design-toolkit`? Which other commits touched `tsconfig*.json` in `design-toolkit` or `map-toolkit`? What problem did each address, and did each include a `.changeset` file?

13. In `packages/design-foundation`, what do `tsconfig.json` and `tsconfig.dist.json` contain? Which files does each match (the `*.test.ts` file, `scripts/`, `src/**`)? Which tools read which one: tsdown, vitest, `vite.config.ts` via `vite-tsconfig-paths`, and the editor?

14. What does `packages/design-foundation/ARCHITECTURE.md` say about `tsconfig.json` and `tsconfig.dist.json`? Does it match the actual contents of those files? Do the architecture docs of other packages that list `tsconfig.json` in a file tree describe their actual config accurately?

15. In `packages/design-foundation`, where do `types: ["node"]` and `rootDir: "./"` matter? Which source, test and script files use Node APIs, and which files outside `src` are in any tsconfig's `include`?

16. For `constants`, `converters`, `core`, `dataset`, `formatters`, `geo`, `math`, `predicates`, `temporal`, `web-worker` and `websocket`, which `tsconfig.json` files are identical and which deviate? For example, `geo` and `predicates` add `**/__fixtures__` and `geo` adds `**/__snapshots__` to `exclude`, and `websocket` orders keys differently.

17. For `bus`, `design-foundation`, `hotkey-manager`, `icons`, `logger`, `ntds`, `stream` and `stream-devtools`, what are the values of `jsx`, `jsxImportSource`, `lib`, `types`, `rootDir` and `paths`? When `types` is set (including `[]` in `ntds` and `["node"]` in `design-foundation`), which ambient packages (`@types/react`, `vitest`, jest-dom, `@types/node`) are and are not auto-loaded?

18. For every package under `packages/*`, running `tsc --listFilesOnly` against the current `tsconfig.json` (or `tsconfig.dist.json` where it exists), which test-like or test-helper files are in the program today? Examples: `*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts`, `src/test/**`, `src/test.setup.ts`, `__fixtures__`, `__tests__`. Pay attention to `hotkey-manager` (excludes only bench and test-d), `postcss-tailwind-css-modules` (excludes only `node_modules`), `logger` (excludes `.test.ts` but not `.test.tsx`) and `design-foundation`.

19. In `packages/stream-devtools`, `tsconfig.json` sets `jsx: "preserve"` with `jsxImportSource: "solid-js"`. `src/react/__tests__/plugin.test.tsx` carries `/** @jsxImportSource react */` and `/** @vitest-environment jsdom */` pragmas. How do the `.tsx` files under `src/` and `src/react/` get their JSX typing today? Which of these tsconfig settings do tsdown (with `vite-plugin-solid`) and vitest actually read?

20. In `packages/stream-devtools`, which entries does `tsdown.config.ts` list (four explicit entries, `unbundle: false`, `exports: false`)? What does `dist/` contain after a build? How are the package.json `exports` maintained? Does declaration output ever pull in files under `src/**/__tests__`?

21. In `packages/icons`, what do `src/icons`, `src/svg`, `src/template.js` and `src/index.ts` contain? What are the build entries (`src/icons/**`), the scripts (`generate:icons`, `build`, `license`, `check`) and the devDependencies? Is there a `test` script or `vitest.config`?

22. For packages whose `package.json` does not list `typescript` in devDependencies (`icons`, `postcss-tailwind-css-modules`), which `tsc` binary and version do `pnpm tsc` and `pnpm exec tsc` resolve to when run inside the package? What do `.npmrc` and `pnpm-workspace.yaml` (`publicHoistPattern`, `linkWorkspacePackages`) say about hoisting?

23. Which packages declare `@types/node` (`design-foundation`, `design-toolkit`, `map-toolkit`, `ntds`, `postcss-tailwind-css-modules`, root)? Which packages' source, test or bench files import `node:*` modules or use Node globals (`process`, `Buffer`, `__dirname`)?

24. For each package's `tsdown.config.ts` under `packages/*`, is the `tsconfig` option set? When it is not set, which file does tsdown 0.18.1 resolve (`resolveTsconfig`/`findTsconfig`)? Which parts of the resolved file are consumed: `compilerOptions` only, or also `include`, `exclude`, `files` and `references`?

25. In tsdown 0.18.1 with rolldown-plugin-dts 0.19.1, how is each `.d.ts` file produced when `dts: true` and `isolatedDeclarations` is not set? Which TypeScript program and root files are built, and do the tsconfig `include`/`exclude` lists affect which declaration files are emitted, or only the applied `compilerOptions`?

26. Which tsconfig `compilerOptions` affect the JS that tsdown/rolldown emits for `.ts` and `.tsx` files (`jsx`, `jsxImportSource`, `target`, `verbatimModuleSyntax`, `paths`, `useDefineForClassFields`)? Which non-test source files in `packages/*` import via the `@/*` alias, and how does the built output represent those imports?

27. For each package, what is the current file list in `dist/` by extension (`.js`, `.js.map`, `.d.ts`, `.d.ts.map`, `.css`, `.json`, `.png`)? Does any `dist/` contain outputs for `*.test.*`, `*.bench.*`, `*.test-d.*`, `__fixtures__`, `__tests__`, `test.setup` or `src/test` files?

28. Which fields of `package.json` does `pnpm build` rewrite in each package (tsdown `exports`, `main`, `module`, `types`)? After a clean build on the current commit, does `git status` show a diff in any `packages/*/package.json`?

29. Is the `dist/` output of a package byte-identical across two consecutive clean builds on the same commit, including `.map` files, filenames (tsdown `hash` default) and the banner from `getBanner()` in `scripts/license.js`? What does `getBanner()` embed (year, date, version)?

30. Which pre-build and post-build steps in the package build scripts modify tracked source files or add outputs independently of tsconfig? Cover `design-foundation` (`generate`, `gen:tokens`, `gen:variants`, `license`, `format`, `rollup-plugin-copy`, `customExports`), `ntds` (smeegl icon builds, `license`, `format`, copy plugin), `icons` (`generate:icons`, `license`, `check`) and `postcss-tailwind-css-modules` (esm+cjs, `customExports`).

31. In `packages/bus` on the current branch, does a build with `tsconfig: 'tsconfig.dist.json'` produce a different file list, JS, `.d.ts` or `package.json` `exports` than the same package built from `main`'s `tsconfig.json`? Reproducible evidence is wanted, including how it was compared.

32. For every package with tests, what do `vitest.config.*` and the shared `@accelint/vitest-config/dom` and `/no-dom` configure: environment, `globals`, `setupFiles`, plugins, `include`/`exclude`, `typecheck`, coverage? Which test files set `@vitest-environment` docblocks?

33. In `packages/core`, how are the seven `*.test-d.ts` files discovered or executed under `pnpm test` (`vitest --dir=src`)? Is Vitest's `typecheck` option enabled in any package? In `packages/design-toolkit/vitest.config.ts`, what does `typecheck.tsconfig: './tsconfig.dev.json'` do?

34. Do any test, bench, test-d or test-helper files in `packages/*` use Vitest APIs (`describe`, `it`, `expect`, `vi`, `beforeEach`) without importing them from `vitest`? Where `globals: true` is set (`bus`, `hotkey-manager`, `logger`, `stream`, `design-toolkit`, `map-toolkit`), what difference does that make at runtime and for types?

35. In `bus`, `hotkey-manager`, `logger`, `stream`, `design-toolkit` and `map-toolkit`, how does jest-dom matcher typing reach test files? Compare the setup files that import `@testing-library/jest-dom`, `@testing-library/jest-dom/vitest` or `@testing-library/jest-dom/matchers` with the `types` entries `["@testing-library/jest-dom"]` and `["@testing-library/jest-dom/vitest", ...]`. What does each entry point augment (the `jest` namespace or Vitest's `Assertion`)?

36. Which test-helper files exist (`src/test/setup.ts`, `src/test/utils.ts`, `src/test.setup.ts`, `__fixtures__/*`)? Which tsdown `entry` negations cover them, given the differing patterns (`!src/test`, `!src/test/**`, `!src/test.setup.ts`, `!src/test.setup.ts/`, `!**/__fixtures__`)? Are any of them emitted to `dist/` in any package?

37. In `vite-tsconfig-paths` 5.1.4 (used by `@accelint/vitest-config/no-dom` and by the `design-toolkit` and `design-foundation` vite configs), which tsconfig files are read for a package (root `tsconfig.json`, `references`, the `projects` option)? What happens for a `tsconfig.json` that has `files: []` plus `references`? Why does `map-toolkit/vitest.config.js` also set a manual `@` alias?

38. Which test or bench files in `packages/*` import other `@accelint/*` workspace packages (`converters` → `predicates`, `stream-devtools` → `stream`, `bus` → `core`, and others)? How do those imports resolve for TypeScript (`moduleResolution: bundler`, package `exports`, `dist/*.d.ts`) and for Vitest at runtime? What happens when the dependency's `dist/` has not been built? What do the turbo `test`, `build` and `bench` tasks declare in `dependsOn`?

39. Where do `*.bench.ts` files exist (`predicates` has three), and how are they run (`bench` scripts, turbo `bench`, `vitest bench --dir src`)? Do any packages besides `design-toolkit` and `map-toolkit` contain `*.stories.tsx`, `*.visual.tsx`, `.storybook/` or `examples/` directories?

40. For test-like files in each package, which non-relative import specifiers (`fast-check`, `@testing-library/*`, `react`, `react-dom`, `happy-dom`, `jsdom`, `geodesy`, `solid-js`, `@tanstack/*`) are not declared in that package's `dependencies`, `devDependencies`, `peerDependencies` or `optionalDependencies`? Does each resolve from that package's own `node_modules`?

41. For each package with test-like files (`core`, `predicates`, `geo`, `hotkey-manager`, `stream`, `converters`, `logger`, `math`, `stream-devtools`, `dataset`, `formatters`, `temporal`, `design-foundation`, `postcss-tailwind-css-modules`), what does `tsc --noEmit` report when its program also covers all test-like files? Those are `*.test.ts(x)`, `*.test-d.ts`, `*.bench.ts` and the helper/setup files, with the package's existing `compilerOptions`. Run this from a throwaway config outside tracked files. Please give error counts by TS error code and the file paths.

42. For the diagnostics found in the previous question, which are caused by missing ambient types (vitest, jest-dom, node, DOM lib), by strict flags from the preset (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noImplicitOverride`, `isolatedModules`), by JSX typing, or by third-party generic mismatches?

43. In `packages/bus`, is a type error placed in a test file reported by `tsc` under each of `tsconfig.dist.json`, `tsconfig.dev.json` and the solution-style `tsconfig.json`? Use a scratch copy of the test file that is deleted afterward. How long (wall-clock) does each `tsc --noEmit` invocation take? Give the same timings for `packages/design-toolkit` and `packages/map-toolkit`.

44. How does the TypeScript language service (tsserver, as used by VS Code) choose a project for a file such as `packages/bus/src/broadcast/index.test.ts` when `tsconfig.json` contains `"files": []` plus `references`? Cover the "solution-style" project-finding rules in the TypeScript docs and release notes. Which project does it pick when two referenced configs both include the file?

45. In each package, which TypeScript or JavaScript files sit outside `src` and are not matched by any tsconfig `include` (for example `tsdown.config.ts`, `vitest.config.js`, `vitest.config.ts`, `vite.config.ts`, `typedoc.mjs`, `svgr.config.mjs`, `scripts/*.mjs`)? How does the editor type them?

46. What do `.vscode/settings.json` and `.vscode/extensions.json` configure that is TypeScript-related? Is there any tsconfig at the repository root? Which config applies to root-level `scripts/*.ts` (`scripts/tsconfig.json`)?

47. Which scripts, tools, configs or docs under `/Users/devin.davies/Documents/GitHub/standard-toolkit` (excluding the tsconfig files themselves) reference `tsconfig.json`, `tsconfig.dist.json` or `tsconfig.dev.json` by name? Include `design-toolkit/.storybook/main.ts` (`tsconfigPath: '../tsconfig.dev.json'`), vite configs, `apps/docs`, `scripts/`, `typedoc.mjs` and the docs tooling. Where is typedoc actually invoked, if anywhere?

48. Which scripts in `packages/*/package.json` invoke `tsc` (`dev: pnpm tsc --watch`, `typecheck`)? With the preset's `declaration: true` and no `noEmit`, does `tsc --watch` in a package such as `core` write `.js` or `.d.ts` files into `dist/`, and does that overlap with tsdown's output? Which turbo task runs `dev`?

49. How does Turborepo 2.11.5 treat a script that exists in a package's `package.json` but has no entry under `tasks` in the root `turbo.json`? Does `turbo run <script>` run it? Are there any package-level `turbo.json` files? How do the existing `build`, `test`, `lint` and `bench` tasks declare `dependsOn`, `outputs` and caching?

50. What steps, in what order, does `.github/workflows/ci.yml` run? Which steps in `release.yml`, `release-beta.yml`, `publish-experimental.yml`, `visual-regression.yml`, `memlab.yml` and `coverage-comment.yml` run build, lint, test or `tsc`? What is the typical duration of the build, lint and test steps in recent CI runs (for example via `gh run list`/`gh run view`)?

51. What do `documentation/EXPERIMENTAL_RELEASE.md`, `documentation/BETA_RELEASE.md` and `documentation/workflows.md` state about quality gates (build, types, lint, test) for experimental, beta and release publishing? Do the workflows match those statements?

52. What do `lefthook.yml`, `.pre-commit-config.yaml` and the `pre-commit`/`pre-push` hooks run? Does any hook run `tsc`?

53. What does every statement in the repository say about which packages need which `tsc` command, or about solution-style tsconfigs? Check `ARCHITECTURE.md` §8 ("Type-checking caveat" and "Verification Gate"), `AGENTS.md` (the lines on the verification gate and `tsconfig.dev.json`), `openspec/config.yaml` (the solution-style and verification entries), `CONTRIBUTING.md`, `documentation/*.md`, `.agents/**`, `.github/**`, `.claude/**`, and package-level `AGENTS.md`/`README.md`/`ARCHITECTURE.md`. Is each statement accurate for the package it describes today?

54. In each package's `ARCHITECTURE.md` file tree, how are `tsconfig.json`, `tsconfig.dist.json` and `tsconfig.dev.json` described? Which package-level `AGENTS.md` files mention a verification or type-check command?

55. What do `.changeset/config.json`, `documentation/workflows.md` and `.github/PULL_REQUEST_TEMPLATE.md` say about when a changeset is required? Do earlier commits that changed only `tsconfig*.json` or `tsdown.config.ts` have `.changeset/*.md` files? How do changesets and CHANGELOGs treat a package whose published files are unchanged?

56. What do `publint` (`lint:package`) and `syncpack lint` (`lint:deps`) validate per package? What is in each package's `files` field, and are any tsconfig files, test files or `src` files published?

57. Which tools process new `*.json` files in a package (root `biome.json` includes `**/*.json`; `pnpm run license`; `ls-lint`)? Does `pnpm run format` or `pnpm run format:check` rewrite or flag the staged `packages/bus/tsconfig*.json` files? Biome's array/object layout of `references` differs from `design-toolkit/tsconfig.json`.

58. What do the `@accelint/typescript-config` presets under `tooling/typescript-config` (`tsc/dom|no-dom/{app,library,library-monorepo}`, `bundler/*`) set for `composite`, `declaration`, `noEmit`, `lib`, `types`, `module` and `moduleResolution`? Which preset does each package, app and tooling package extend?

59. For `constants`, `icons`, `ntds`, `web-worker` and `websocket`, what does each `src` contain (including whether `websocket/src/index.ts` is an empty stub)? Which have a `test` script or a `vitest.config`, and what does `passWithNoTests` do in the shared Vitest config? Do `web-worker` and `websocket` use DOM or worker-only globals in source?

60. Which files in `packages/*` are generated and in which directories (`icons/src/icons`, `ntds/src/core`, `ntds/src/spritesheets`, `design-foundation` tokens and variants, root `src/index.ts` barrels via `scripts/build-index.ts`)? Are they committed, and does any generation step read a tsconfig?

61. In `packages/hotkey-manager`, `packages/logger`, `packages/stream` and `packages/geo`, which test files use DOM or environment-specific APIs (`happy-dom` or `jsdom` globals, `window`, `document`, `EventSource`, `WebSocket`, `BroadcastChannel`, `ResizeObserver`)? Which lib or ambient declarations make them type-resolve today?

62. In `packages/geo`, how do the tests and `__fixtures__/arbitraries.ts` use `fast-check` and the patched `geodesy@2.4.0` (`patches/geodesy@2.4.0.patch`)? What type declarations does `geodesy` ship or receive?

<!-- qrspi:complete -->
