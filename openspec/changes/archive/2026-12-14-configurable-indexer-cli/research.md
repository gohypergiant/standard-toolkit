Snapshot: 2026-12-10T14:18:36Z @ 91f5f5dd

# Research Findings

# Research findings

## Method
- HEAD `91f5f5dd`, branch `chore/migrate-prettier-to-oxfmt`. The real repo was not modified (`git status` shows only the 3 pre-existing untracked paths).
- Experiments ran in `/tmp/qrspi-sbx/repo`, a `git archive HEAD` copy with the repo's `node_modules` symlinked. "Raw" and timer variants of `build-index.ts` existed only there.
- Machine: Apple M3 Max, 14 cores, 36 GiB, macOS. Node v24.22.2, pnpm 12.21.0, turbo 2.11.5, zx 8.8.5, Biome 2.5.13, oxc-parser 0.149.0, oxfmt 0.82.0, TypeScript 5.9.3, tsdown 0.18.1.
- `sem impact` (all within `scripts/`):
  - `getNamedExports` is used only by `codeFileExports` and `barrelFileExports`.
  - `getDeclarationNames` is used only by `codeFileExports`.
  - `compareNames` is used by `aggregateExports` and `sortExports`.
  - `getFormattedHeader` is used by `HEADER_MSG` (`build-index.ts:31`), `getBanner` and `license.mjs`.
  - It does not see the anonymous spinner callback or tsdown configs. A grep finds 24 tsdown configs importing `getBanner`.
- Specs: none of the 21 specs in `openspec/specs/INDEX.md` is about the indexer. Three mention the generated barrel (see Q39).
- Not verified: Windows behavior, lefthook in a real commit, turbo's default concurrency, a truly cold OS cache.

---

## Script: invocation, arguments, exit codes

### Q1. Root and workspace
- Root is `path.resolve(import.meta.dirname, '..')` (`scripts/build-index.ts:357`), followed by `process.chdir(root)` (`:360`).
- The workspace is `argv._[0]` (`:362-365`). The glob is `${workspace}/src/**/*.{ts,tsx,js,jsx}` with `cwd: root` (`:273-277`).
- The argument must be a repo-root-relative POSIX path such as `packages/core`.
- Run from the root, a package directory and `/tmp`, results are identical.

| Argument | Result |
|---|---|
| `packages/dataset/` (trailing slash) | works |
| `.`, `../core`, `websocket` | "No files found", exit 0 |
| `./packages/websocket` | fast-glob keeps the `./`, so the own-index filter fails. It writes `packages/src/index.ts`: ENOENT, exit 1. |
| absolute path | writes `<root>/tmp/src/index.ts`: ENOENT, exit 1 |
| `packages/*` | treated as a glob. It wrote barrels for every package, overwriting hand-written ones (hotkey-manager, icons, stream-devtools) and creating new ones (design-foundation, map-toolkit). |

### Q2. Arguments
- Read: `argv.h`/`argv.help` (`:353`), `argv._` as `[workspace, ignores]` (`:362`), `argv.js` (`:373`), `argv.barrels` (`:375`, `:386`), `argv.client` (`:391`).
- zx's CLI parses with `stopEarly: true` (`zx/build/cli.cjs:140-151`). `readScript` then calls `updateArgv(argv._.slice(1))`, which runs `minimist(args, {})`. There are no declared booleans and no boolean transform (`index.cjs:82-96`).

| Input | Result |
|---|---|
| `ws --js` | true. It writes `src/index.js`; Biome fails on `export type` (exit 1) and leaves the file. |
| `--barrels ws` (also `--client`, `--js`) | minimist assigns `ws` as the flag's value. `_` is empty, so help prints and the script exits 1. |
| `--client=false`, `--js=false` | the string `'false'` is truthy, so both take effect |
| `--js --js` | array, truthy |
| `--unknown-flag` | ignored |
| `ws 123` | TypeError `ignores.split is not a function`, exit 1 |
| `123` as the workspace | no files, exit 0 |
| `a,b` or `"a, b"` | split, trimmed, each prefixed `**/` |
| third positional | ignored |
| `-h ws` | help, exit 0 |

### Q3. Exit codes

| Path | Behavior |
|---|---|
| No workspace | help via `console.log`, `exitCode = 1` (`:367-371`) |
| `-h` / `--help` | help, exit 0 |
| Zero files | red "No files found. Exiting." (`:379-381`), exit 0, no write |
| Only own index (websocket) | silent, exit 0, no write |
| Parse error | `getNamedExports` throws (`:98-102`). Exit 1. No write happens, because parsing precedes writing. |
| Biome failure | `$` rejects. Exit 1. The raw unformatted file stays on disk (reproduced with `--js` and with a broken `biome.json`). |
| Unwritable output | `EACCES` / `EISDIR`, exit 1 |

- `spinner` (`zx/build/index.cjs:232-248`) runs the callback directly if `$.quiet` or `CI` is set. Otherwise it uses `try/finally` and never catches. zx's `main().catch` prints the error and sets `process.exitCode = 1` (`cli.cjs`).
- `Promise.all` over the writes (`:390-392`) rejects on the first failure.
- turbo and pnpm, run in the sandbox:
  - `pnpm indexer` with a syntax error in dataset exited 1: "Tasks: 1 successful, 16 total", `Failed: @accelint/dataset#index`. Default `--continue=never` cancelled the others.
  - `turbo run license --filter=@accelint/dataset` exited 1 and never ran `license`, because it depends on `index`.
  - Dry run of `check` for dataset: `check -> license -> index`.
  - The "no files" and "only own index" exits are indistinguishable from success to turbo.
- lefthook: not exercised. `lefthook.yml:2-6` runs `pnpm run check && pnpm run format:deps` with `stage_fixed: true`.

---

## Script: input discovery and ordering

### Q4. Patterns
- Default pattern: `${workspace}/src/**/*.{ts,tsx,js,jsx}`. Ignores are `IGNORE_LIST` (`:33-39`) followed by the user list.
  - `**/node_modules`
  - `**/dist`
  - `**/__{fixtures,fixture,mocks,mock,tests,test}__`
  - `**/*.{bench,spec,test,test-d,stories}.*`
  - `**/examples.*`
