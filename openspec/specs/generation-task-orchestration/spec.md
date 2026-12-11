---
related: []
last_touched_by: coordinate-turbo-generation-tasks
last_touched_on: 2026-12-11
---

# generation-task-orchestration Specification

## Purpose

Defines how generated source files in the monorepo (NTDS icon components, SVGR icon components, design tokens and variants) are produced, ordered, cached and verified by the build graph. Contributors and CI rely on one build run to give correct, repeatable output without extra manual steps.

## Requirements

### Requirement: Generation runs before its consumers
A package that derives tracked source files from a source-of-truth directory SHALL have those files generated before its barrel index, license, format, check and build steps run. One `pnpm run build` MUST be enough to reflect a source change in the package's `src` and `dist`.

#### Scenario: New NTDS core icon appears after one build
- **GIVEN** a clean checkout with `packages/ntds/icons/core/zz-test.svg` added
- **WHEN** `pnpm run build` runs once
- **THEN** `src/core/zz-test.tsx` exists
- **AND** `src/core/index.ts` and `src/index.ts` both export `SvgZzTest`
- **AND** `dist/index.js` contains `SvgZzTest`

#### Scenario: New SVGR icon appears after one build
- **GIVEN** `packages/icons/src/svg/zz-test.svg` is added
- **WHEN** `pnpm run build` runs once
- **THEN** `src/icons/zz-test.tsx` exists, `src/icons/index.ts` exports it, and `dist/zz-test.js` exists

#### Scenario: Token change reaches the stylesheet after one build
- **GIVEN** a new color token is added to `packages/design-foundation/src/tokens/semantic.json`
- **WHEN** `pnpm run build` runs once
- **THEN** `src/tokens/themes.css` contains the token
- **AND** `dist/tokens/themes.css` contains it
- **AND** `dist/index.css` imports `dist/theme.css`, which imports the token stylesheet

### Requirement: Generator tools are current and declared
A package that runs a workspace tool as its generator SHALL declare that tool as a dependency. The build graph SHALL build the tool from its current source before the generator runs.

#### Scenario: Stale generator build is replaced
- **GIVEN** `tooling/smeegl/dist` was built from older source than `tooling/smeegl/src`
- **WHEN** `pnpm run build` runs
- **THEN** smeegl is rebuilt from current source before NTDS generation starts
- **AND** `git status` shows no change to `packages/ntds/src/core/*.tsx`

#### Scenario: Install without lifecycle scripts
- **GIVEN** a fresh clone installed with `pnpm install --ignore-scripts`
- **WHEN** `pnpm run build` runs
- **THEN** it completes without `MODULE_NOT_FOUND` for `tooling/smeegl/dist/main.mjs`

### Requirement: A build leaves a clean checkout clean
On a clean checkout, a full `pnpm run build` SHALL NOT modify any tracked file. Generated files MUST be byte-identical regardless of directory read order or machine.

#### Scenario: Cold build on a clean checkout
- **GIVEN** a fresh `git clone` of a commit whose generated files are current, with no `.turbo` cache and no `dist` directories
- **WHEN** `pnpm run build` runs and exits 0
- **THEN** `git status --porcelain` prints nothing
- **AND** `packages/ntds/src/core/index.ts` keeps its committed export order

#### Scenario: Export order does not depend on directory read order
- **GIVEN** icons `zz-b.svg`, `aa-a.svg` and `mm-c.svg` in `packages/ntds/icons/core`
- **WHEN** NTDS generation runs on any platform
- **THEN** the exports in `src/core/index.ts` appear in one fixed order (`aa-a`, `mm-c`, `zz-b`), the same as the committed files

#### Scenario: Immediate second build
- **GIVEN** a clean checkout that has just been built once
- **WHEN** `pnpm run build` runs again
- **THEN** the generation and build tasks of NTDS, icons and design-foundation report a cache hit

