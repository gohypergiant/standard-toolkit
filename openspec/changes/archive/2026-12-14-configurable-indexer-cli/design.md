---
change: configurable-indexer-cli
created_at: "2026-12-10T15:05:38Z"
started_at: "2026-12-14T17:09:24Z"
completed_at: "2026-12-14T17:40:41Z"
specs_touched: [barrel-generation, indexer-cli]
decisions:
  - id: D1
    choice: "New published tooling package tooling/indexer (@accelint/indexer, bin indexer) replaces scripts/build-index.ts"
    rationale: "Typed config, tests and a stable CLI contract need a package; it matches three tooling precedents and removes zx and the nested pnpm zx start"
    alternatives: ["Keep the script and add config reading", "A private package"]
  - id: D2
    choice: "Behavior-preserving port of extraction (default and barrels modes), marker, ordering and specifier logic, with the 16 committed barrels as the zero-diff oracle"
    rationale: "Barrels are published entry points and any hoisting change is a public-API change; today's quirks (geo underscore aliases, six unhonored markers) are load-bearing"
    alternatives: ["Use staticExports from oxc-parser (would hoist aliases)", "Relax the marker to any leading position (removes published exports)"]
  - id: D3
    choice: "Resolve dir and output explicitly, glob with cwd = dirname(output), include and exclude relative to the output file, output file excluded from inputs, specifiers relative to the output file, JavaScript output omits type exports"
    rationale: "The defaults reproduce src/**/* into src/index.ts so the 16 barrels stay equal; removes the ./, absolute-path and packages/* failures; the layouts in the public issue become configuration"
    alternatives: ["Keep repo-root-relative strings and fix them with more regexes", "Require src/ in the target", "Resolve include against dir"]
  - id: D4
    choice: "commander CLI with run() returning an exit code, a fixed exit-code table (empty input exits 0, option errors and conflicts exit 1), and flags that replace config values"
    rationale: "commander ^14.0.0 is already the repo's CLI library, and exit 0 on empty input keeps the websocket stub working under turbo"
    alternatives: ["Keep zx argv", "cac or citty (new dependencies)", "Exit non-zero on empty input"]
  - id: D5
    choice: "Optional indexer.config.{mjs,js,mts,ts}, nearest file wins, CLI over config over defaults, hand-validated shape, one output per config"
    rationale: "A function-capable file is needed for a computed banner and a custom formatter, one root file serves all 16 packages, and .mjs needs no loader"
    alternatives: ["A package.json field", "c12, unconfig or jiti", "Merging root and package files"]
  - id: D6
    choice: "Format in memory and write once; formatter is an overridable option: biome (default, by stdin), none, or a user function"
    rationale: "Closes the defect where a Biome failure leaves a raw barrel on disk and makes the formatter swappable without the generator knowing formatter rules"
    alternatives: ["Keep on-disk biome --write", "Biome Node API", "A generator that reimplements organizeImports"]
  - id: D7
    choice: "The banner comes from config and replaces the whole top-of-file text; the default is the generated-file notice (generatedNotice) and the repo config sets the full current text"
    rationale: "A published package cannot import a repo-private script, and whoever owns the license text owns the whole banner"
    alternatives: ["Default to the Hypergiant header plus notice", "Always emit the notice and let banner add only the license part", "Import scripts/license.js from the package"]
  - id: D8
    choice: "Dependencies commander, globby and oxc-parser, optional peer @biomejs/biome, tsdown with explicit entries, public surface limited to defineConfig, generatedNotice, types and the bin"
    rationale: "All three versions are already in the lockfile, and explicit entries keep the public API small"
    alternatives: ["Keep zx for glob", "tinyglobby (new dependency)", "The repo's usual glob entry that publishes every module"]
  - id: D9
    choice: "Root devDependency @accelint/indexer workspace:* and the 16 index scripts become indexer, with turbo.json unchanged"
    rationale: "Keeps the index task cache, outputs and graph unchanged and the specs that mention pnpm index true; same bootstrap model as smeegl and constellation-tracker"
    alternatives: ["Add dependsOn @accelint/indexer#pre-build to the index task", "Keep pnpm zx as the launcher"]
  - id: D10
    choice: "Unit tests for extract, tree, config and dedupe, run() tests on real temp directories covering the four issue layouts, one Biome smoke test, and parity over the 16 barrels as an acceptance step"
    rationale: "There are no tests for this logic today and the project test rules prefer real implementations over mocks"
    alternatives: ["Mock fs and process.exit", "Snapshot the committed barrels in a test"]
  - id: D11
    choice: "Dedupe by export origin: the same origin is collapsed, different origins exit 1 naming both, one origin with a value and a type becomes one value export; the marker stays and hoisting is unchanged"
    rationale: "Follows the issue thread, and research found no duplicates in the 15 generated barrels so the zero-diff oracle holds"
    alternatives: ["Warn and keep both", "staticExports from oxc-parser", "Opt-in dedupe"]