- `--barrels` pattern: `${workspace}/src/**/index.{ts,tsx,js,jsx}`, with `IGNORE_LIST` only (`:282-286`).
- The second positional becomes `**/<pattern>` after split and trim (`:270-272`).
  - `core` with `array/concat` drops that directory (54 to 53 statements).
  - `types` does not match `types.ts`; `types.ts` does.
  - `**/concat` works.
- zx's `glob` is globby bundled in `zx/build/vendor-extra.cjs`. zx's version table lists `glob: "15.0.0"`. It wraps a bundled fast-glob (`:5435`).
- Tested on a 39-file fake package: directory ignores without `/**` do exclude nested files. They removed `dist/x.ts`, `foo/dist/y.ts`, `foo/__tests__/deep/t.ts`, `node_modules/n.ts` and the `__fixture__`, `__mock__` and `__test__` directories.
- Kept: `dist.ts` (a file), `my-examples.ts`, `__internal__/i.ts`, `x.d.ts`, `y.visual.tsx`, `z.css.ts`.
- Not matched: dotfiles and dot-directories, `.mts`, `.cts`, `.mjs`, `.cjs`, `s.TS`, `.json`.

### Q5. Unusual suffixes and directories
- Under `packages/*/src` in the tracked tree there are no `.d.ts`, `.mts`, `.mjs`, `.visual.*` or `.css.ts` files.
- The only `__internal__` directory is `packages/design-toolkit/src/components/button/__internal__/`. Its `clear.tsx` has the marker on line 1; `__internal__` is not in `IGNORE_LIST`.
- Test-like files do get hoisted: `design-toolkit/src/components/kanban/mock-data.ts` (`columnData`) is in the barrel (`packages/design-toolkit/src/index.ts:234`).
- `src/test/setup.ts` and `src/test.setup.ts` in bus, logger, predicates, stream and design-toolkit are glob inputs. They contribute nothing if they have a marker or no exports.
- Glob inputs per package, including each package's own index:

| Package | Inputs |
|---|---|
| bus | 7 |
| constants | 4 |
| converters | 8 |
| core | 52 |
| dataset | 4 |
| design-toolkit | 392 |
| formatters | 5 |
| geo | 46 |
| logger | 9 |
| math | 5 |
| ntds | 51 |
| predicates | 32 |
| stream | 24 |
| temporal | 3 |
| web-worker | 2 |
| websocket | 1 |

### Q6. Own-index filter
- `PACKAGE_INDEX_REGEX = /^[^/]+\/[^/]+\/src\/index\.[tj]sx?$/` (`:28`), applied at `:383-385`.
- Matches `<a>/<b>/src/index.{ts,tsx,js,jsx}`, so also `apps/docs/src/index.ts`.
- Does not match:
  - nested `src/**/index.*`
  - `.mts`
  - `.d.ts`
  - other depths (`packages/a/b/src/index.ts`)
  - a leading `./`
  - backslash paths
  - `Index.ts`
- Glob results use forward slashes.
- `packages/websocket`'s only `src` file is `index.ts` (license plus `// TODO`). It is filtered out, so `inputFiles` is empty and nothing is written or printed.

### Q7. Empty results
- No files: prints "No files found", exit 0, no write.
- Only own index: silent, exit 0, no write (the empty check at `:379` runs before the filter at `:383`).
- Side note: `--barrels` on core produces "Writing 0 exports" and rewrites the barrel as header only.

### Q8. Ordering
- Glob order is traversal order (breadth-first, files before subdirectories). It varied between runs and never equaled `Array.sort()` for core, design-toolkit and geo.
- The sort is in `aggregateExports` (`:231-233`, children by `name`) and `sortExports` (`:137`, names inside a statement). Both use `compareNames` (`:69-79`), a code-unit `<` / `>` comparison, so there is no locale dependence.
- Names include the extension, so a directory `foo` sorts before `foo-bar.ts`, `foo.bar.ts` and `foo.ts`. A directory's children are emitted inline.
- Raw order in the fake package: `./1`, `./B`, `./_u`, `./a`, `./foo/a`, `./foo`, `./foo-bar`, `./foo.bar`, `./foo`, `./nested/deeper`, `./nested`, `./zeta`, `./é`.
- Biome re-sorts afterward (Q19). The result does not depend on glob order, locale or file system.

---

## Script: export extraction

### Q9. Hoisted forms
Run through the script and through an `oxc-parser` AST dump.

| Form | Result |
|---|---|
| `export const/let/var` with identifier ids | value |
| destructured `export const {a} = o`, `[a] = x`, `{...r}` | skipped (`:118-120` keeps only `Identifier`) |
| `export function`, `async function`, generator forms | value |
| `export class`, `abstract class` | value |
| `export enum`, `const enum` | value |
| `export type`, `interface` | type |
| `export declare const`, `class`, `enum`, `type`, `interface` | all land in types (`exportKind: type`) |
| `export declare function` | skipped (`TSDeclareFunction`) |
| overloads | the implementation is hoisted once; signatures are `TSDeclareFunction` and skipped |
| `export namespace`, `module`, `declare namespace` | skipped (`TSModuleDeclaration`) |
| `export { a, b as c }` | skipped |
| `export { x } from`, `export type { Y } from` | skipped |
| `export *`, `export * as ns` | skipped (`ExportAllDeclaration`) |
| `export default ...` | skipped |
| `export = foo` | skipped (`TSExportAssignment`, no parse error) |
| `export import D = B.C` | skipped (`TSImportEqualsDeclaration`) |
| `const X` plus `type X` of the same name | in both lists |

- The code reads `node.declaration` only (`:149`). Type-ness comes from `node.exportKind === 'type'` (`:150`). No warning is emitted for skipped forms.
- In `.js` files `exportKind` is `undefined`.

### Q10. `--barrels`
- `barrelFileExports` (`:159-173`) iterates `node.specifiers` and ignores `declaration`. Type-ness is `node.exportKind === 'type' || specifier.exportKind === 'type'`. Names come from `specifier.exported`.
- `codeFileExports` reads `declaration` only.
- Statement counts, `--barrels` versus default:

| Package | `--barrels` | default |
|---|---|---|
| core | 0 | 54 |
| design-toolkit | 8 | 335 |
| geo | 1 | 29 |

- No `package.json` or workflow in the current tree uses `--barrels`, `--js` or `--client`.
- Git history: `--barrels` was used only by `packages/design-system` (removed in `cd32fc7f`). `--client` was used only by design-toolkit in `020e60af`, which is not an ancestor of HEAD. `--js` and the ignore list were never passed.

### Q11. oxc-parser 0.149.0
- `ExportNamedDeclaration` (`@oxc-project/types/types.d.ts:876-884`): `declaration: Declaration|null`, `specifiers`, `source`, `exportKind?: "value"|"type"`, `attributes`.
- `Declaration` (`:427-436`) is the union `VariableDeclaration | Function | Class | TSTypeAlias | TSInterface | TSEnum | TSModule | TSGlobal | TSImportEquals`.
- `ExportAllDeclaration` has `exported: ModuleExportName|null`. `ExportDefaultDeclaration` has `exportKind?: "value"`. `TSExportAssignment` and `TSImportEqualsDeclaration` are separate nodes.
- The language comes from the file extension unless `lang` is given. The script passes only `sourceType: 'module'` (`:94`).
- Observed:
  - `.ts` rejects JSX.
  - `.js` rejects JSX ("Unexpected JSX expression") and rejects `export type`.
  - `.tsx`, `.jsx`, `.d.ts`, `.mts` and unknown extensions parse.
- `parseSync` does not throw on syntax errors. It returns `errors: OxcError[]`. The script throws its own `Error` (`:98-102`).
- `result.module.staticExports` provides a ready export list (`exportName.kind`, `isType`, `moduleRequest`). The script does not use it.

### Q12. Nested barrels
- `packages/core/src/array/concat/index.ts` holds the implementation. The generator hoists it and collapses the path: `export { concat } from './array/concat'` (`packages/core/src/index.ts:17`).
- `design-toolkit/src/components/stepper/index.tsx` is pure re-exports, which are skipped. The root barrel points at the leaf files (`.../stepper/back`, `.../types`, ... at `src/index.ts:337-347`, `:668-672`).
- Other nested re-export barrels: color-picker, kanban, deferred-collection, hooks/coordinate-field, geo `geodesy/index.ts`, ntds `core/index.ts`, stream `stream-cache.ts:155`.
- All their names also appear in the root barrel (textual check).

### Q13. Marker
- Check: `contents.startsWith('// __private-exports\n')` (`:90`). Case-sensitive, byte 0, one space, LF.
- Run results:
  - Honored (excluded): marker alone on line 1, marker only without trailing newline (no exports anyway), `.tsx`.
  - Not honored: CRLF, trailing space, BOM, uppercase, leading blank line, after a comment, after a shebang, `//__private-exports`, trailing text, block-comment form, at end of file.
- 143 files under `packages/*/src` contain the marker text.
  - 137 are honored (line 1, LF, no BOM).
  - 5 have it on line 13 and are not honored: `core/src/safe-enum/valid-enum-structures/index.ts`, `geo/.../latlon/internal/format.ts`, `geo/.../latlon/internal/ordinal.ts`, `hotkey-manager/src/constants.ts`, `temporal/src/timers/utils.ts`.
  - 1 has trailing text on line 1 and is not honored: `design-toolkit/src/components/notice/types.ts`.
- The unhonored files' exports are present in the barrels:
  - temporal `index.ts:18`
  - geo `index.ts:39,49,77,86`
  - core `index.ts:85`
  - design-toolkit `index.ts:600`
  - hotkey-manager has no `index` script (moot).
- The marker does not affect the package `exports` map, which tsdown generates. temporal exports `./timers/utils`, geo exports `./coordinates/latlon/internal/format`, and bus exports `./react/ponyfill`. `__internal__` directories are excluded by tsdown's `!**/__*__`.
- Docs on position: `openspec/config.yaml:217-218` ("leading"); the archived `add-table-controlled-state` `tasks.md:10` ("line 1, before the license header"); the active `table-option-passthrough` `tasks.md:13`. `packages/temporal/README.md:66-72` documents the utils as importable and does not mention the marker. Nothing in `.agents`, `apps/docs` or `documentation` mentions it.

### Q14. Duplicates and collisions
- The script does not detect duplicates. Reactions of the installed tools:

| Case | tsc 5.9.3 | tsdown 0.18.1 |
|---|---|---|
| two files export `foo` | TS2300 Duplicate identifier (x2) | exit 0, silent, last definition wins |
| `const Both` plus `type Both` | TS2300 (x2) | exit 0 |
| `foo.ts` beside `foo/index.ts` | TS2305 no exported member | exit 0 with a MISSING_EXPORT warning; emits an unbound export |

- Current tree, 15 barrels: no duplicate names, no repeated specifiers, and no file/directory collisions.

---

## Output generation and formatting

### Q15. Text assembly and year
- `HEADER_MSG` is `${getFormattedHeader('.ts')}\n\n/**\n * THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY.\n */\n` (`:31`).
- The body is `(client ? ["'use client';\n"] : []).concat([HEADER_MSG, ...exports]).join('\n')` (`:330-332`), with no trailing newline.
- Biome collapses the double blank line and adds the trailing newline.
- The year is `new Date().getFullYear()` evaluated at `license.js` load.
- Current years: 15 generated barrels say 2026. `packages/websocket/src/index.ts` says 2024 (stub).
- With the clock faked to 2027-01-05, 15 barrels each change one line (the year). A run today produces no diff.

### Q16. License scripts
- `scripts/license.js` exports `COMMENT_STYLES`, `getFormattedHeader` and `getBanner`. It is imported by `build-index.ts`, `license.mjs` and 24 `tsdown.config.ts` files.
- `license.mjs` prepends a header only if `!/Copyright \d+ Hypergiant/.test(contents)`. It never updates an existing year, so it does nothing to generated barrels.
- 31 manifests under `packages/*` and `tooling/*` have `"license": "pnpm zx ../../scripts/license.mjs"`. The turbo `license` task is `cache: false, dependsOn: ["index"]` (`turbo.json:45-48`).