### Requirement: Generation cache keys follow real inputs
A generation task's cache key SHALL change when its source assets, generator tool, generator config, license script or formatter config change. It SHALL NOT change when only its own generated outputs change.

#### Scenario: Source asset changes
- **WHEN** one SVG under `packages/ntds/icons/core` is edited
- **THEN** NTDS generation reports a cache miss and rewrites the affected component

#### Scenario: Formatter config changes
- **WHEN** a setting in `tooling/biome-config/formatter.json` is edited
- **THEN** generation tasks of NTDS, icons and design-foundation report a cache miss

#### Scenario: Generated file edited by hand
- **GIVEN** a developer hand-edits `packages/ntds/src/core/air-friend.tsx`
- **WHEN** `pnpm run build` runs
- **THEN** the file returns to its generated content
- **AND** `git diff` for that file is empty

### Requirement: Cross-package reads wait for generation
A task that reads another package's generated files SHALL run after that package's generation task completes.

#### Scenario: design-toolkit formatting reads design-foundation CSS
- **GIVEN** design-toolkit's CSS formatter reads `packages/design-foundation/src/theme.css` and the generated files it imports
- **WHEN** `pnpm run format` runs for both packages
- **THEN** design-foundation generation finishes before design-toolkit's CSS formatting starts
- **AND** the task graph lists design-foundation generation as a dependency of design-toolkit `format`, `format:check` and `check`

### Requirement: Published artifacts remain compatible
Moving generation out of `build` MUST preserve the published runtime symbol surface and every `exports` key for NTDS, icons and design-foundation. Normalizing generated source before tsdown MAY change internal declaration aliases and source-map sources. Icons MAY also change compiled barrel import ordering without changing its exports.

#### Scenario: Build output comparison
- **GIVEN** `dist/**` and `package.json` of each package built from the commit before this change
- **WHEN** the same packages are built from the commit after this change
- **THEN** the `dist/**` file lists and `exports` keys match, including `./spritesheets/*.png` and `./spritesheets/*.json` for NTDS
- **AND** any checksum differences are limited to NTDS declaration alias numbering, icons declaration alias numbering and source maps, and icons `dist/index.js` import order
- **AND** no runtime symbol or export key changes

#### Scenario: Existing icons stay byte-identical
- **WHEN** `packages/icons` is regenerated and rebuilt
- **THEN** `src/icons/radar.tsx`, `src/svg/radar.svg` and `dist/radar.js` are byte-identical to the committed versions

### Requirement: Spritesheet generation is explicit
Generation that needs the external `spreet` binary SHALL NOT run during `pnpm run build`. A separate, documented command SHALL regenerate the NTDS masked spritesheet files and leave them in committed form.

#### Scenario: Build without spreet installed
- **GIVEN** `spreet` is not on `PATH`
- **WHEN** `pnpm run build` runs
- **THEN** it exits 0
- **AND** `packages/ntds/src/spritesheets/masked.json`, `masked.png` and `masked.ts` are unchanged

#### Scenario: Explicit masked regeneration
- **GIVEN** `spreet` is installed and an SVG is added to `packages/ntds/icons/masked`
- **WHEN** the developer runs `pnpm --filter @accelint/ntds run generate:masked`
- **THEN** `masked.json`, `masked.png` and `masked.ts` are rewritten with the new sprite id
- **AND** `masked.ts` carries the license header, and `masked.ts` and `masked.json` match the repository formatting (the license step does not cover `.json` files)

### Requirement: Regeneration commands are documented
Each package with generated outputs SHALL document the command that regenerates them, and the documented commands MUST exist as scripts.

#### Scenario: NTDS docs name the right commands
- **WHEN** a contributor follows the "add new symbols" steps in the NTDS docs
- **THEN** core icons are regenerated by `pnpm build` and masked icons by `generate:masked`
- **AND** no step tells the contributor to run a separate `pnpm index` to finish a core icon

## Related Specs
