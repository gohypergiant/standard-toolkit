Snapshot: 2026-12-10T13:25:43Z @ 91f5f5dd

# Research Questions

## Current script: invocation, arguments, exit behavior

1. In `scripts/build-index.ts`, how does the script determine the repository root and the workspace it processes (`import.meta.dirname`, `process.chdir`, the first positional argument)? What path form must that argument have? What happens when the script is run from a package directory, from the repo root, and from outside the repo?

2. Which command-line arguments and flags does `scripts/build-index.ts` read (`argv._`, the second positional ignore list, `--barrels`, `--js`, `--client`, `-h`/`--help`)? How does `zx`'s `argv` (minimist-based) parse each of these, including a flag with no value, a comma-containing positional, a numeric-looking positional, an unknown flag, and a repeated flag? What does the script do with unknown or malformed arguments?

3. What exit code does the script produce in each path: no workspace argument, `--help`, zero matched files, a parse error in a source file, a failing Biome subprocess, and an unwritable output file? How does the `spinner(...)` wrapper, the `process.exitCode` assignments, and zx's `$` failure behavior shape those exit codes? How do `turbo`, `pnpm`, and `lefthook` react to each exit code in the `index`, `license`, `check`, `format`, and pre-commit flows?

## Current script: input discovery and ordering

4. What exact glob pattern and ignore patterns does the script use to find source files in default mode and in `--barrels` mode? How is the optional second positional argument transformed and appended to the ignore list? Verify how zx's `glob` (globby/fast-glob) treats ignore patterns written without a trailing `/**`, such as `**/dist` and `**/__{fixtures,fixture,mocks,mock,tests,test}__`, for nested files.

5. Do any files with suffixes such as `.d.ts`, `.mts`, `.mjs`, `.visual.*`, or `.css.ts`, or any directories such as `__internal__`, exist under `src` in the packages that define an `index` script? Would the current glob and ignore patterns match them?

6. How does the script keep a package's own root `src/index.*` out of its inputs (`PACKAGE_INDEX_REGEX` and the `files.filter` step)? Which exact paths does the expression match and not match (nested `src/**/index.*`, `.tsx`/`.js` variants, different workspace depth, Windows separators)? What happens in `packages/websocket`, where `src/index.ts` is the only file under `src`?

7. What does the script write, leave untouched, and print when the glob returns no files? What does it do when the glob returns files but every one is the package's own root index file?

8. In what order does zx's `glob` return results? Where does the script sort (`compareNames`, `aggregateExports`)? What ordering rule results for directories versus files, a file next to a same-named directory (for example `foo.ts` beside `foo/index.ts`), and uppercase versus lowercase or non-ASCII names? Does the final order depend on glob order, host locale, or file system?

## Current script: export extraction

9. Which `export` forms does `codeFileExports` hoist, and which does it silently skip? For each of the following in a source file, state what lands in the value list, the type list, or neither, citing the code and confirming by running the parser or script on small inputs:
   - `export const/let/var`, including destructured declarators
   - `export function`, `export async function`
   - `export class`, `export abstract class`
   - `export enum`, `export const enum`
   - `export declare ...`
   - `export namespace`
   - `export type` and `export interface`
   - `export { a, b as c }`
   - `export { x } from './y'`
   - `export * from` and `export * as ns from`
   - `export default`
   - `export =`
   - `export import`

10. How does `barrelFileExports` (`--barrels` mode) differ from `codeFileExports` in which statements it reads and how it splits value and type exports (`node.exportKind` versus `specifier.exportKind`)? Does any `package.json`, workflow, or other caller in the repo, or in git history, use `--barrels`?

11. For the installed `oxc-parser` version, what do its type definitions and docs say about the shape of `ExportNamedDeclaration` (`declaration`, `specifiers`, `exportKind`, `source`) and the other export node types for the forms listed in question 9? How is the language (ts, tsx, js, jsx) chosen from the file name passed to `parseSync`? What does `parseSync` return and throw on syntax errors, and how does the script react?

12. How do hand-written nested `index.ts`/`index.tsx` files (for example `packages/core/src/array/concat/index.ts`, files under `packages/design-toolkit/src/components/*`) look, and how does the generator treat them (declarations hoisted, re-exports skipped, path collapsed to the directory)?

13. Where does the script check for the `// __private-exports` marker, and what exact string comparison does it use (position, line ending, whitespace, case)? Which files under `packages/*/src` contain the marker text, and on which line? For each, are its exports absent from or present in the generated root barrel? What do the repo's docs say about where the marker must appear (for example `packages/temporal/README.md`, `.agents/*`, `apps/docs`)?

14. How does the script behave when two different source files export the same name, or one file exports the same name as both a value and a type? Do any current generated root barrels contain duplicate exported names or colliding module specifiers? How do `tsc` and `tsdown` react to such a barrel?

## Current script: output generation and formatting