### Q17. Specifiers
- Code at `:242-246`: `child.path.replace(packageRoot,'.').replace(INDEX_REGEX,'').replace(EXT_REGEX,'').replaceAll('\\','/')`. `INDEX_REGEX = /[\\/]index\.[tj]sx?$/`, `EXT_REGEX = /\.[tj]sx?$/`.
- Run results:

| File | Specifier |
|---|---|
| `top.ts` | `./top` |
| `foo/index.ts` | `./foo` |
| `deep/er/index.tsx` | `./deep/er` |
| `foo.module.ts` | `./foo.module` |
| `foo.css.ts` | `./foo.css` |
| `a.b.c.ts` | `./a.b.c` |
| `comp.jsx` | `./comp` |
| `Idx/Index.ts` | `./Idx/Index` (not collapsed) |
| `x.d.ts` | `./x.d` |
| `dtsdir/index.d.ts` | `./dtsdir/index.d` |
| `sp ace.ts` | `./sp ace` |
| `back\slash.ts` (POSIX name) | `./back/slash` |

- fast-glob returns forward slashes, so the backslash replacement only matters for such file names. Windows was not run.

### Q18. Biome step
- `BIOME_BIN = require.resolve('@biomejs/biome/bin/biome')` (`:43`). The command is `node <biome> check <file> --linter-enabled=false --write` (`:335`). cwd is the repo root.
- Root `biome.json` extends `@accelint/biome-config/analyzer`, `/formatter` and `/linter`, with `vcs.useIgnoreFile: true`. `src/index.ts` is not gitignored.
- Formatter preset: 2 spaces, width 80, LF, semicolons, single quotes, trailing commas `all`.
- Analyzer preset: `organizeImports` on, `groups: [{"type": false}]`.
- Six packages have a `biome.json` (`root: false, extends "//"`). They change only linter rules and the CSS formatter, so they have no effect when the linter is disabled.
- `packages/icons/src/index.ts` is 18 lines: license header, banner and a `biome-ignore-all assist/source/organizeImports` comment, with no exports. The comment disables sorting and merging; formatting and wrapping still apply (tested). `icons` has no `index` script. Its real barrel is the svgr-generated `src/icons/index.ts` (266 export lines).

### Q19. `organizeImports` on export-only files
Tested on Biome 2.5.13:
- It sorts `export ... from` by specifier.
  - Observed order: `../up`, `./_a`, `./1`, `./a`, `./a/b`, `./a.b`, `./a-b`, `./B`, `./b`, `./b/c`. This is not code-unit order.
- It merges same-source, same-kind statements and sorts specifiers inside braces.
- It places all type-only statements after all value statements.
- Blank lines do not break chunks. A comment moves with its next statement. `export *` sorts in with the rest.
- It wraps at 80 columns and keeps single quotes.
- Raw output versus committed barrels, 15 packages: identical (kind, name, specifier) sets and identical statement counts. Statement order differs in 10 of 15. In core, value statements are on lines 17-80 and types on 81-94.

### Q20. Formatters
- Biome formats and lints `.ts`/`.tsx`/`.js`/`.mjs`/`.json`.
- Oxfmt `^0.82.0` is a root dev dependency, and also in design-foundation and design-toolkit.
  - Those two packages have `oxfmt.config.ts` with `ignorePatterns` covering all `.ts`/`.tsx`/`.js` and similar files.
  - Scripts `format:css` and `format:css:check` run `pnpm oxfmt ... "./src/**/*.css"`.
  - There is no root Oxfmt config. Nothing runs Oxfmt on `.ts`.
- Branch commits: `91f5f5dd` (migrate design CSS formatting to Oxfmt) and `47201ea7`.
- `tooling/prettier-config` still exists. There is no root Prettier config.
- **Biome interfaces:**
  - CLI only. There is no Node API (`@biomejs/js-api` is not installed).
  - `biome check --stdin-file-path=<path> --linter-enabled=false --write` reads stdin and writes the fixed text to stdout. Verified.
- **Oxfmt interfaces:**
  - CLI: `--stdin-filepath=PATH`, `-c` (accepts `.ts` configs), `--check`, `--write`.
  - Node API: `format(fileName, sourceText, options) -> Promise<{code, errors}>` and `defineConfig` (`oxfmt/dist/index.d.ts:1000-1011`).
  - Without a config it emitted double quotes.
  - It has no Biome-style assist or organize-imports action.

---

## Callers and task graph

### Q21. `index` scripts
- 16 packages define `"index": "pnpm zx ../../scripts/build-index.ts packages/<dir>"`: bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, websocket, and web-worker (package name `@accelint/worker`). None passes flags or an ignore list.
- No `index` script:
  - hotkey-manager: hand-written root barrel using `@/` alias specifiers.
  - icons: stale 18-line root file; tsdown entry is `src/icons/**`.
  - map-toolkit: no `src/index.ts` and no `"."` export (102 subpath keys).
  - design-foundation: `src/index.css` only.
  - postcss-tailwind-css-modules: hand-written `src/index.ts`.
  - stream-devtools: hand-written, with a directive and 4 explicit tsdown entries.
- All tooling packages and both apps have no `index` script.

### Q22. Turbo
- `index`: `cache:false`, `outputs:["src/index.ts"]`, no `dependsOn` (`turbo.json:6-9`).
- `build`: `dependsOn ["index","^index","^build"]`.
- `license`: `dependsOn ["index"]`. `check`, `format` and `format:check`: `dependsOn ["license"]`.
- `context`: `dependsOn ["index"]`, but no package defines a `context` script.
- `test`, `typecheck`, `dev`, `preview`, `bench`: `dependsOn ["^build"]` only.
- `pnpm indexer` is `pnpm turbo run index` (`package.json:71`). Dry run: 33 tasks, 16 with commands and 17 `<NONEXISTENT>`, none with dependencies, so they run in parallel.

### Q23. Hooks and CI
- `ci.yml:36-60` order:
  1. install
  2. pre-build
  3. build
  4. typecheck
  5. format:check
  6. lint
  7. lint:fs
  8. lint:deps
  9. lint:rac
  10. lint:package
  11. typecheck:scripts
  12. test
