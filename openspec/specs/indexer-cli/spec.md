---
related: [barrel-generation]
last_touched_by: configurable-indexer-cli
last_touched_on: 2026-12-14
---

# indexer-cli Specification

## Purpose

Defines how the `indexer` command is invoked and configured: target resolution, option and config-file precedence, formatter selection, exit codes and diagnostics, and how the command is distributed to workspace packages. It is the stable contract that package `index` scripts and downstream monorepos depend on.

## Requirements

### Requirement: Command surface

The `indexer` command SHALL accept one optional positional `[dir]` and the options `--output <path>`, `--include <glob>`, `--exclude <glob>`, `--banner <text>`, `--client`, `--barrels`, `--formatter <name>` and `--config <path>`, plus `--help` and `--version`. Any other option or a second positional SHALL be a usage error.

#### Scenario: Help and version

- **WHEN** `indexer --help` or `indexer --version` is run
- **THEN** usage text or the package version is printed, nothing is written, and the exit code is 0

#### Scenario: Retired options are rejected

- **WHEN** `indexer packages/core --js` or `indexer packages/core "array/concat"` is run
- **THEN** the run prints a usage error, writes nothing, and exits 1

#### Scenario: Unknown flag

- **WHEN** `indexer --unknown-flag` is run
- **THEN** the run exits 1 with a message naming `--unknown-flag`

### Requirement: Boolean flags take no value

`--client` and `--barrels` SHALL be switches. The token after one SHALL NOT be consumed as its value, and a `--flag=value` form SHALL be a usage error.

#### Scenario: Flag before the directory

- **WHEN** `indexer --client packages/ntds` is run
- **THEN** client mode is on and `packages/ntds` is the target directory

#### Scenario: Explicit false is not accepted

- **WHEN** `indexer --client=false` is run
- **THEN** the run exits 1 with a usage error and client mode is not enabled

### Requirement: Target directory accepts any path form

`[dir]` SHALL default to the current directory and SHALL resolve against it. Relative, absolute, `./`-prefixed, `../`-prefixed and trailing-slash forms SHALL all work and SHALL give the same result for the same directory. The run SHALL NOT depend on where the command is started.

#### Scenario: Equivalent forms

- **GIVEN** the repository checkout at `/work/standard-toolkit`
- **WHEN** `indexer packages/geo`, `indexer ./packages/geo/`, `indexer /work/standard-toolkit/packages/geo` and `cd packages/geo && indexer` are run
- **THEN** each writes the same `packages/geo/src/index.ts`

#### Scenario: Started outside the repository

- **GIVEN** the current directory is `/tmp`
- **WHEN** `indexer /work/standard-toolkit/packages/math` is run
- **THEN** `packages/math/src/index.ts` is generated and nothing is written under `/tmp`

### Requirement: Target must be an existing directory and is never a glob

`[dir]` SHALL be treated as a literal path, never as a pattern. If it does not exist or is not a directory, the run SHALL exit 1 with a message naming the path and SHALL write nothing.

#### Scenario: Glob-looking target

- **WHEN** `indexer "packages/*"` is run and no directory is literally named `*`
- **THEN** the run exits 1 naming `packages/*`, and no package barrel is created or overwritten

#### Scenario: Target is a file

- **WHEN** `indexer packages/core/package.json` is run
- **THEN** the run exits 1 stating the target is not a directory

### Requirement: Output directory must exist

The directory of the resolved output file SHALL already exist. If it does not, the run SHALL exit 1 with a message naming `output` and SHALL NOT create directories.

#### Scenario: Missing output directory

- **WHEN** `indexer packages/core --output generated/index.ts` is run and `packages/core/generated` does not exist
- **THEN** the run exits 1 naming the `output` option and creates nothing

### Requirement: Config file discovery

The command SHALL look for `indexer.config.mjs`, `indexer.config.js`, `indexer.config.mts` and `indexer.config.ts`, in that order of precedence, in the target directory and then in each parent up to the filesystem root. The first file found SHALL be used alone, and files SHALL NOT be merged. Finding no file SHALL NOT be an error.

#### Scenario: Root config serves every package

- **GIVEN** `indexer.config.mjs` at the repository root and none in `packages/temporal`
- **WHEN** `indexer` runs in `packages/temporal`
- **THEN** the root config's options apply

#### Scenario: Nearest config wins without merging

- **GIVEN** the root config sets `exclude: ["fixtures/**"]` and `packages/core/indexer.config.mjs` sets `client: true` only
- **WHEN** `indexer` runs in `packages/core`
- **THEN** `client` is on and the root config's `exclude` is not applied