15. How is the text of each generated root barrel assembled (`HEADER_MSG`, `getFormattedHeader('.ts')` from `scripts/license.js`, the optional `'use client'` directive, blank-line joins)? How is the copyright year determined? Which years appear in the current barrels of packages that define an `index` script? What would a run after the calendar year changes do to those files?

16. How does `scripts/license.js` relate to `scripts/license.mjs`, the turbo `license` task, and the tsdown configs that import `getBanner`? When does `license.mjs` add a header, and what does it check for in a generated barrel?

17. How are export path specifiers computed (`shortenedPath`: the `packageRoot` replacement, `INDEX_REGEX`, `EXT_REGEX`, backslash replacement)? What specifier results for a file at the top of `src`, a nested `index.ts`/`index.tsx`, a file with extra dots in its name (for example `foo.module.ts`, `foo.css.ts`), and a path containing a Windows separator? Give inputs and outputs verified by reading or running the code.

18. How does the script run Biome on the written file (`BIOME_BIN` via `createRequire`, `check --linter-enabled=false --write`)? Which Biome configuration applies to a root barrel in each package (root `biome.json`, package-level `biome.json`, `@accelint/biome-config` analyzer and formatter presets, `vcs.useIgnoreFile`)? What does `packages/icons/src/index.ts`'s `biome-ignore-all` comment do?

19. For the installed Biome version, how does `organizeImports` with `groups: [{ "type": false }]` treat a file made only of `export ... from` statements? Does it sort or merge export statements or specifiers, and where are its chunk boundaries (blank lines, comments)? How does the raw string the script writes differ from the committed barrels of a representative package such as `core` and `design-toolkit` (wrapping, quoting, ordering)?

20. What formatters are configured in the repo (Biome, Oxfmt via `@accelint/oxfmt-config` and `packages/design-toolkit/oxfmt.config.ts`, Prettier config), and what is the state of the Oxfmt migration on the current branch `chore/migrate-prettier-to-oxfmt`? Does anything run Oxfmt on `.ts` files today? Per the docs and installed versions, what interfaces do Biome and Oxfmt offer for formatting text (CLI via stdin or file path, Node API, config discovery)?

## Callers and task graph

21. Which `package.json` files define an `index` script, and what are their exact commands? Which workspace packages have no `index` script (for example `icons`, `stream-devtools`, `map-toolkit`, `hotkey-manager`), and how is each of their root entry files produced or maintained? Does any caller pass the second positional argument or `--barrels`, `--js`, or `--client`?

22. In `turbo.json`, how are the `index` task and every task that depends on it (`build` via `index` and `^index`, `license`, `context`, `check`, `format`, `format:check`) defined (`cache`, `outputs`, `dependsOn`)? How does root `pnpm indexer` map to package tasks, which packages does it run, and with what concurrency and ordering?

23. How do `lefthook.yml`, `.github/workflows/ci.yml`, and the other workflows trigger barrel generation, directly or through `license`, `check`, or `format:check`? Does any step verify that committed barrels equal generator output (for example a `git diff --exit-code`)? What happens in pre-commit when generation changes a staged file (`stage_fixed`)?

24. How long does a full root `pnpm indexer` take on a clean tree today, and how long does `pnpm index` take in each package that defines it (cold and warm; state the machine, Node version, and measurement command)? Within one invocation, how is the time split among process startup (pnpm, zx), glob, parsing, and the Biome subprocess? Does a run on a clean tree produce any `git diff`?

25. Which packages and apps consume the generated root barrels, and how? For the packages that define an `index` script, how does the generated `src/index.ts` relate to the published entry points: tsdown `entry` globs and `exports: true`, `package.json` `exports`/`main`/`module`/`types`, per-module subpaths such as `@accelint/core/array/concat`, and the nested hand-written barrels? Does any package declare a source entry file in tsdown or `package.json` other than `src/index.ts`, and how is that file authored?

26. Which source files and root entry files in the repo carry a `'use client'` directive? How does the build preserve it? How did `packages/stream-devtools/src/index.ts` get its directive?

## Tooling-package conventions

27. How are the existing executable packages under `tooling/` (`smeegl`, `constellation-tracker`, `turbo-filter`) structured? Cover these `package.json` fields: `bin`, `exports`, `files`, `private`, `publishConfig`, `owner`, `subPath`, `title`, `engines`, `keywords`, `scripts`. Also cover the source layout, the tsdown config (entries, format, platform, banner), `prepare`/`pre-build` scripts, README, CHANGELOG, `catalog-info.yaml`, and tsconfig.

28. How do other workspace packages and root scripts run those bins (root `devDependencies` with `workspace:*`, `linkWorkspacePackages: false`, `pnpm exec`, `pnpm zx`)? On a fresh clone, when is each tooling `dist` produced (`pnpm install` `prepare`, `pnpm run pre-build`, the CI "Prebuild Bin Executables" step)? How do `pre-build`, `build`, and `index` relate in `turbo.json`?