- Barrels are regenerated in CI by `build` (via `index`) and by `format:check` (via `license`, then `index`).
- No workflow checks that committed barrels equal generator output. The only `git diff` is for screenshots (`visual-regression-update.yml:146`).
- `release.yml` publishes via `pnpm run build && changeset publish`, so the published `dist` comes from CI-regenerated barrels.
- `stage_fixed` (lefthook docs, https://lefthook.dev/configuration/stage_fixed): without `files`, the `{staged_files}` template is used for `git add`, with `glob`/`exclude` applied. So only already-staged files are re-added. A regenerated but unstaged barrel stays unstaged. This is from the docs, not observed. PR #289's body (commit `c2d3cedd`) describes the two-step commit problem.

### Q24. Timings
Method: `/usr/bin/time -p` in the sandbox. The OS cache could not be flushed.
- Root `pnpm indexer`, clean tree: 5.28 s, 4.88 s, 5.01 s wall (turbo reports 4.41 s; user about 3.3 s, sys about 2.4 s). No `git diff` afterward.
- `pnpm index` per package: about 0.69-0.74 s for most packages; design-toolkit 0.80-0.82 s; websocket 0.47 s (no Biome run).
- One early sample of core measured 0.30 s while background agents ran. Later samples were stable at 0.67-0.72 s. The cause is unknown.
- Phase split (core, direct `zx`, 0.51 s total): script loaded at about 85 ms, glob 8 ms, parse and tree 9 ms, write 1 ms, Biome about 245 ms, remainder (startup before the timer and teardown) about 160 ms.
- design-toolkit (392 files): glob 11-15 ms, parse and tree about 79 ms, Biome about 250 ms.
- pnpm wrapping adds about 0.19 s, because `pnpm index` runs `pnpm zx ...` (two pnpm starts).
- Baselines: `node -e 0` 0.16 s, `pnpm --version` 0.08 s, `biome --version` 0.23 s.
- A clean-tree run produces no diff today. The only diff trigger is a year change (Q15).

### Q25. Consumers and entry points
- 22 tsdown configs use `entry: ['src/**/*.{ts,tsx}', negations]` with `unbundle: true`. Most set `exports: true`; design-foundation, ntds and postcss use an object-valued `exports`. `src/index.ts` is one entry among all source files.
- tsdown writes `exports`, `main`, `module` and `types`.
- `@accelint/core`: 53 `exports` keys. `.` is `./dist/index.js`; `./array/concat` is `./dist/array/concat/index.js`.
- Nested hand-written barrels become subpaths.
- Exceptions to the glob entry:
  - stream-devtools has 4 explicit hand-authored entries.
  - icons uses `src/icons/**`.
- Consumers (files importing the root specifier / a subpath):
  - `@accelint/core`: root in apps/docs 50, apps/next 10, design-toolkit 35, map-toolkit 103 and others; subpath in apps/docs 13, design-toolkit 9, map-toolkit 2, apps/next 1.
  - `@accelint/design-toolkit`: root in apps/docs 50, apps/next 48, map-toolkit 8; subpath in apps/next 61, map-toolkit 6, design-toolkit 3.
  - `@accelint/bus`: root in map-toolkit 47, apps/docs 6, design-toolkit 7, apps/next 1; subpath in map-toolkit 33, design-toolkit 11, apps/docs 5, apps/next 4.
  - `@accelint/dataset`: root in apps/docs 4 only.
  - `@accelint/websocket`: no importers.
- The apps/docs counts include MDX samples.

### Q26. `'use client'`
- Non-test source files with a directive: design-toolkit 206, map-toolkit 35, stream 9, stream-devtools 4.
- `stream-devtools/src/index.ts` is the only root `src/index.ts` with a directive. It is hand-written and has no generated banner. The directive was added in `ac9d3d7b` (2026-08-26); the initial commit `9e999026` had none.
- The build keeps per-module directives: 206 of 389 design-toolkit dist `.js` files carry the directive after the license banner. The generated `dist/index.js` has none. stream-devtools' `dist/index.js` has one. The mechanism was observed, not traced.
- `--client` was used once, for design-toolkit, in `020e60af` (hotfix branches only). The current design-toolkit barrel has no directive.

---

## Tooling-package conventions

### Q27. Executable tooling packages
All three: `private:false`, `publishConfig.access:"public"`, `owner:"default/pathfinder"`, `keywords:["dev-tk","tooling"]`, `sideEffects:false`, `type:module`, Apache-2.0.

| Field | smeegl 0.3.6 | constellation-tracker 1.0.2 | turbo-filter 0.0.1 |
|---|---|---|---|
| `bin` | `./dist/main.mjs` | `./dist/main.mjs` | `./index.mjs` |
| `exports` | 19 keys (tsdown-generated) | 11 keys (tsdown-generated) | none |
| `files` | dist, catalog-info, CHANGELOG, package.json, README | same | none |
| `engines` | none | node >=22, pnpm >=10 | none |
| `subPath` | `tooling/smeegl` | `tooling/constellation-tracker` | `tooling/turbo-filter` |
| `title` | Smeegl | Constellation Tracker | Turbo Filter |
| `prepare` / `pre-build` | `pre-build` / `pnpm tsdown` | same | none |
| `test` | `pnpm vitest --dir=test` | same | none |

- Neither smeegl nor constellation-tracker has a `build`, `index` or `typecheck` script.
- The other 6 tooling packages have no `bin`: biome-config, eslint-config (placeholder), oxfmt-config, prettier-config, typescript-config and vitest-config.
- Source layout: `src/main.ts` plus modules plus `src/utils/`, with tests in a top-level `test/`. `turbo-filter` is a single `index.mjs` (mode 755, shebang `#!/usr/bin/env zx`).
- The tsdown config is identical in the two built packages:
  - the standard `entry` glob
  - `clean`, `dts`, `format: 'esm'`, `sourcemap`, `unbundle`, `treeshake`
  - `platform: 'node'`, `minify: false`, `exports: true`
  - `banner: getBanner()`
  - no `tsconfig` option
  - The shebang `#! /usr/bin/env node` is in `src/main.ts:1`, and `dist/main.mjs` is mode 755.
- tsconfig is plain (not solution-style): `extends "@accelint/typescript-config/tsc/no-dom/library"`, `include ["./src"]`, `rootDir`, `outDir`, `paths @/*`. `test/` is not covered, and there is no `typecheck` script.
- Every tooling package has a `catalog-info.yaml`. smeegl and constellation-tracker have a README and CHANGELOG. turbo-filter has a lowercase `readme.md`.

### Q28. How the bins run
- Root devDependencies are `workspace:*` for biome-config, constellation-tracker, smeegl, turbo-filter and typescript-config (`package.json:8-11`). `linkWorkspacePackages: false`. `enablePrePostScripts: true`.
- Packages call root bins without declaring them: 29 `constellation-tracker` scripts via `pnpm exec`, `pnpm zx ../../scripts/...`, and ntds running `smeegl`. map-toolkit declares `smeegl`.
- `dist` on a fresh clone:
  - The `prepare` script runs `pre-build` (tsdown) for smeegl and constellation-tracker at `pnpm install`.
  - CI also runs "Prebuild Bin Executables" (`ci.yml:39-40`).
  - The release, coverage, memlab and visual-regression workflows run `install` then `build`, with no explicit `pre-build`.
- turbo: `pre-build` is `outputs ["dist/**","build/**"]` with no `dependsOn`. `build` does not depend on `pre-build`. The two packages have no `build` script.

### Q29. CLI definitions
- smeegl and constellation-tracker use `commander ^14.0.0` (14.0.2) with `ansis` and `ora`. No `exitOverride`, no `process.exitCode`.
- Validation:
  - smeegl: `validate-input.ts` uses `console.error` plus `process.exit(1)`.
  - constellation-tracker: `validate-input.ts` and `validate-package.ts` do the same. `validate-package.ts` requires `repository.url`, `name`, `title`, `description`, `subPath` and `owner`.
- Observed exits when running the built bins:
  - smeegl: no args exits 1; bad option exits 1; `--glob` with no sprites exits 0.
  - constellation-tracker: invalid JSON gives an uncaught `SyntaxError`, exit 1.
- turbo-filter uses zx `argv` and `prompts`, not commander. It exits 1 with no task and exits 0 when there are no packages or no selection.

### Q30. Config loading
- Files: `tsdown.config.ts` (24, typed via `defineConfig` from tsdown), `vitest.config.*` (re-export `@accelint/vitest-config/no-dom`), `vite.config.*`, `typedoc.mjs` (18, JSDoc-typed), `svgr.config.mjs` (passed explicitly), `oxfmt.config.ts` (2), `biome.json` (root plus 6), `tsconfig*.json`.
- No tooling package exports a `defineConfig` helper. They export plain objects.
- Documented in `ARCHITECTURE.md:37-47`, `:204`, `:208`, `openspec/config.yaml:47-64`, `:101-104`, and the READMEs of oxfmt-config, vitest-config and typescript-config. The tsdown, typedoc and svgr conventions are not documented.

### Q31. Tests
- vitest 4.0.16 with `@accelint/vitest-config/no-dom`: istanbul coverage enabled, mocks reset, no thresholds, no `setupFiles`. `test/setup.ts` is a no-op and is not referenced.
- smeegl has one test file (`find-common-base-path.test.ts`) and no mocks.
- constellation-tracker has 10 test files. It uses `vi.mock('node:fs')` and mocks `process.exit` via `vi.spyOn(process,'exit')` (`validate-input.test.ts:47`, `validate-package.test.ts:44`) with `toHaveBeenCalledWith(1)`. `main.test.ts` imports `handleAction` dynamically because `main.ts` runs `program.parse()` at module scope. `process.exitCode` is never tested.
- `pnpm test` is `turbo run test` (`dependsOn ["^build"]`). CI runs it last.
- I read the tests and existing coverage; I did not execute them.

---

## Tests, scripts directory, gates

### Q32
- No tests, fixtures or specs exist for any file in `scripts/` (confirmed by EM-018). There is no root vitest config.
- No test asserts barrel contents. `packages/geo/src/index.test.ts` imports from `.` and tests behavior only.

### Q33
- `scripts/tsconfig.json`: `extends "@accelint/typescript-config/tsc/no-dom/app"`, `include ["./*.ts"]`, `noEmit`, `types ["node"]`. It covers `build-index.ts` and `rac-deps.ts`. `license.js` is pulled in but not checked (`checkJs` off). The `.mjs` files are not covered.
- `typecheck:scripts` is `pnpm tsc --noEmit -p scripts`, run in CI.
- No automated task runs Biome over `scripts/`:
  - Root `check`, `format` and `lint` delegate to turbo, which runs per-package `biome ... .`.
  - turbo dry runs show 33 package tasks and none for the root.
  - A manual `biome lint scripts` finds 1 warning and 1 info.
- `.ls-lint.yml` is repo-wide: directories and `.md` files kebab-case or SCREAMING_SNAKE_CASE; JS/TS-family files kebab-case (including multi-dot names). `scripts`, `tooling` and `packages` are not ignored.

---

## Release, publishing, dependencies

### Q34
- `.changeset/config.json`: `access: public`, `ignore: []`, `fixed: []`, `linked: []`, `privatePackages: {version:false, tag:false}`, `baseBranch: main`. `tooling/` is treated like `packages/`.
- All 9 tooling packages and 22 packages are public. `changeset publish` publishes every non-private package whose version is not yet on npm.
- `@accelint/oxfmt-config`: `.changeset/cool-moons-stop.md` (minor, "Initial release"), added in `91f5f5dd`. Its manifest is already 0.1.0 and it has no `CHANGELOG.md`.
- Precedents: `stream-packages-initial.md` (minor, "Initial release"); turbo-filter was added with no changeset and sits at 0.0.1.
- `release.yml`:
  - Triggers on push to `main`.
  - Writes `.npmrc` from the `NPM_TOKEN` secret and also sets `NODE_AUTH_TOKEN`.
  - Runs `changesets/action@v2` with `publish-script: pnpm run changeset:release` (`pnpm run build && pnpm changeset publish`) and `version-script: pnpm run changeset:version` (`changeset version && pnpm run constellation-tracker`).
  - `NPM_TOKEN` is also used in `release-beta.yml` and `publish-experimental.yml`.
- `documentation/workflows.md:39-41`: changesets required for `src/*` or "config for artifact output" changes. `PULL_REQUEST_TEMPLATE.md:6-12`: issue link, conventional commit, tests and Storybook, visual regression, docs, test instructions, changeset, breaking-change section, ai/human label.
- `AGENTS.md:103`: modifying `tooling/*` requires asking first.

### Q35
- Private: root, `@apps/docs`, `@apps/next`. Everything under `packages/*` and `tooling/*` sets `private:false` explicitly.
- `lint:package` is `pnpm turbo run lint:package`. All 31 public packages have `"lint:package": "pnpm publint"` (publint 0.3.16, no config file).
- publint's only bin handling is its built-in check that the file exists and starts with a `#!/usr/bin/env` shebang. The repo adds no bin-specific handling.
- Packages without a `constellation-tracker` script: hotkey-manager (also no owner or catalog), stream, and stream-devtools (their catalog files say `package/version 0.1.0`).

### Q36
- `validatePackage` requires, in order: `repository.url`, `name`, `title`, `description`, `subPath`, `owner` (`tooling/constellation-tracker/src/validate-package.ts:16-53`).
- Generated `catalog-info.yaml`: Backstage Component, `type: library`, `lifecycle: production`, `metadata.name` = package name with `@` removed and `/` replaced by `_`, `package/version`, `spec.owner: group:<owner>`, tags from `keywords`, `dependsOn` from dependencies that have a `catalog-info.yaml`.
- Registries that list tooling packages:
  - per-package `catalog-info.yaml` (all 9)
  - `ARCHITECTURE.md:37-45`, which says "8 shared config/tooling packages" and omits oxfmt-config
  - `openspec/config.yaml:16-18` ("8 tooling packages")
  - `apps/docs/.index.json` (entries for biome-config, eslint-config, oxfmt-config, prettier-config, smeegl, typescript-config, vitest-config; none for constellation-tracker or turbo-filter)
- Not listed per package: root `catalog-info.yaml` (a single component) and `.github/CODEOWNERS` (only `* @brandonjpierce @belsrc @devindavies`). There is no `labeler.yml`.

### Q37
- `.syncpackrc`: `^` range by default, `~` for deck.gl, react-aria and related packages, `@accelint/**` pinned to `workspace:*`, `@types/node` to `^24`. `lint:deps` is `pnpm syncpack lint` (passes). `pnpm-workspace.yaml` has no catalog, `linkWorkspacePackages: false`, `allowBuilds` lists esbuild, lefthook, puppeteer, sharp and others (not oxc-parser, zx or Biome).
- Declared versions:

| Package | Declared | Where | Installed |
|---|---|---|---|
| oxc-parser | `^0.149.0` | root only | 0.149.0 |
| zx | `^8.8.5` | root and turbo-filter | 8.8.5 |
| @biomejs/biome | `^2.5.13` | root only | 2.5.13 |
| tsdown | `^0.18.0` | 24 manifests, not root | 0.18.1 |
| vitest | `^4.0.15` | many manifests, not root | 4.0.16 |
| commander | `^14.0.0` | smeegl and constellation-tracker | 14.0.2 |
| globby | `^14.1.0` | smeegl and constellation-tracker | 14.1.0 |
| typescript | `^5.9.3` | root and others | 5.9.3 |

- minimist 1.2.8, yargs 17.7.2 and cac 6.7.14/7.0.0 are transitive only. citty is absent.
- No package under `packages/`, `tooling/` or `apps/` depends on or imports `oxc-parser`, `zx` (except turbo-filter) or Biome. They use root bins.

### Q38
- `.nvmrc` is `24`. Root `engines` are `node >=24, pnpm >=12`; `packageManager` is `pnpm@12.21.0`. 21 manifests (20 packages plus constellation-tracker) have `engines: node >=22, pnpm >=10`. The rest have no `engines` (design-foundation, design-toolkit, apps, and tooling other than constellation-tracker).
- No workflow sets `node-version`. All use `pnpm/setup@v3`. `ARCHITECTURE.md:180` claims `.nvmrc` drives them, which I could not confirm from the workflow files.
- tsdown derives its target from `engines.node` when no `target` is set. No config sets one. Local Node is v24.22.2.
- Doc drift: `ARCHITECTURE.md:198` and `openspec/config.yaml:20-21` say pnpm 10.25.

---

## Documentation, specs, history

### Q39. Documents naming the script or barrels
- **Guidance and architecture docs:**
  - `AGENTS.md:55,77,78`: do not hand-edit generated root barrels; run `pnpm indexer` or `pnpm index`.
  - `ARCHITECTURE.md:53,182,206,245`.
  - `openspec/config.yaml:62,66-67,105-106,217-218,279`.
- **Specs** (the only three that mention it; none is about the indexer):
  - `density-variant-type`: "The root barrel entry SHALL be produced by the package indexer, never by hand." Its scenario says "the regenerated package root after `pnpm index`".
  - `coordinate-formatting`: functions "SHALL be exported through the generated barrel (`pnpm index`) with explicit per-file `package.json` subpaths".
  - `stepper-composition`: components exported from `stepper/index.tsx` "(hand-curated barrel) and included in the generated root `src/index.ts`".
- **Package docs:** 16 `packages/*/ARCHITECTURE.md` say "Generated root barrel". `apps/docs/content/docs/packages/ntds/index.mdx:308` says "Run `pnpm index` to update package exports".
- **Archived and active changes** in `openspec/changes/`: many mention `pnpm index` and the marker. `add-table-density-variant/design.md:55-56` cites `scripts/indexer.mjs`, which was deleted in `eff09d61`.
- **CLI flags** are documented only in the script's own help text (`:338-350`). The help shows `"**/<file>"`, but the code adds `**/` itself.
- Contradictions:
  1. `.agents/components.md:135,145,152,166-172,213` tell readers to hand-add exports to `src/index.ts`, against `AGENTS.md:55` and the "GENERATED FILE" header. EM-043 records this.
  2. `openspec/config.yaml:217-218` says an `__internal__/` directory marks a private module. The code has no such rule; only the marker excludes `button/__internal__/clear.tsx`.
  3. Marker position: "leading" and "line 1" in docs; the code requires byte 0 with LF. 5 files have it at line 13 and 1 has trailing text.
  4. `ARCHITECTURE.md:206,245` and `config.yaml:66` say `pnpm index`; the root has only `indexer` (`package.json:71`).
  5. `hotkey-manager/ARCHITECTURE.md:22` says "Generated root barrel", but its barrel is hand-written and there is no `index` script. `map-toolkit/ARCHITECTURE.md:22` mentions an index that does not exist.
  6. The archived research note "20 barrels generated" covers 16 scripts; websocket's is a stub, icons' is stale, and 3 are hand-written.
  7. The banner "THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY." is also emitted by smeegl and svgr output, so it does not identify the generator.

### Q40. EM-017 and EM-018
- **EM-017** (`EPISTEMIC-MAP.md:2956-2975`, CONFLICTING, high): the marker is honored only as the literal first line. Five files place it after the license header, so their exports are hoisted. Evidence: temporal `callNextSecond` and `remainder`; geo `createFormatter` and `getOrdinal`; core `ValidEnumStructures`.
  - Confirmed for temporal, geo and core.
  - The fifth file (`hotkey-manager/src/constants.ts`) is not hoisted, because that package has a hand-written barrel and no `index` script.
  - Not in the entry: a sixth unhonored file, `design-toolkit/.../notice/types.ts` (trailing text on line 1), whose exports are in the barrel (`index.ts:594-600`).
- **EM-018** (`EPISTEMIC-MAP.md:2977-2994`, INFERRED, medium): only inline `export <declaration>` is hoisted; lists, default, `export *` and destructured exports are dropped silently; geo's parsers rely on this; an empty glob exits 0; the script has no tests.
  - All confirmed.
  - The `export { identifyErrors as _identifyErrors, identifyPieces as _identifyPieces }` pattern exists in 3 geo parsers: `decimal-degrees/parser.ts:180`, `degrees-decimal-minutes/parser.ts:196`, `degrees-minutes-seconds/parser.ts:197`. Their tests import the aliases, and the aliases are absent from the barrel.
- Files that rely on non-hoisted forms: geo parsers (above); design-toolkit nested barrels; ntds `core/index.ts`; stream `stream-cache.ts:155`; geo `geodesy/index.ts`. All re-exported names also appear in the root barrels.

### Q41. apps/docs
- Content is under `apps/docs/content/docs/{packages,toolkits,tooling}`. `tooling/` has pages for biome-config, eslint-config, oxfmt-config, prettier-config, smeegl, typescript-config and vitest-config.
- constellation-tracker and turbo-filter have no page and no index entry. stream and stream-devtools also have none.
- `.index.json` has 141 entries (`version`, `generated`, `entries`). Each entry has `source`, `doc`, `entities`, `source_sha`, `doc_sha`, `updated`. 17 are tooling entries (including oxfmt-config at `.index.json:1833`).
- `scripts/validate-docs-index.js` (100 lines):
  - exits 0 (clean), 1 (warnings), 2 (errors)
  - errors on a missing index file, or on an entry whose doc is missing (unless `doc_sha: "pending"`)
  - warns on a missing source or an orphaned doc file
  - never enumerates packages, never checks shas or entities
  - is not referenced by any script, workflow or hook
  - Today it exits 2 (37 errors, 126 warnings).
- A package with source and a README but no docs page and no index entry produces no validator output.

### Q42. Git history
- `git log --follow` of `scripts/build-index.ts` (newest first):
  - `41fe6f39` (2026-10-13, PR #1093): removed workspace-less mode; missing workspace prints help and sets `exitCode = 1`.
  - `eff09d61` (2026-10-08): rewrite; added `PACKAGE_INDEX_REGEX`, `compareNames`, `getDeclarationNames`; deleted `scripts/indexer.mjs`.
  - `f4dd7225` (2026-09-30): removed the Biome-ignore comment; hook runs `check` instead of `format`.
  - `e4e66e53` (2026-09-14): ported to oxc-parser.
  - Earlier: `ac9d3d7b`, `3ab433dd`, `5a101abb`, `6995a0e8` (gantt ignore added; removed again in `3ab433dd`), `0310378d`, `c2d3cedd` (license header in the generated file, PR #289), and back to `0cd60d9b` (2024-10-15, PR #26) where `scripts/indexer.mjs` was first added.
- `--barrels`, `--js`, `--client` and the second positional ignore list all date from the very first commit `0cd60d9b`. No commit message records why. The in-code comment says the marker "will probably supercede the need for the 'ignore' flag".
- Pre-oxc implementations: `@swc/core` at `0cd60d9b`, then `@babel/parser` from `b3d73b38` (PR #38) until `e4e66e53`. The marker check was a regex (`/^\/\/ __private-exports\n/`).
- Callers over history: `--barrels` only by `design-system`; `--client` only by design-toolkit (`020e60af`, not an ancestor of HEAD); `--js` and the ignore list never. All other callers pass only `<workspace>`.
- No commit message or PR body (#26, #38, #289, #1081, #1082, #1093) records known limitations. They are recorded in `EPISTEMIC-MAP.md` EM-017/018/148/152/352.

### Q43. Maintainers
- `.github/CODEOWNERS`: one catch-all, `* @brandonjpierce @belsrc @devindavies`. There are no path rules. `scripts/` has no owner field or manifest; every tooling manifest and catalog says `default/pathfinder`; the root catalog owner is `group:default/hypergiant`.
- `git shortlog -sn`:
  - `scripts/` (34 commits): Devin Davies 10, Brandon Pierce 7, Cole Hart 4.
  - `tooling/` (72 commits): Brandon Pierce 20, github-actions[bot] 15, Devin Davies 13.
  - `build-index.ts`: Devin Davies 3, Cole Hart 2.
  - Since 2026-01-01, `scripts/` plus `tooling/`: Devin Davies 14, Cole Hart 4.

<!-- qrspi:complete -->