---

# Design

## Current State

Paths are repo-relative. Line numbers refer to `scripts/build-index.ts` at `91f5f5dd`.

**Callers and task graph**
- 16 manifests define `"index": "pnpm zx ../../scripts/build-index.ts packages/<dir>"` (bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, websocket, web-worker). None passes flags or an ignore list.
- `turbo.json`: `index` is `cache: false`, `outputs: ["src/index.ts"]`, no `dependsOn`. `build` depends on `index`, `^index` and `^build`. `license` depends on `index`, and `check`, `format` and `format:check` depend on `license`. Root `pnpm indexer` is `pnpm turbo run index` and runs the 16 tasks in parallel.
- CI never compares committed barrels to generator output. `build` and `format:check` regenerate them. lefthook runs `pnpm run check` with `stage_fixed: true`.

**Script flow**

```
zx argv (minimist, no declared booleans)
  -> workspace = argv._[0]   (repo-root-relative string, also used as a glob)
  -> glob(`${workspace}/src/**/*.{ts,tsx,js,jsx}`, ignore IGNORE_LIST + `**/<arg2>`)
  -> drop /^[^/]+\/[^/]+\/src\/index\.[tj]sx?$/            (own root index)
  -> per file: oxc parseSync -> marker check -> hoist `node.declaration` names
  -> aggregateExports tree (compareNames) -> specifiers -> text
  -> writeFile src/index.ts   (raw)
  -> node biome check <file> --linter-enabled=false --write   (on disk)
```