#### Scenario: No config

- **GIVEN** no config file in any parent directory
- **WHEN** `indexer` runs
- **THEN** the defaults apply and the run does not fail for lack of a config

### Requirement: Explicit config path

`--config <path>` SHALL load exactly that file, resolved against the current directory, and SHALL skip discovery. A path that does not exist SHALL exit 1 naming it. This is how one package writes several outputs, one config file each.

#### Scenario: Second output with its own config

- **GIVEN** `indexer.config.mjs` for `src/index.ts` and `vanilla.config.mjs` with `output: 'src/vanilla.ts'`
- **WHEN** `indexer --config vanilla.config.mjs` is run
- **THEN** only `src/vanilla.ts` is generated and `indexer.config.mjs` is not read

#### Scenario: Missing config path

- **WHEN** `indexer --config nope.mjs` is run
- **THEN** the run exits 1 naming `nope.mjs`

### Requirement: Config shape is validated

A config file SHALL default-export an object. Its allowed keys are `output`, `include`, `exclude`, `banner`, `client`, `barrels` and `formatter`. An unknown key, a value of the wrong type, or a file that fails to load SHALL exit 1 with a message naming the file and the key, and SHALL write nothing.

#### Scenario: Unknown key

- **GIVEN** a config containing `header: '// license'`
- **WHEN** the indexer runs
- **THEN** it exits 1 naming the config file and the key `header`

#### Scenario: Wrong type

- **GIVEN** a config containing `client: 'yes'`
- **WHEN** the indexer runs
- **THEN** it exits 1 naming `client` and the expected type

#### Scenario: TypeScript config without native type stripping

- **GIVEN** `indexer.config.ts` and a Node.js version that cannot load `.ts` files
- **WHEN** the indexer runs
- **THEN** it exits 1 with a message that suggests renaming the file to `indexer.config.mjs`

### Requirement: Precedence is flags, then config, then defaults

For each option the value SHALL come from the command line if given, else from the config file, else from the default. List options (`include`, `exclude`) given on the command line SHALL replace the config list instead of extending it. Built-in excludes SHALL still apply.

#### Scenario: Flag overrides config

- **GIVEN** a config with `output: 'src/index.ts'`
- **WHEN** `indexer --output src/public.ts` is run
- **THEN** `src/public.ts` is written and `src/index.ts` is not touched

#### Scenario: Repeated flag replaces config list

- **GIVEN** a config with `exclude: ["legacy/**"]`
- **WHEN** `indexer --exclude "a/**" --exclude "b/**"` is run
- **THEN** only `a/**`, `b/**` and the built-in excludes apply

### Requirement: Formatter selection

`formatter` SHALL be `biome` by default, `none`, or, from a config file only, a function that receives `{ filePath, text, cwd }` and returns the text to write, synchronously or as a promise. `--formatter` SHALL accept only the built-in names `biome` and `none`.

#### Scenario: No formatter

- **WHEN** `indexer --formatter none` is run
- **THEN** the file contains the generator's text unchanged

#### Scenario: Function formatter

- **GIVEN** a config whose `formatter` returns `text.toUpperCase()`
- **WHEN** the indexer runs
- **THEN** the output file contains the returned text, and the function received the absolute output path as `filePath`

#### Scenario: Unknown formatter name

- **WHEN** `indexer --formatter prettier` is run
- **THEN** the run exits 1 listing `biome` and `none` as the accepted names

### Requirement: Biome formatting uses the project's own Biome

The `biome` formatter SHALL use the Biome installed for the target directory and the Biome configuration that applies to the output file, with linting disabled. If Biome cannot be found or fails, the run SHALL exit 1 with a message that names `@biomejs/biome` and mentions the `none` option, and SHALL leave the output file unchanged.

#### Scenario: Project settings apply

- **GIVEN** a project Biome config with single quotes and semicolons
- **WHEN** the indexer runs with the default formatter
- **THEN** the output uses single quotes and semicolons

#### Scenario: Biome not installed

- **GIVEN** no `@biomejs/biome` resolvable from the target directory
- **WHEN** the indexer runs with the default formatter
- **THEN** it exits 1 naming `@biomejs/biome` and `src/index.ts` is unchanged

### Requirement: Success and empty input exit 0

The command SHALL exit 0 after writing the output, after `--help` or `--version`, and when no inputs remain after exclusions. The empty-input case SHALL print one notice, identical whether the glob was empty or matched only the output file, and SHALL NOT write.