29. How do `smeegl` and `constellation-tracker` define their command-line interface? Which library parses arguments (and which version), how does `validate-input.ts` validate input, how are errors reported, and which exit codes are used?

30. Which tools in the repo load a config file from the working or package directory, and with what file names, formats, and typing (for example `tsdown.config.ts`, `typedoc.mjs`, `svgr.config.mjs`, `oxfmt.config.ts`, `biome.json`, `vitest.config.*`)? Where are such files documented?

31. How are tests organized and run for `smeegl` and `constellation-tracker` (layout, `test/setup.ts`, mocking of `fs`, glob and process, tests of `main.ts` and exit codes, `@accelint/vitest-config` settings, coverage)? How do `pnpm test` and turbo's `test` task (`dependsOn: ["^build"]`) run them?

## Tests, scripts directory, lint and type gates

32. Do tests, fixtures, or specs exist for any file under `scripts/` (`build-index.ts`, `license.mjs`, `rac-deps.ts`, `audit-docblocks.mjs`, `validate-docs-index.js`)? Do any tests or CI steps assert the contents of a generated root barrel or a package's public export list (for example `packages/geo/src/index.test.ts`)?

33. What do `scripts/tsconfig.json` and `typecheck:scripts` cover (included files, extended preset, `types`)? Which task, if any, runs Biome lint, format, or check over `scripts/`? What do `.ls-lint.yml` rules require for file, directory, and markdown names in packages and `tooling/`?

## Release, publishing, and dependency conventions

34. How do changesets treat packages in `tooling/` and brand-new packages (`.changeset/config.json`, `privatePackages`, `ignore`, `access`, the "Initial release" changeset for `@accelint/oxfmt-config`)? What does `release.yml` / `changeset:release` build and publish, and where is `NPM_TOKEN` used? What do `documentation/workflows.md` and `.github/PULL_REQUEST_TEMPLATE.md` require of a PR that changes source or tooling?

35. Which workspace packages are `private: true`, and how do changesets, `constellation-tracker`, publint (`lint:package`), and `catalog-info.yaml` treat private versus public packages? What does `lint:package` run and check for packages with a `bin`?

36. What does `constellation-tracker` require of a workspace package (validated `package.json` fields, generated `catalog-info.yaml`)? Which other repo-level registries list packages (root `catalog-info.yaml`, the `ARCHITECTURE.md` tree, `apps/docs/.index.json`, `apps/docs/content/docs/tooling`, `.github/CODEOWNERS`)?

37. What do `.syncpackrc` (semver and version groups), `pnpm-workspace.yaml` (`overrides`, `allowBuilds`, `publicHoistPattern`), and `lint:deps` impose on a workspace package's dependencies? Which versions of `oxc-parser`, `zx`, `@biomejs/biome`, `tsdown`, `vitest`, `commander`, `globby`, and `typescript` are declared, and where (root versus package)? Which of those are declared only in the root `package.json`?

38. Which Node versions are declared or used (`.nvmrc`, root `engines`, tooling `engines`, CI workflows, published packages' `engines`)?

## Documentation, specs, and history

39. Which documents name `scripts/build-index.ts`, `pnpm indexer`, `pnpm index`, or generated root barrels, and what do they say? Cover `ARCHITECTURE.md`, `AGENTS.md`, `openspec/config.yaml`, `openspec/specs/**`, `openspec/changes/**` (including archived changes), `EPISTEMIC-MAP.md`, `.agents/*.md`, package `README.md`/`ARCHITECTURE.md`/`AGENTS.md` files, `apps/docs/content/docs/**`, and `documentation/**`. Which of them contradict each other or the code (for example `.agents/components.md` telling readers to hand-add exports to `src/index.ts`)?

40. What do `EPISTEMIC-MAP.md` entries EM-017 and EM-018 record, and which of their claims does the current code and file contents confirm or contradict? Name the files whose marker is not on the first line, and the files that rely on non-hoisted export forms (for example the underscore-aliased exports in `packages/geo/src/coordinates/latlon/decimal-degrees/parser.ts`).

41. How is `apps/docs` organized for tooling packages (`apps/docs/content/docs/tooling/*`, `apps/docs/.index.json`, `scripts/validate-docs-index.js`)? What do the index entries and the validator require for a package that has source files, a README, and no docs page?

42. What does git history show for `scripts/build-index.ts` (commits `e4e66e53`, `f4dd7225`, `eff09d61`, `41fe6f39`, and earlier)? When and why were `--barrels`, `--js`, `--client`, and the ignore-list argument added, what did the pre-oxc implementation do, and which callers used those options? Do commit messages or PR descriptions record known limitations?

43. What do `.github/CODEOWNERS`, the `owner` fields in package manifests, and git history say about who maintains `scripts/` and the `tooling/` packages?

<!-- qrspi:complete -->
