# Proposal

## Why

`scripts/build-index.ts` generates the root `src/index.ts` barrel for 16 packages. It is a repo-private zx script with fixed behavior, no tests, and a command line that mis-parses its own arguments:

- zx's minimist `argv` has no declared booleans, so `--client ws` swallows the workspace and prints help, and `--js=false` is truthy.
- The workspace is a repo-root-relative string that is also used as a glob. `./packages/x` writes to `packages/src/index.ts` and fails with ENOENT. `packages/*` overwrites hand-written barrels in hotkey-manager, icons and stream-devtools.
- Biome is hard-wired and runs on the file after it is written. A Biome failure leaves a raw, unformatted `src/index.ts` on disk with exit 1.
- The output path, include and exclude globs, banner (license header), `'use client'` directive and formatter cannot be set from outside the script, so any layout other than `src/**/*` into `src/index.ts` needs a code change.
- Duplicate export names are not detected. tsc rejects such a barrel (TS2300) while tsdown builds it silently.

The repo already ships executable tooling packages (`smeegl`, `constellation-tracker`) and is migrating formatters (Oxfmt on this branch), so the indexer needs to be a tested CLI with explicit configuration rather than a script with a hard-coded Biome step.

**Requirement:** turn the indexer into a configurable CLI. The originating ticket text was withheld from artifact authoring. Scope below is derived from the research findings and must be confirmed at the design review (see `design.md` Open Questions).

## What Changes

- New published tooling package `tooling/indexer` (`@accelint/indexer`) with an `indexer` bin, built with tsdown like `smeegl` and `constellation-tracker`.
- Command line moves from zx/minimist to `commander`, with declared options (`--output`, `--include`, `--exclude`, `--banner`, `--client`, `--barrels`, `--formatter`, `--config`), an optional target directory (default: current directory), and any path form accepted (relative, absolute, trailing slash).
- The target is validated as an existing directory. `output` (default `src/index.ts`) can be any location whose directory exists. `include` and `exclude` take a glob or an array and resolve relative to the output file's directory, so the target string is never interpreted as a glob. Built-in excludes always apply, and the output file never counts as an input.
- An optional `indexer.config.*` file, found by walking up from the target directory, sets every option (`output`, `include`, `exclude`, `banner`, `client`, `barrels`, `formatter`). CLI flags override config, and config overrides defaults. A typed `defineConfig` helper is exported.
- The formatter becomes a seam: built-in `biome` (default, same flags as today) and `none`, or a custom function. Formatting happens in memory and the file is written only after formatting succeeds.
- The banner (license header and generated-file notice) is supplied by config, not imported from `scripts/license.js`. The default is the notice only. The repo's root config sets the full current text with `getFormattedHeader('.ts')`, so generated headers stay identical. Biome stays the default formatter, and the user can pass their own.
- Export extraction, the `// __private-exports` marker rule, ordering and specifier computation are ported unchanged, and the output file replaces the own-index filter. The 16 committed barrels must regenerate with zero `git diff`.
- `--barrels` mode is kept with today's behavior: inputs are the `index.*` files under `src/`, and exports come from their export specifiers (lists and re-exports) instead of inline declarations. No in-repo package uses it, so fixture tests are its oracle. A private downstream monorepo runs a copy of the script with `--barrels --client` today, which is why it stays.
- Dedupe by export origin: one export reached through several re-exports is emitted once, and two different exports with the same name exit 1 naming both origins. The `// __private-exports` marker stays.
- First automated tests for the indexer (extraction, discovery, ordering, exit codes, option parsing, formatter failure).
- The 16 package `index` scripts change from `pnpm zx ../../scripts/build-index.ts packages/<dir>` to `indexer`. Script names (`index`, root `indexer`) are unchanged. `scripts/build-index.ts` is removed.
- **BREAKING (internal only, not a published API):** the script path, the positional ignore list (replaced by `--exclude`) and the `--js` flag are retired. No caller in the tree uses them (see Open Questions in `design.md`). Downstream copies of the script migrate by replacing `<runner> ../../scripts/build-index.ts packages/<dir> --barrels --client` with `indexer --barrels --client` run from the package directory. The README documents this.

## Capabilities

### New Capabilities
- `barrel-generation`: how a package's root `src/index.ts` is derived from its sources. Covers output path, include and exclude resolution, which export forms are hoisted, barrels mode (exports read from `index.*` specifiers), dedupe by origin, the private-exports marker, output-file exclusion, deterministic ordering, specifier shape, banner and directive, and formatted-before-written output.
- `indexer-cli`: how the `indexer` command is invoked and configured. Covers target resolution and validation, option and config-file precedence, formatter selection, exit codes and diagnostics, and distribution as a workspace bin.

### Modified Capabilities
<!-- None. density-variant-type, coordinate-formatting and stepper-composition mention
     `pnpm index` and the generated barrel. Their requirements stay true because the
     script names and the barrel output do not change. -->

## Impact

- **New package:** `@accelint/indexer` in `tooling/indexer` (`private: false`, `owner: default/pathfinder`, `catalog-info.yaml`, README, tests). It must satisfy `constellation-tracker` validation (`repository.url`, `name`, `title`, `description`, `subPath`, `owner`).
- **Packages whose `index` script line changes (manifest only):** bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, websocket, web-worker (`@accelint/worker`).
- **Root:** `package.json` (devDependency `@accelint/indexer: workspace:*`, possible removal of `oxc-parser`), `pnpm-lock.yaml`, deletion of `scripts/build-index.ts`. `turbo.json` is not expected to change.
- **Dependencies:** `commander ^14.0.0`, `globby ^14.1.0` and `oxc-parser ^0.149.0` are already declared in the repo at these ranges. The first two are new to this package, and `oxc-parser` moves from root-only to a package dependency. `@biomejs/biome` becomes an optional peer. No new version enters the lockfile.
- **Downstream:** every package build depends on `index` via turbo (`build` -> `index`, `^index`), and `license`, `check`, `format` and `format:check` depend on it too. Barrel consumers (apps/docs, apps/next, map-toolkit, design-toolkit and others) are unaffected as long as output is byte-identical.
- **Docs:** package README; `apps/docs/content/docs/tooling/` page and `apps/docs/.index.json` entry; `ARCHITECTURE.md` (tooling package count and tree, `pnpm index` wording); `openspec/config.yaml` lines that name `scripts/build-index.ts`.
- **Semver and changeset:** no change to any published artifact of an existing package, so no bump for them. One `minor` "Initial release" changeset for `@accelint/indexer`, following `.changeset/cool-moons-stop.md` for `@accelint/oxfmt-config`.
- **Approval gates (AGENTS.md):** adding a dependency to a new manifest, creating a `tooling/*` package, editing root `package.json`, and deleting a tracked file each need approval before implementation.

### Out of Scope

- Changing which barrels exist or what they export. Honoring the six files whose marker is not honored today (five with the marker on line 13, one with trailing text) would remove published exports and is a separate, semver-gated change.
- Hoisting more export forms (`export { }`, `export *`, `export default`, destructured declarations, namespaces). The geo parser aliases rely on them being skipped.
- A `--check` mode, or a CI gate that compares committed barrels to generator output.
- A named `oxfmt` built-in formatter (a custom function can wrap it).
- Packages with hand-written or stale root files (hotkey-manager, icons, map-toolkit, stream-devtools, design-foundation, postcss-tailwind-css-modules) and `.agents/components.md` guidance that tells readers to hand-edit `src/index.ts`.
- Changing the header year behavior, `turbo.json` tasks, or lefthook configuration.