#### Scenario: Stub package under turbo

- **GIVEN** `packages/websocket` whose only source file is `src/index.ts`
- **WHEN** `indexer` runs there as part of `turbo run index`
- **THEN** one notice is printed, the exit code is 0 and the other packages' tasks are not cancelled

#### Scenario: Empty glob

- **GIVEN** `include` matching no files
- **WHEN** the indexer runs
- **THEN** the same notice is printed and the exit code is 0

### Requirement: Failures exit 1 and name their cause

Usage errors, a bad target or output directory, config load or shape errors, source parse errors, formatter failures, conflicting exports and write failures SHALL each exit 1 and print one diagnostic to standard error. The diagnostic SHALL name the option, file or export at fault. A failed run SHALL NOT leave a partial or unformatted output file.

#### Scenario: Parse error

- **GIVEN** `packages/dataset/src/a.ts` has a syntax error
- **WHEN** `indexer` runs in `packages/dataset`
- **THEN** it exits 1 with a message that names `src/a.ts` and the first parser message

#### Scenario: Read-only output

- **GIVEN** `src/index.ts` is not writable
- **WHEN** the indexer runs
- **THEN** it exits 1 with the system error, and the file still holds its previous content

#### Scenario: Failure under turbo

- **GIVEN** `turbo run index` and one package that exits 1
- **WHEN** the run completes
- **THEN** turbo reports that package's `index` task as failed

### Requirement: Distributed as the `indexer` bin of a published package

The tooling package `@accelint/indexer` SHALL expose an `indexer` bin whose built file is executable and starts with a `#!/usr/bin/env node` shebang. It SHALL be public, owned by `default/pathfinder`, and pass the repository's package validation (`constellation-tracker` and `publint`).

#### Scenario: Workspace package runs the bin

- **GIVEN** the repository root declares `@accelint/indexer` as `workspace:*` and `pnpm install` has run
- **WHEN** a package script `"index": "indexer"` is run with `pnpm index`
- **THEN** the bin starts without the package declaring the dependency itself

#### Scenario: Root script name wins over the bin

- **GIVEN** the root script `indexer` is `pnpm turbo run index`
- **WHEN** `pnpm indexer` is run at the repository root
- **THEN** turbo's `index` task runs for every package that defines one

#### Scenario: Fresh clone

- **WHEN** `pnpm install` finishes on a fresh clone
- **THEN** the `dist` of the bin exists, because installation builds it as it does for `smeegl` and `constellation-tracker`

### Requirement: Public API is limited to the configuration helpers

Apart from the bin, `@accelint/indexer` SHALL export only `defineConfig`, `generatedNotice` and the configuration types. `defineConfig` SHALL return its argument unchanged and give a config file typed completion. `generatedNotice` SHALL be the default banner text.

#### Scenario: Typed config file

- **GIVEN** a config that imports `defineConfig` from `@accelint/indexer` and misspells `exclude` as `exlude`
- **WHEN** it is type-checked
- **THEN** the type checker reports the unknown property

#### Scenario: Compose the notice into a banner

- **GIVEN** a config with `banner: licenseHeader + '\n\n' + generatedNotice`
- **WHEN** the indexer runs
- **THEN** the file starts with the license header followed by the generated-file notice

#### Scenario: Internals are not importable

- **WHEN** a consumer imports a deep path such as `@accelint/indexer/dist/extract.js`
- **THEN** package exports reject the import

### Requirement: Repository packages call the bin with no flags

Each of the 16 packages that define an `index` script (bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, websocket, web-worker) SHALL run `indexer` with no arguments from its own directory. Script names and turbo task settings SHALL NOT change. The repository root SHALL provide `indexer.config.mjs` whose `banner` is the license header followed by the generated-file notice.

#### Scenario: Package script

- **WHEN** `pnpm index` runs in `packages/core`
- **THEN** the command executed is `indexer`, the root config is found by walking up, and `packages/core/src/index.ts` is regenerated

#### Scenario: Turbo graph is unchanged

- **WHEN** `turbo run build --dry=json` is compared before and after this change
- **THEN** the `index` task still has `cache: false`, `outputs: ["src/index.ts"]` and no `dependsOn`, and `build`, `license`, `check`, `format` and `format:check` still depend on it as before

#### Scenario: Old script removed

- **WHEN** this change is complete
- **THEN** `scripts/build-index.ts` no longer exists and no manifest refers to it

## Related Specs

- [barrel-generation](../barrel-generation/spec.md) - Defines how a package's root barrel file (by default `src/index.ts`) is derived from its source files.