**Behavior the port must keep** (verified in research)
- Hoisted: identifier `const/let/var`, function, class, enum, type, interface, `export declare` of const/class/enum/type/interface. Skipped without a warning: destructured declarators, `export declare function`, namespaces, `export {}`, `export … from`, `export *`, `default`, `export =`, `export import`.
- Marker: `contents.startsWith('// __private-exports\n')` (byte 0, LF, exact case). 143 files contain the text, 137 are honored. Six are not honored and their exports are in published barrels.
- Specifier: `.replace(packageRoot,'.').replace(INDEX_REGEX,'').replace(EXT_REGEX,'')`. `Index.ts` is not collapsed and `x.d.ts` becomes `./x.d`.
- Ordering: `compareNames` is a code-unit compare, so output does not depend on glob order, locale or file system. Biome `organizeImports` then re-sorts statements by specifier, merges same-source statements, and places type-only statements after value statements. Committed barrels differ from raw output in order in 10 of 15 packages.
- Exits: no inputs exits 0 (prints "No files found" for an empty glob, and is silent when only the own index matched). Parse error, Biome failure and write failure exit 1.
- `--barrels` mode: pattern `src/**/index.{ts,tsx,js,jsx}` with the built-in ignores only (the positional ignore list is not applied). `barrelFileExports` reads `node.specifiers` and ignores `declaration`. Type-ness comes from `node.exportKind` or `specifier.exportKind`, and names from `specifier.exported`. The marker check is shared with default mode. Files that exist but yield no exports (core: "Writing 0 exports") rewrite the barrel as header only. No in-repo script passes it. A private downstream monorepo passes `--barrels --client` (seen in that repo's `package.json` during design review, not part of this repo).

**Defects this change fixes**
- Biome runs after the write, so a Biome failure leaves a raw, unformatted barrel (reproduced).
- Argument and path hazards: `--client ws`, `--js=false`, `./packages/x`, absolute paths, `packages/*` (all in the proposal).
- No tests. `scripts/` has no vitest config and Biome does not lint `scripts/`.

**Baseline timings** (M3 Max, Node 24.22.2, clean tree, no `git diff` afterward): root `pnpm indexer` 4.9-5.3 s wall; `pnpm index` 0.69-0.74 s per package (design-toolkit 0.80 s, websocket 0.47 s). Biome is about 250 ms of each run, and `pnpm index` pays for two pnpm starts (about 0.19 s).

## Desired End State

```
 `indexer [dir] [--output p] [--include g]... [--exclude g]... [--banner t]
          [--client] [--barrels] [--formatter n] [--config p]`
     |
     v
 commander parse ----> usage error -----------------------------------+
     |                                                                |
 resolve dir (any path form) -> must be an existing directory --------+--> exit 1
     |                                                                |
 load config (walk up from dir) -> merge: CLI > config > defaults ----+
     |                                                                |
 resolve output (default src/index.ts) -> its directory must exist ---+
     |
 globby(cwd = dirname(output), include, built-in + user exclude)
     |      include default **/*.{ts,tsx,js,jsx}   (--barrels: **/index.{ts,tsx,js,jsx})
 drop the output file itself ---- none left? -> notice, exit 0, no write
     |
 parse + extract (pure; --barrels reads specifiers) -> dedupe by origin ----+
     |                                          conflicting names ----------+--> exit 1, no write
 tree + sort (unchanged) -> assemble text (banner, directive, statements)
     |                                                                |
 formatter({filePath, text, cwd}) in memory ---- throws --------------+--> exit 1, file untouched
     |
 writeFile(output) -> exit 0
```

**Changes:** package, CLI, config file, `output`/`include`/`exclude`/`banner` options, dedupe by origin, formatter seam, format-before-write, tests, 16 `index` script lines, docs.
**Stays the same:** every committed barrel byte-for-byte (the defaults reproduce `src/**/*` into `src/index.ts`), script names (`index`, root `indexer`), turbo tasks and cache settings, hoisting rules, marker rule, ordering, exit-0 on empty input, no change to published packages.

Package layout (`tooling/indexer`):

```
src/main.ts        shebang, commander wiring, calls run()   (bin)
src/run.ts         run(argv, io) -> Promise<number>          (exit code, no process.exit)
src/config.ts      discovery, load, validate, merge, defineConfig types
src/discover.ts    globby (include/exclude relative to the output dir) + output-file exclusion
src/extract.ts     marker + hoisting (ported: getNamedExports, getDeclarationNames, codeFileExports, barrelFileExports)
src/tree.ts        aggregateExports, compareNames, specifier (relative to the output file)
src/dedupe.ts      origin resolution, duplicate collapse, conflict errors
src/render.ts      banner + directive + statements
src/formatters/    biome.ts, none.ts
src/index.ts       hand-written: defineConfig + types (not generated, no `index` script)
```

## Patterns to Follow

- `tooling/smeegl` and `tooling/constellation-tracker`: `bin`, `prepare` -> `pre-build` -> `pnpm tsdown`, tsdown config with `getBanner()` from `scripts/license.js`, `commander ^14.0.0`, `files`, `catalog-info.yaml`, README, `keywords: ["dev-tk","tooling"]`, `owner: default/pathfinder`.
- `.changeset/cool-moons-stop.md` (minor, "Initial release") for the new-package changeset.
- `scripts/build-index.ts` function names (`compareNames`, `getNamedExports`, `getDeclarationNames`, `aggregateExports`, `shortenedPath`) stay unchanged in the port so the review diff is a move, not a rewrite.
- `packages/postcss-tailwind-css-modules/src/index.ts`: precedent for a hand-written root entry in a package with no `index` script.
- Test layout from `openspec/config.yaml`: co-located `*.test.ts`, explicit vitest imports, AAA, `it.each` tables, `@accelint/vitest-config/no-dom`.
- Config files default-export (as `tsdown.config.ts` and `oxfmt.config.ts` do). The package's own source uses named exports only.

## Patterns to Avoid

- minimist/zx `argv` for flag parsing (root cause of the parsing hazards).
- `process.exit` inside logic. `constellation-tracker` tests must spy on it, and `process.exitCode` is never tested there.
- Writing the barrel before formatting succeeds.
- Using the target path as a glob pattern.
- Reimplementing Biome's import-order rules in the generator.
- Mocking `fs` (constellation-tracker does). Use real temp directories.

## Open Questions

None of these block the design, but each changes the specs or tasks if answered differently. The design assumes the recommended answer. Implementation also needs the AGENTS.md approvals listed in the proposal (new `tooling/*` package, dependency entries, root `package.json`, deleting `scripts/build-index.ts`).

1. **Package identity and publishing.** Assumed: `tooling/indexer`, `@accelint/indexer`, bin `indexer`, public like all 9 tooling packages. If it should be internal-only, drop `publishConfig`, the changeset and the distribution requirement. Verify that pnpm runs the root script `indexer` before a bin of the same name.
   - **Answer (design review, 2026-12-10): keep the assumption.** `tooling/indexer`, `@accelint/indexer`, bin `indexer`, public. The pnpm script-versus-bin check is not a decision and stays an implementation-time verification.
2. **Option surface.** Assumed: `--barrels`, `--js` and the positional ignore list are retired (no caller in the tree; `--js` produces `export type` that Biome rejects, `--barrels` empties hand-curated barrels; the only historical `--barrels` user was removed in `cd32fc7f`), and only `ignore`, `client`, `header` and `formatter` are configurable (no `include`, `srcDir` or `output`). Keeping `--barrels` adds a second extraction strategy and a spec requirement.
   - **Answer (design review, 2026-12-10): keep `--barrels`.** A private downstream monorepo already runs a copy of the script with `--barrels --client` and would adopt the published CLI. `--js` and the positional ignore list stay retired. Edits applied: `--barrels` is a flag and a config key (`barrels`), ported as `barrelFileExports` with unchanged extraction (Decisions 2, 4, 5, 10). `ignore` applies in both modes. Today barrels mode drops the positional list, and no caller passes one. Config key and `ignore` scope are stated assumptions, open to change at this review.
   - **Answer (design review, 2026-12-10, second pass): widen the surface.** Add `output`, `include`, `exclude` and `banner` (Decisions 3, 4, 5, 7). `exclude` replaces the `ignore` name, and every option can be set in config and by flag. `formatter` stays: Biome is the default and the user can override it. Dedupe is in scope (Decision 11). `--barrels` stays. `--js` stays retired, since `output` now sets the file name.
   - **Approved with the design (2026-12-10):** the stated assumptions stand (`barrels` is also a config key, and `exclude` applies in both modes).
3. **Named `oxfmt` formatter.** Assumed: deferred. No `.ts` Oxfmt config exists, Oxfmt has no organize-imports action, and its Node API takes options instead of discovering a config. A custom `formatter` function can wrap `oxfmt`'s `format()`. Adding it later is additive.
   - **Answer (design review, 2026-12-10): keep the assumption.** No named `oxfmt` formatter in this change. A custom `formatter` function can wrap it.
   - **Answer (second pass):** Biome stays the default. `formatter` is an overridable option: a built-in name, or a function the user passes in config (Decision 6).
4. **`--check` mode or CI gate** that compares committed barrels to output. Assumed: separate change. The copyright year is read at config load, so a naive check fails on every January 1 until barrels are regenerated.
   - **Answer (design review, 2026-12-10): keep the assumption.** `--check` mode and a CI gate stay out of scope for this change.
5. **Barrels mode with zero exports.** Assumed: ported unchanged. Today `--barrels` over `index.*` files that yield no exports rewrites `src/index.ts` as a header-only file (core: "Writing 0 exports"). Alternative: treat it like empty input (one notice, exit 0, no write), which protects hand-curated barrels but changes today's behavior for downstream copies.
   - **Answer (design approval, 2026-12-10): proceed with the assumption.** Barrels mode is ported unchanged.
6. **One output per config.** Assumed: a config file describes one output. Several outputs (for example `src/index.ts` and `src/vanilla.ts`) use one config file each, chosen with `--config`, and share values through ordinary imports (a shared `exclude` list is an `import`). Alternative: a config that exports an array with one entry per output, which needs rules for how CLI flags apply to several entries.
   - **Answer (design approval, 2026-12-10): proceed with the assumption.** One output per config file.
7. **Banner default and scope.** Assumed: `banner` replaces the whole top-of-file text (license and generated-file notice), and the default is the notice only. This repo's root config sets the full current text, so its output stays identical. Alternative: default to the Hypergiant license header plus notice, which needs no config here but is wrong for outside users.
   - **Answer (design approval, 2026-12-10): proceed with the assumption.** `banner` replaces the whole top-of-file text, and the default is the notice only.
8. **Built-in excludes.** Assumed: always on, and `exclude` adds to them, as the old positional ignore list did. Alternative: `exclude` replaces them and the package exports the list for configs to spread. That allows indexing test files, but a one-glob `exclude` would silently re-include `node_modules`, `dist` and tests.
   - **Answer (design approval, 2026-12-10): proceed with the assumption.** Built-in excludes are always on, and `exclude` adds to them.

## Resolved Decisions

### Decision 1: Extract into a new tooling package `tooling/indexer`
- **Choice:** a published `@accelint/indexer` with an `indexer` bin, replacing `scripts/build-index.ts`.
- **Rationale:** typed config, tests and a stable CLI contract need a package. It matches three precedents, removes zx and the nested `pnpm zx` start, and lets the root `index` flow call a bin directly.
- **Alternatives:** keep the script and add config reading (still untested, still repo-private, still zx argv); a private package (all 9 tooling packages are public today, and only the root and the two apps are private).

### Decision 2: Behavior-preserving port, with committed barrels as the oracle
- **Choice:** port extraction (`codeFileExports` and `barrelFileExports`), marker, ordering and specifier logic unchanged. The output file replaces the own-index filter. Acceptance: the new CLI over all 16 packages leaves `git diff -- 'packages/*/src/index.ts'` empty. That oracle covers default mode only, because no in-repo package uses `--barrels`. Barrels mode is covered by fixture tests (Decision 10). Dedupe (Decision 11) acts only on duplicates, and research found none in the 15 generated barrels, so the oracle still holds.
- **Rationale:** barrels are published entry points. Any hoisting change is a public-API change under AGENTS.md. The geo parsers' `_identifyErrors` aliases and the six unhonored markers show that today's quirks are load-bearing.
- **Alternatives:** use `result.module.staticExports` from oxc-parser (would hoist re-exports and aliases, exposing the geo underscore names); relax the marker to any leading position (removes published exports from temporal, geo, core and design-toolkit).

### Decision 3: Resolve paths explicitly and glob relative to the output file
- **Choice:** `dir` is `path.resolve(cwd, dir ?? '.')` and must be an existing directory. `output` (default `src/index.ts`) resolves against `dir`, and its directory must exist (the error names `output`). Globby runs with `cwd = dirname(output)`. `include` (a glob or an array; default `**/*.{ts,tsx,js,jsx}`, or `**/index.{ts,tsx,js,jsx}` with `--barrels`) and `exclude` are relative to that directory and passed verbatim, with no implicit `**/` prefix. Built-in excludes always apply and `exclude` adds to them (Open Question 8). The resolved output file is removed from the inputs. Specifiers are relative to the output file's directory, with `index` files collapsed and extensions dropped. A JavaScript output (`.js`, `.jsx`, `.mjs`) omits type exports, which are not valid there.
- **Rationale:** with `src/index.ts` as output, the defaults give `src/**/*` as today, so the 16 barrels stay equal. It removes the `./`, absolute-path and `packages/*` failures and the depth-coupled `PACKAGE_INDEX_REGEX`. The layouts in the public issue (`src/index.ts`, `src/components/index.ts`, `src/vanilla.ts`) become configuration, not code.
- **Alternatives:** keep repo-root-relative strings and fix them with more regexes; require `src/` in the target (blocks the new layouts); resolve `include` against `dir` (breaks "relative to the output file").

### Decision 4: `commander` with `run()` returning an exit code
- **Choice:** declare `[dir]`, `--output <path>`, `--include <glob>` and `--exclude <glob>` (both repeatable), `--banner <text>`, `--client`, `--barrels`, `--formatter <name>` (built-in names only) and `--config <path>`. A function formatter comes from config only. Every option can also be set in config, and a flag replaces the config value (arrays are replaced, not merged). `main.ts` calls `run(process.argv.slice(2), io)` and sets `process.exitCode`. Boolean flags take no value, so `--client ws` and `--barrels ws` leave `ws` as the directory.

| Condition | Exit | Writes |
|---|---|---|
| Success | 0 | yes |
| No inputs (empty glob, or only the output file) | 0, one notice for both cases | no |
| `--help`, `--version` | 0 | no |
| Unknown option, wrong value type, bad target or output directory, config load or shape error (the message names the option) | 1 | no |
| Parse error (path and first message), formatter failure | 1 | no, existing file untouched |
| Conflicting duplicate exports (Decision 11) | 1 | no |
| Write failure (for example `EACCES`) | 1 | not completed |

- **Rationale:** `commander ^14.0.0` is already the repo's CLI library. The table keeps the exit-0 behavior that `websocket` (a stub with only its own index) needs under turbo.
- **Alternatives:** keep zx argv; `cac` or `citty` (new dependencies); exit non-zero on empty input (breaks `websocket` and turbo's `index` fan-out).

### Decision 5: Optional config file, nearest wins, CLI over config over defaults
- **Choice:** look for `indexer.config.{mjs,js,mts,ts}` from the target directory up to the filesystem root. The first file found is used and files are not merged. `--config` bypasses the search. Load with `import()`, validate keys and types by hand, and reject unknown keys with the file path. `.ts` configs rely on Node's native type stripping. A load failure on older Node says to use `.mjs`. The repo uses one root `indexer.config.mjs`. A config describes one output (Open Question 6).
- **Config shape:**
  ```ts
  type Formatter = (input: { filePath: string; text: string; cwd: string }) => string | Promise<string>;
  type IndexerConfig = {
    output?: string;                // default 'src/index.ts', relative to dir
    include?: string | string[];    // relative to the output file's directory
    exclude?: string | string[];    // added to the built-in excludes
    banner?: string;                // replaces the whole top-of-file text
    client?: boolean;
    barrels?: boolean;
    formatter?: 'biome' | 'none' | Formatter;   // default 'biome'
  };
  ```
- **Rationale:** a function-capable file is needed for a computed banner and a custom formatter, and a shared exclude list is a plain import. One root file serves all 16 packages (none sets a flag today). `.mjs` follows `typedoc.mjs` and `svgr.config.mjs` and needs no loader.
- **Alternatives:** a `package.json` field (cannot hold functions); `c12`, `unconfig` or `jiti` (new dependency, loader surface); merging root and package files (extra rules, no current use).

### Decision 6: Format in memory, write once, Biome by stdin
- **Choice:** `formatter` is an overridable option: `'biome'` (default), `'none'`, or a user function (config only) that receives `{ filePath, text, cwd }` and returns the text to write. `biome` runs `node <biome bin> check --stdin-file-path=<abs output path> --linter-enabled=false --write` with the text on stdin and cwd set to the target, and reads stdout. Resolve the bin with `createRequire` anchored at the target so a consumer's own Biome is used. `none` returns the text unchanged. The generator's order stays the existing deterministic sort, and with Biome the final order is still Biome's.
- **Rationale:** closes the "raw file left on disk" defect and makes the formatter swappable without the generator learning any formatter's rules. Stdin mode was verified to return the fixed text on stdout.
- **Alternatives:** keep on-disk `--write` (the defect); Biome Node API (`@biomejs/js-api` is not installed); a generator that merges and sorts like `organizeImports` (duplicates Biome logic and still would not match its natural-order rules).

### Decision 7: The banner comes from config, not from `scripts/license.js`
- **Choice:** `render.ts` emits `['use client' directive if client] + banner + statements`, joined as today. `banner` replaces the whole top-of-file text, license and generated-file notice included. The default is the notice only, exported as `generatedNotice`. The repo's `indexer.config.mjs` sets `banner` to `getFormattedHeader('.ts')` from `scripts/license.js` plus `generatedNotice`, so this repo's output is identical.
- **Rationale:** a published package cannot import a repo-private script, and the year logic (`new Date().getFullYear()` at load) stays in one place. Whoever owns the license text owns the whole banner.
- **Alternatives:** default to the Hypergiant header plus notice (wrong for outside users, a second copy to maintain); always emit the notice and let `banner` add only the license part (the issue asks for a banner in place of the hardcoded header, and a user could not drop the notice); import `scripts/license.js` from the package (breaks outside the repo).

### Decision 8: Dependencies and build
- **Choice:** `dependencies`: `commander ^14.0.0`, `globby ^14.1.0`, `oxc-parser ^0.149.0`. `peerDependencies` (optional): `@biomejs/biome`, with the lowest supported 2.x set after testing. `devDependencies`: `@accelint/typescript-config`, `@accelint/vitest-config`, `@types/node ^24`, `tsdown ^0.18.0`, `typescript`, `vitest ^4.0.15`. tsdown uses explicit entries (`src/main.ts`, `src/index.ts`), `format: 'esm'`, `platform: 'node'`, `banner: getBanner()`. Target public surface: `.` (`defineConfig`, `generatedNotice`, types), the bin, and `./package.json`. The exact `exports` map is settled during implementation. A `typecheck` script covers source and tests, following `ARCHITECTURE.md` section 8.
- **Rationale:** all three versions are already in the lockfile. globby 14 and zx's bundled globby share fast-glob, and the 39-file fixture from the research is the parity test. Explicit entries keep the public API small, unlike the `src/**/*` glob that exports every module of `smeegl`.
- **Alternatives:** keep `zx` for glob (drags zx and the double pnpm start into a published package); `tinyglobby` (new dependency); the repo's usual glob entry (publishes every internal module as a subpath).

### Decision 9: Wiring without touching `turbo.json`
- **Choice:** root devDependency `@accelint/indexer: workspace:*` (like `smeegl`). Each of the 16 `index` scripts becomes `indexer`. Install-time `prepare` builds `dist`, and CI's "Prebuild Bin Executables" step already covers it. Remove root `oxc-parser` only if nothing else at the root imports it (zx stays: `turbo-filter` and `pnpm zx ../../scripts/*.mjs` use it).
- **Rationale:** keeps `index` task cache, outputs and graph unchanged, and keeps the three specs that mention `pnpm index` true. Same bootstrap model as `smeegl` and `constellation-tracker`.
- **Alternatives:** add `dependsOn: ["@accelint/indexer#pre-build"]` to `index` (edits a root config, needs approval, solves `pnpm clean:dist` only); keep `pnpm zx` as the launcher (keeps the double pnpm start).

- **Post-archive amendment (2026-12-15):** the rejected alternative was adopted after review. Turbo had no edge from `index` to the indexer build, so a clean checkout (for example Vercel's `turbo run build --filter='@apps/next...'`) could run `index` before `dist/main.mjs` existed. The root `index` task now has `dependsOn: ["@accelint/indexer#pre-build"]`. A dry run confirmed every package's `index` depends on it, including under that filter. Install-time `prepare` stays as a second line of defense.

### Decision 10: Test strategy
- **Choice:** unit tests for `extract` (one `it.each` row per form in the research Q9 table, plus marker cases: honored, CRLF, trailing space, BOM, uppercase, after a comment), `tree` (Q8 ordering regardless of input order, Q17 specifier table) and `config` (precedence, unknown key, load error). Barrels mode gets its own `extract` table (export list, `b as c`, `export type { }`, `export { x } from`, skipped declarations and `export *`, marker, and the zero-export case from Open Question 5) and a `run()` test over nested `index.ts` files with `--barrels --client`. The four layouts from the public issue are `run()` tests: all `ts`/`tsx` into `src/index.ts`; `**/index.{ts,tsx}` into `src/index.ts` with `--barrels`; `*/index.ts` into `src/components/index.ts`; `*.css.ts`, `types.ts` and similar patterns, minus spec, stories and test files, into `src/vanilla.ts`. Further tests cover a `../` include pattern, a JavaScript output, a custom `banner`, a user `formatter` function and `dedupe` (same origin through a chain, conflicting origins, merged value and type). `run()` tests use real temp directories with `formatter: 'none'` for speed, and cover discovery, include and exclude relative to the output file, output-file exclusion, empty input, every exit-code row, format failure leaving an existing barrel byte-identical, and `--client` not consuming the directory. One Biome-backed smoke test checks wrapping, quote style and merging. Parity against the 16 committed barrels is an acceptance step, not a permanent test.
- **Rationale:** there are no tests for this logic today, and the project test rules prefer real implementations over mocks. A permanent parity test would be tied to repo content and to the year.
- **Alternatives:** mock `fs` and `process.exit` (constellation-tracker style); snapshot the committed barrels in a test.

### Decision 11: Dedupe by export origin, conflicts are errors
- **Choice:** after extraction, each export gets an origin: the file that declares it. For a specifier export with a source (`export { x } from './y'`), the origin comes from following the chain depth-first (relative specifiers only, the same extension and `index` rules as specifiers, a visited set against cycles). A chain that leaves the repo files ends at its specifier string. Per exported name: (a) several entries with the same origin keep the entry closest to the origin and skip the entries that re-export it; (b) different origins exit 1, naming the export and both origins, with no write; (c) one origin exporting both a value and a type of that name becomes one value export, since `export { X }` carries both meanings (verify with tsc at implementation). `export *`, local `export { x }` lists and default exports stay uncollected, so hoisting is unchanged. The marker stays: dedupe removes duplicates and does not hide private exports.
- **Rationale:** this follows the issue thread (depth-first, origin tracking; unique exports with one name are a user error; a re-exporting file skips duplicates). In default mode nothing re-exported is collected, so only (b) and (c) can fire, and research found neither in the 15 generated barrels. Nested curated barrels in barrels mode that re-export one name produce (a). Today tsc rejects such a barrel (TS2300) while tsdown builds it silently.
- **Alternatives:** warn and keep both (leaves the tsc failure); `staticExports` from oxc-parser (hoists aliases, see Decision 2); opt-in dedupe (leaves the known failure on by default).

## Risks / Trade-offs

- [Biome stdin differs from the on-disk run for some package] -> Zero-diff acceptance over all 16 packages. Six packages have a nested `biome.json` (`root: false`) that Biome reads when cwd is the package. Linter is off, so none should matter.
- [globby 14 ignore semantics differ from zx's bundled globby 15] -> Run the research's 39-file fixture through old and new and compare. Directory ignores without `/**` must still exclude nested files.
- [`indexer` bin missing after `pnpm clean:dist`, because `index` does not depend on `pre-build`] -> Same as `smeegl` and `constellation-tracker` today. `pnpm install` or `pnpm run pre-build` restores it. Document in the README. Revisit with a turbo `dependsOn` if it bites.
- [Year rollover] -> Unchanged behavior: the first run in a new year edits one line in each of 15 barrels (verified with a faked clock). This is why `--check` is out of scope.
- [`.ts` config needs native type stripping] -> The repo's own config is `.mjs`. The error names the fix. Confirm the Node version floor at implementation.
- [Retiring `--js` and the positional ignore list] -> Unpublished script, no in-repo callers, git history records no users of either. The README documents `--exclude` as the replacement and `--js` as removed (`output` covers JavaScript file names).
- [Barrels mode has no in-repo oracle] -> The zero-diff check cannot cover it, so fixture tests do, and the README documents the downstream migration (`indexer --barrels --client` from the package directory). Run on a package without curated `index.*` barrels, it rewrites `src/index.ts` as header only today (Open Question 5).
- [Patterns that leave the output directory, such as `../utils/*.ts`] -> Globby must accept them with `cwd = dirname(output)`, and specifiers become `../utils/x`. Verify at implementation, and otherwise reject `../` patterns with an error that names `include`.
- [Dedupe follows re-export chains outside the input set] -> Cost applies to barrels mode only. Files are parsed lazily with a per-run cache, and timing is re-measured on a nested-barrel fixture.
- [A downstream package with a real duplicate now fails instead of building] -> By design, per the thread. The message names both origins. The way out is to `exclude` one file or mark it private.
- [Wider option surface to validate and document] -> One README row per option and one validation test per rule.
- [Six unhonored markers stay surprising] -> Preserved on purpose. Listing them for a follow-up is part of the PR description.
- [New published package, first release] -> Needs `constellation-tracker` validation, `publint` (shebang plus executable `dist/main.mjs`), and the "Initial release" changeset before merge. Nothing is published from this work.

**Performance:** the indexer is not a map-toolkit hot path and no frame budget applies. Target is no regression from the baseline above (root 4.9-5.3 s, per package 0.69-0.74 s) and a likely 0.15-0.2 s drop per package from removing the second pnpm start. Re-measure with `/usr/bin/time -p pnpm index` and `pnpm indexer` on a clean tree. Not yet verified.

**Accessibility and Storybook:** not applicable. No design-toolkit or map-toolkit source or component changes. design-toolkit's only change is its `index` script line.

## Migration Plan

1. Get approval for the gated items and Open Questions 1-8.
2. Scaffold `tooling/indexer` (manifest, tsdown, tsconfig, catalog, README) and port the logic with its tests. Do not wire it yet.
3. Add the root `indexer.config.mjs` and the root devDependency. Run old and new side by side on a clean tree. Outputs must be identical for all 16 packages and for the 39-file fixture.
4. Switch the 16 `index` scripts, delete `scripts/build-index.ts`, and update `ARCHITECTURE.md`, `openspec/config.yaml` and `apps/docs` (check `apps/docs/.index.json` first). Add the changeset.
5. Run the gate in order: `pnpm run build`, `typecheck`, `test`, `lint`, `format`, then `pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`. Confirm `git diff` is empty for every `src/index.ts`. Re-time.

**Rollback:** revert the change. The old script returns from git, and no barrel changes, so there is no data to migrate. Nothing is published as part of this work.

**Illustrations:** see [design-illustrations.md](./design-illustrations.md) for five review views (launch path, write order, file layout, config resolution, dedupe). They illustrate this design and add no requirements.
