Snapshot: 2026-12-11T15:48:17Z @ f91bbbe3

# Research Findings

# Research findings: coordinate-turbo-generation-tasks

Snapshot: HEAD f91bbbe3 on main. The only working-tree change at the end of research was the untracked `openspec/changes/coordinate-turbo-generation-tasks/`.

## Method and environment

- Facts come from reading files, from `turbo --dry=json`, and from experiments run only in throwaway copies under /tmp (a local `git clone` and a COW copy of the working tree). The copies have since been deleted.
- Experiment environment: macOS, Node 24.22.2, pnpm 12.21.0, turbo 2.11.5. Installs were offline from the local pnpm store with `CI=true PUPPETEER_SKIP_DOWNLOAD=1`.
- `spreet` is not installed on this machine, and no CI workflow installs it, so the spreet-missing runs match CI.
- Linux/CI was not run. Where a result might differ on Linux, it is marked.
- Q14-16, 21, 23-30, 34, 38-43, 46, 48, 49 were researched by sub-agents (cited to files and docs). I re-checked several of their claims. Q1-13, 17-20, 22, 31-33, 35-37, 44, 45, 47 are my own.
- `sem impact` was run on `getBanner`, `mergeSvgIntoReactTemplate`, `buildReactFiles`, `buildSpritesheet`, `generateSprites`, `generateConstantsFile` and `makeTempDirectory`.
  - `getBanner` (scripts/license.js:55-57) depends only on `getFormattedHeader`. `sem` reports no dependents, although grep shows all 24 `tsdown.config.ts` files import it. `sem` does not link config-file imports.
  - The smeegl entities form a chain: `mergeSvgIntoReactTemplate` -> `buildReactFiles` -> `handleAction` (main.ts:99) and `smeegl` (lib.ts:23). `generateSprites` and `generateConstantsFile` -> `buildSpritesheet` -> `handleAction` and `smeegl`. `makeTempDirectory` -> `handleAction` and `smeegl`.
  - `sem` resolves some names across packages. It reports `logMsg` as constellation-tracker's and `writeFile` as design-foundation's.

## Specs of record

`openspec/specs/INDEX.md` has 21 capabilities. None covers Turbo, generation tasks, smeegl or spreet. The related ones are below.

**land-defense-icons** (`openspec/specs/land-defense-icons/spec.md`, last touched by add-land-defense-icons-batch-2) governs `@accelint/icons`.
- Requirement: the package publishes exactly 25 land/defense icons, 266 in total.
  - Scenario "Every new icon is complete across all package layers": each icon needs `src/svg/x.svg`, `src/icons/x.tsx`, a root export, an `exports["./x"]` key, and `dist/x.js` and `dist/x.d.ts`. Counting each layer MUST give 266.
  - Scenario "Missing type declaration is treated as a failure": a passing `publint` MUST NOT be accepted as proof that every `.d.ts` exists.
- Requirement: radar and mobile-radar coexist.
  - Existing `src/svg/radar.svg`, `src/icons/radar.tsx` and `dist/radar.js` MUST be byte-identical after regeneration and rebuild.
- Requirement: icon names keep the artifact ids.
- Requirement: icons follow the rendering contract (`viewBox="0 0 24 24"`, `currentColor`, optional `title`/`titleId`).
- Requirement: geometry matches the artifact (3-decimal rounding by the pipeline).
- Requirement "Existing icons and package surface are unchanged":
  - Scenario "Regeneration leaves existing generated files byte-identical": `git diff --stat` MUST show no modified existing icon `.svg` or `.tsx`. The only diffs are the new files, added lines in `src/icons/index.ts`, and added keys in `package.json` `exports`.
  - Scenario "Export map changes are additions only": new keys MUST appear in code-point order, with `./package.json` last.
  - Scenario "Version bump is minor".
- Requirement: COP 32px variants are not published.
- Requirement: the Storybook catalog lists the new icons (20 `map dynamic`, 5 `map static`). The design-toolkit build output MUST NOT change.

**Other specs.**
- `docs-content-structure` and `api-doc-generation` name smeegl only in a list of tooling doc pages.
- `coordinate-formatting` and `density-variant-type` mention the generated barrel via `pnpm index`.

## Root Turbo configuration

**1. Tasks in `/turbo.json`.** Top-level keys are `$schema`, `ui: "tui"`, `agentGuidance: false` and `tasks`. No task declares `inputs`. Tasks with no `cache` key use the default (cached).

| Task | dependsOn | outputs | cache |
|---|---|---|---|
| index | none | src/index.ts | false |
| pre-build | none | dist/**, build/** | default |
| build | index, ^index, ^build | dist/**, build/**, .next/**, !.next/cache/** | default |
| check | license | none | false |
| dev | ^build | none | false (persistent) |
| preview | ^build | none | false (persistent) |
| test | ^build | coverage/** | default |
| constellation-tracker | ^constellation-tracker | none | false |
| typecheck | ^build | none | default |
| lint | none | none | default |
| lint:package | none | none | default |
| license | index | none | false |
| format | license | none | false |
| format:check | license | none | false |
| context | index | none | default |
| bench | ^build | none | default |

**2. Other Turbo files and keys.**
- `find` shows `/turbo.json` is the only `turbo.json` in the repo.
- It uses no `extends`, `globalDependencies`, `globalEnv`, `futureFlags` or `envMode`, and has no `//#` tasks.
- Pinned version: root devDependency `"turbo": "^2.11.5"`. Installed and `pnpm turbo --version` is 2.11.5.
- `$schema` is `https://v2-11-5.turborepo.dev/schema.json`.
- Dry output reports `envMode: "strict"`.

**3. Root scripts.**
- These call `pnpm turbo run <task>`: bench, build, check, context, dev, format, format:check, license, lint, lint:package, pre-build, preview, test, typecheck.
  - `indexer` runs task `index`. There is no root `index` script.
  - `constellation-tracker` runs `constellation-tracker -- --regenerate`.
  - `build:design-toolkit` and `build:map-toolkit` add `--filter=@accelint/design-toolkit` / `--filter=@accelint/map-toolkit`.
  - `dev:filter` and `preview:filter` run `pnpm turbo-filter dev|preview` (the @accelint/turbo-filter bin).
- These do not use Turbo:
  - `lint:fs` runs `pnpm ls-lint`.
  - `lint:deps` runs `pnpm syncpack lint`.
  - `lint:rac` runs `pnpm zx scripts/rac-deps.ts`.
  - `typecheck:scripts` runs `pnpm tsc --noEmit -p scripts`.
  - `format:deps` runs `pnpm syncpack format`.
  - `audit:docblocks` runs `pnpm zx scripts/audit-docblocks.mjs`.
- `changeset:release` is `pnpm run build && pnpm changeset publish`.
- `changeset:version` is `pnpm changeset version && pnpm run constellation-tracker`.

**4. `pnpm turbo run build --filter=@accelint/ntds --dry=json`** (exit 0, no tracked change). `packages` is `["@accelint/ntds"]`. `globalCacheInputs.files` contains only `.gitattributes`, and `engines` is node >=24, pnpm >=12. Every task shows `cache: {local:false, remote:false, status:"MISS"}`.

| taskId | command | dependencies | input files | hash |
|---|---|---|---|---|
| @accelint/biome-config#index | `<NONEXISTENT>` | none | 7 | 8986d808209bdd35 |
| @accelint/biome-config#build | `<NONEXISTENT>` | biome-config#index | 7 | dba4b63fd7c2ee5e |
| @accelint/typescript-config#index | `<NONEXISTENT>` | none | 12 | 5b52ab4cf592bc1c |
| @accelint/typescript-config#build | `<NONEXISTENT>` | typescript-config#index | 12 | 91e16c04146bfb46 |
| @accelint/ntds#index | `pnpm zx ../../scripts/build-index.ts packages/ntds` | none | 174 | f40f539d7a178cd6 |
| @accelint/ntds#build | `pnpm run build:icons:color && pnpm run build:icons:masked && pnpm run license && pnpm run format && pnpm tsdown` | biome-config#build, biome-config#index, ntds#index, typescript-config#build, typescript-config#index | 174 | 01a543a935d1e356 |

- No task refers to `@accelint/smeegl`.
- `ntds#build` has resolved `dependsOn ["^build","^index","index"]`.
- Its 174 inputs are all inside `packages/ntds`: `icons/**` (110), `src/**` (53), and package-root files. The `src/**` files include the generated `src/core/*`, `src/index.ts` and `src/spritesheets/masked.*`.
- No input lies outside the package directory.

**5. Scripts by package.** There are 33 workspace packages: 2 apps, 22 packages and 9 tooling.

| Script | Packages defining it | Command |
|---|---|---|
| `index` | 16: bus, constants, converters, core, dataset, design-toolkit, formatters, geo, logger, math, ntds, predicates, stream, temporal, web-worker, websocket | `pnpm zx ../../scripts/build-index.ts packages/<x>` |
| `license` | 32 (all except apps/docs) | `pnpm zx ../../scripts/license.mjs` |
| `format`, `format:check`, `check` | all 33 | see Q35 |
| `build` | 24: apps/docs (`next build`), apps/next (`NODE_ENV=production next build`), 22 packages | most packages run `pnpm tsdown` |
| `pre-build` | tooling/smeegl, tooling/constellation-tracker | `pnpm tsdown` |
| `prepare` | same two | `pnpm run pre-build` |
| `generate` | design-foundation | `pnpm gen:tokens && pnpm gen:variants && pnpm run license && pnpm run format` |
| `postinstall` | apps/docs | `fumadocs-mdx` |

- Packages with their own `build`: design-foundation (`pnpm generate && pnpm tsdown`), icons (`pnpm generate:icons && pnpm tsdown && pnpm run license && pnpm run check --linter-enabled=false`), ntds (the chain above).
- No tooling package has `build` or `index`. icons, design-foundation, hotkey-manager, map-toolkit, postcss-tailwind-css-modules and stream-devtools have no `index`.
- Root `turbo.json` dependencies:
  - `index`: none.
  - `license`: `index` (same package).
  - `check`: `license`.
  - `format`: `license`.
  - `format:check`: `license`.
  - A package without an `index` script gets a `<NONEXISTENT>` index node in dry output.

**6. `cache: false` and commit 3318f8df.**
- Eight tasks have `cache: false`: index, check, dev, preview, constellation-tracker, license, format, format:check.
- Commit 3318f8df (2026-12-03, PR #1119) changed only `turbo.json`. It changed `"constellation-tracker": {"cache": false}` to `{"cache": false, "dependsOn": ["^constellation-tracker"]}`.
- Message: "Tracker tasks ran in parallel and read dependencies' catalog-info.yaml files while they were being rewritten, which could fail the release version step." No changeset was added.

## smeegl

**7. package.json, tsdown, dist.**
- `bin`: `{"smeegl": "./dist/main.mjs"}`.
- Scripts: `pre-build` is `pnpm tsdown` and `prepare` is `pnpm run pre-build`. There is no `build` or `index` script.
- `exports` has 18 subpaths (`./build-react-files`, `./build-spritesheet`, `./lib`, `./log-messages`, `./main`, `./utils/*` (11), `./validate-input`) plus `./package.json`, all pointing at `./dist/*.mjs`.
- `files`: `./dist/**`, `./catalog-info.yaml`, `./CHANGELOG.md`, `./package.json`, `./README.md`.
- `tsdown.config.ts`:
  - entry `src/**/*.{ts,tsx}` minus d/stories/test/bench files and `__fixtures__`.
  - `clean: true`, `dts: true`, `format: 'esm'`, `sourcemap: true`, `unbundle: true`, `platform: 'node'`, `exports: true`.
  - banner from `getBanner()`.
- Observed output after `pnpm install`: `dist/` has 53 files (18 `.mjs`, 18 `.d.mts`, 17 `.map`). `main.mjs` is executable. `package.json` was unchanged afterwards.

**8. Sources that determine output.** Everything is inlined in source. No template file is read at run time (the only file reads are the input SVGs).
- React component template, replacements and fill color `#FF69B4`: `src/utils/merge-svg-into-react-template.ts`.
  - It replaces `__REPLACE_WITH_COMPONENT_NAME__` and `__REPLACE_WITH_SVG_CONTENT__`.
  - It camel-cases `fill-rule`, `clip-rule`, `clip-path`, `stroke-width`, `stroke-dasharray` and `fill-opacity`.
  - It turns `fill="#…"` into `fill={fillColor}`.
  - It injects `aria-labelledby`, `{...props}` and the `<title>` element after `xmlns="http://www.w3.org/2000/svg">`.
- File and component naming: `src/build-react-files.ts` (`${parentDirName}-${name}.tsx`, component `Svg${pascalCase(...)}`) and `src/utils/pascal-case.ts` (radashi `camel`).
- Barrel format `export { X } from './x';` is inlined in `build-react-files.ts`.
- Spritesheet names and IDs: `src/utils/copy-sprites-to-temp-directory.ts` (lowercased path relative to the common base, `/` and spaces to `-`, CRC32 via crc32-universal for `--crc DEC|HEX`) and `src/utils/find-common-base-path.ts`.
- spreet flags: `src/utils/generate-sprites.ts`.
- Constants file: `src/utils/generate-constants-file.ts`. It has an inline header, `export const NAME = 'id'` lines, and a sort by `a.toLowerCase().localeCompare(b.toLowerCase())` with no locale argument.
- PNG and JSON bytes come from the external `spreet` binary.

**9. Outputs and behavior.**
- `--target REACT`:
  - It writes `<out>/<name>.tsx` for each SVG and overwrites `<out>/index.ts`, with lines in discovery order.
  - It deletes nothing. Observed: a stray `orphan.tsx` stayed on disk and was absent from the regenerated `index.ts`.
  - An empty input directory still writes a 0-byte `index.ts`, with exit 0.
- `--target SPRITESHEET`:
  - spreet writes `<out>.png` and `<out>.json`, and smeegl writes `<out>.ts`.
  - The output directory is created if absent. Nothing is deleted.
  - The `.ts` is written only after spreet succeeds.
- Temp directories: `makeTempDirectory()` runs for both targets. It makes `os.tmpdir()/smeegl-XXXXXX` and copies the SVGs into it as `<crc>.svg`.
  - Observed with `TMPDIR` pointing at a fresh directory: a successful REACT run leaves its temp dir behind.
  - A SPRITESHEET run with spreet missing cleans it up.
  - A SPRITESHEET run on an empty input leaves it behind, because `findSprites` returns `tmp: null`.
- Machine- and run-variance:
  - Raw REACT output has no timestamps or absolute paths (grep found none). Two runs were byte-identical.
  - The license year comes from `new Date().getFullYear()` and is added later by `license`.
  - Index line order comes from `fs.readdirSync(..., {recursive:true})`. On macOS it lists top-level files first, then subdirectory contents. I did not verify the order on Linux.
  - The `localeCompare` sort uses the runtime default locale.
  - Tracked `masked.json` and `masked.ts` contain only CRC ids, positions and sizes. No paths or dates appear.
  - Spritesheet bytes were not regenerated because spreet is absent.

**10. Failure reporting.**
- Only `src/validate-input.ts` calls `process.exit` (all `exit(1)`, lines 23/41/48/54). Cases: both glob and `--in`, glob starting with `~/`, `--in` directory missing, and neither given. No code sets `process.exitCode`.
- Observed exit codes:

| Case | Exit | Behavior |
|---|---|---|
| spreet missing (`--spreet` default or bad path) | 0 | `✖ Command failed: spreet ... /bin/sh: spreet: command not found`, temp dir cleaned, no output written |
| empty input, SPRITESHEET | 0 | "No sprites found", then "Temp directory is falsy" |
| empty input, REACT | 0 | writes empty `index.ts` |
| `TMPDIR` unusable | 1 | `mkdtemp` rejects, unhandled rejection (async action under `program.parse()`) |
| `--in` missing or no args | 1 | via `validateInput` |

- Temp-dir cleanup failure (`cleanUpTempDirectory`) is logged and returns an Err that only prints `spinner.fail`. By code reading, this exits 0.
- In `ntds` builds, `build:icons:masked` exits 0 without spreet, so `build` continues to license, format and tsdown.

**11. spreet.**
- It is invoked through `exec` as a shell string: `${cmd} --minify-index-file --retina --recursive --unique <tmp> <output>`. `cmd` defaults to `spreet` (PATH lookup) and can be set with `--spreet <path>`.
- smeegl README:7-29 lists `brew install flother/taps/spreet` or `cargo install spreet`, and says to use `--spreet` for a stand-alone binary.
- Nothing in the repo pins, installs or checks a version. No workflow installs it (grep of .github, scripts, root configs found nothing; no Dockerfile or devcontainer). `cargo` exists on this machine but `spreet` does not.
- Upstream (flother/spreet README and CHANGELOG):
  - The README says nothing about determinism, ordering or packing. License is MIT.
  - Releases: v0.14.0 (2026-10-25), v0.13.1 (2025-12-24), v0.12.1 (2025-07-25).
  - v0.10.0 notes: the oxipng update "improves compression ... but the PNGs won't be byte-to-byte compatible with spritesheets output by earlier versions".
  - v0.14.0: PNG encoding always uses the "None" filter; resvg 0.43 to 0.49; oxipng 9 to 10; minimum Rust 1.88.0.
  - Unreleased: `--unique` now compares pixel data directly.
- `EPISTEMIC-MAP.md` EM-344 and the tracked `masked.json` (63 ids mapped to 47 distinct atlas cells) record that identical SVGs are deduplicated.

**12. References to smeegl.**
- Declared as a dependency, `devDependencies` `workspace:*`: root `package.json:10` and `packages/map-toolkit/package.json:21`. The lockfile importers `.` and `packages/map-toolkit` agree.
- Used but NOT declared: `packages/ntds/package.json:108-109` (`pnpm exec smeegl ...`). The ntds importer has no smeegl entry.
- map-toolkit script `build:icons` (:233) runs `smeegl --in '.storybook/icons' --out 'src/deckgl/shapes/__fixtures__/atlas'`.
- Mentions only:
  - `.vscode/settings.json:54-55` (spell-check words `smeegl`, `spreet`).
  - `apps/docs/content/docs/tooling/smeegl/*` (7 files incl. meta.json) and `apps/docs/content/docs/packages/ntds/{index,masked}.mdx`.
  - Root `ARCHITECTURE.md`, `JARGON.md`, `packages/ntds/ARCHITECTURE.md`.
  - `apps/docs/.index.json`, `tooling/smeegl/{README.md, typedoc.mjs, catalog-info.yaml}`.
  - `packages/map-toolkit/catalog-info.yaml`, the generated `atlas.ts` header, and a comment in `display-shape-layer.stories.tsx`.

**13. How `pnpm exec smeegl` finds the bin in packages/ntds.**
- `packages/ntds/node_modules/.bin` holds only tsc, tsdown and tsserver. smeegl is found at the root `node_modules/.bin/smeegl`.
- Observed: `pnpm exec` PATH starts with `<pkg>/node_modules/.bin`, then `<workspace root>/node_modules/.bin`, then the system PATH.
- The root shim exists because the root devDependency `@accelint/smeegl: workspace:*` links the bin. `linkWorkspacePackages: false` does not affect this, since the `workspace:` protocol is used.
- Fresh offline install (`CI=true`):
  - `tooling/smeegl prepare` ran `pnpm tsdown` and produced `dist/main.mjs`. `tooling/constellation-tracker prepare` did the same.
  - Shims exist in root `node_modules/.bin/smeegl` and `packages/map-toolkit/node_modules/.bin/smeegl`.
- Fresh install with `--ignore-scripts`:
  - The root shim exists but `tooling/smeegl/dist` does not.
  - `pnpm run build:icons:color` in ntds fails with `Error: Cannot find module '.../tooling/smeegl/dist/main.mjs'`, `MODULE_NOT_FOUND`, exit 1.

## Install lifecycle, pre-build and CI

**14. Lifecycle scripts.**
- pnpm 12.21.0 (package.json:35). Docs: install runs `preinstall`, `install`, `postinstall`, `preprepare`, `prepare` and `postprepare` for each workspace project.
- Defined in the workspace: `apps/docs` `postinstall: fumadocs-mdx`; `tooling/smeegl` and `tooling/constellation-tracker` `prepare: pnpm run pre-build`. The root defines none.
- `allowBuilds` (pnpm-workspace.yaml:19-25) is `@parcel/watcher`, `esbuild`, `lefthook`, `puppeteer`, `sharp` and `sleep`, all `true`.
  - Observed install output also showed the lefthook and puppeteer postinstalls. lefthook's postinstall exits early when `CI` is set without `LEFTHOOK`.
- `enablePrePostScripts: true`: pnpm runs `pre<x>` and `post<x>` around `pnpm run <x>`.
  - The workspace has no matching pair. Its `pre*` and `post*` keys are `pre-build`, `preview`, `preview:filter`, `preview:docs`, `prepare` and `postinstall`, and none has a base script (`-build`, `view`, `pare`) to pair with.
  - So the setting currently triggers no extra scripts.
- Root `ARCHITECTURE.md:198` says "pnpm 10.25", which differs from `packageManager`.

**15. Workflows** (11 files in `.github/workflows`).
- Installs and builds: ci.yml, release-beta.yml, publish-experimental.yml, visual-regression.yml, visual-regression-update.yml, memlab.yml and coverage-comment.yml (two jobs).
- release.yml installs and builds only inside the publish script.
- copilot-setup-steps, security and experimental-age-tracker neither install nor build.
- `ci.yml`: checkout (fetch-depth 2), `actions/cache` on `.turbo`, `pnpm/setup@v3`, then:
  1. `pnpm install` (comment "note this runs pre-build"),
  2. `pnpm run pre-build`,
  3. `pnpm run build`,
  4. `pnpm run typecheck`,
  5. `pnpm run format:check`,
  6. `pnpm run lint`,
  7. `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`,
  8. `pnpm run test`.
- `pnpm run pre-build` appears only in ci.yml. Other workflows go from `pnpm install` straight to `pnpm run build`.
- `release.yml`: install, then `.npmrc` creation, then `changesets/action@v2` with `publish-script: pnpm run changeset:release` (which runs the build) and `version-script: pnpm run changeset:version`.
- `.turbo` cache:
  - path `.turbo`, key `${{ runner.os }}-turbo-${{ github.sha }}`, restore-keys `${{ runner.os }}-turbo-`.
  - visual-regression, memlab and visual-regression-update add their own key prefixes (`...-turbo-visual-`, `-memlab-`, `-visual-update-`).
  - coverage-comment.yml has no `.turbo` cache.
- No Turbo remote cache. grep found no `TURBO_TOKEN`, `TURBO_TEAM` or `TURBO_API`. The only `TURBO_` variable is `TURBO_TELEMETRY_DISABLED: 1`.

**16. Formatting check.**
- `ci.yml:48-49` runs `pnpm run format:check` with no `continue-on-error` or `|| true`.
- Expansion: `turbo run format:check` -> `license` -> `index`. Both predecessors write files, as noted in the Q34 and Q17 entries.
- Per-package `format:check`:
  - 30 packages run `pnpm biome format . --verbose`; eslint-config adds `--no-errors-on-unmatched`.
  - design-foundation and design-toolkit run `pnpm format:biome:check && pnpm format:css:check`, where the second is `pnpm oxfmt --check "./src/**/*.css"`.
- Observed exit behavior:
  - Biome without `--write` prints a diff and exits 1 on a misformatted file, leaving it unchanged.
  - `oxfmt --check` prints "Format issues found" and exits 1.
  - So the step fails only if a file differs from the formatter output at that moment. It does not compare against the commit.
- Observed: after a build that reordered `packages/ntds/src/core/index.ts`, `pnpm run format:check` still exited 0 and changed nothing else.
- The only `git diff`/`git ls-files --others` use is `visual-regression-update.yml:143-157` (PNG baselines, then commit). No other workflow, script or hook inspects `git status` or `git diff`.

## @accelint/ntds

**17. packages/ntds scripts** (packages/ntds/package.json:106-117).
- `build`: `pnpm run build:icons:color && pnpm run build:icons:masked && pnpm run license && pnpm run format && pnpm tsdown`.
  - It calls `pnpm run` recursively four times; the last step is `pnpm tsdown`.
- `build:icons:color`: `pnpm exec smeegl --in ./icons/core --out ./src/core --target REACT`. Reads `icons/core`, writes `src/core/*.tsx` and `src/core/index.ts`.
- `build:icons:masked`: `pnpm exec smeegl --in ./icons/masked --out ./src/spritesheets/masked --crc DEC --target SPRITESHEET`. Reads `icons/masked`, writes `src/spritesheets/masked.{json,png,ts}` (only if spreet succeeds).
- `license`: `pnpm zx ../../scripts/license.mjs`. Reads and writes files in the package.
- `format`: `pnpm biome format . --write --verbose`.
- `format:check`: `pnpm biome format . --verbose`.
- `check`: `pnpm biome check --write .`.
- `index`: `pnpm zx ../../scripts/build-index.ts packages/ntds`. Reads `src/**`, writes `src/index.ts`.
- `dev`: `tsdown --watch --no-clean`.
- `typecheck`: `pnpm tsc --noEmit -p tsconfig.json`.
- `tsdown` reads `src/**`, writes `dist/**` and rewrites `package.json` `exports`.

**18. Tracked vs ignored.** 174 files are tracked.
- Tracked: `package.json`, `src/constants.ts`, `src/index.ts`, `src/core/*.tsx` (47), `src/core/index.ts`, `src/spritesheets/masked.{json,png,ts}`, `icons/**` (110), docs, `tsconfig.json`, `tsdown.config.ts`, `typedoc.mjs`, `biome.json`, `catalog-info.yaml`.
- Ignored: `dist` (.gitignore:21), `.turbo` (:8), `node_modules` (:5).
- Written by the current chain:
  - `src/core/*.tsx` and `src/core/index.ts`: `build:icons:color`. smeegl output has no license header; `license` re-adds one with the current year, and `format` reformats.
  - `masked.{json,png,ts}`: `build:icons:masked`. spreet writes JSON (minified) and PNG; smeegl writes `.ts`. Tracked `masked.json` is multi-line, so `format` reformats it.
  - `src/index.ts`: the `index` task.
  - `package.json`: `tsdown` `exports` (changes only when keys change).
  - `src/constants.ts` has no generation marker and is not written by the chain.
- The tracked `masked.png` was last changed in commit 1fd4cde3 (2025-08-27).

**19. How `src/index.ts` is produced.**
- `scripts/build-index.ts packages/ntds` globs `packages/ntds/src/**/*.{ts,tsx,js,jsx}`. It ignores node_modules, dist, `__fixtures__`/`__mocks__`/`__tests__` directories, and test/bench/stories files.
- It excludes the package's own `src/index.ts` as input. It reads `src/constants.ts`, the 47 `src/core/*.tsx`, `src/core/index.ts` and `src/spritesheets/masked.ts`.
- `src/core/index.ts` yields no exports to the barrel, because it only re-exports via specifiers.
- It writes only `packages/ntds/src/index.ts` (then `biome check --write`). It writes nothing that the icon steps write, but it reads files they write.
- The barrel header uses the current year.
- Because `build` dependsOn `index` in the same package, `ntds#index` runs before `build:icons:*`. Observed (add `icons/core/zz-test.svg`, then `turbo run build --filter=@accelint/ntds` twice):
  - Run 1: new `src/core/zz-test.tsx`, `src/core/index.ts` updated, `package.json` `exports` gains `./core/zz-test`. `src/index.ts` is NOT updated (0 occurrences of `ZzTest`), and `dist/index.js` has 0.
  - Run 2: `src/index.ts` now has `SvgZzTest` and `dist/index.js` has it.

**20. packages/ntds/tsdown.config.ts.**
- Entries: `src/**/*.{ts,tsx}` minus d/stories/test/test-d/bench files and `__fixtures__`.
- Plugin: `rollup-plugin-copy`, copying `src/spritesheets/**/*.json` and `*.png` to `dist/spritesheets` at `writeBundle`.
- `clean: true`, `dts: true`, `format: esm`, `unbundle`, `platform: 'neutral'`.
- `exports: { customExports(pkg) {...} }` adds `./spritesheets/*.png` and `./spritesheets/*.json`.
- Banner from `getBanner()`.
- With `exports` set, tsdown 0.18.1 `writeExports` merges main/module/types/exports into `package.json`, sorts keys, adds `./package.json`, and writes only if the text differs. Observed: a cold full build left `package.json` unchanged.
- icons uses `exports: true`; design-foundation uses `exports: { customExports }` (adds `./styles`). smeegl and constellation-tracker use `exports: true`.

**21. ntds docs.**
- `README.md` mentions no smeegl, spreet, regeneration or CI. The only command is `npm install @accelint/ntds`. It says the masked icons are "combined into a spritesheet under ./dist/masked".
- `AGENTS.md:9`: "Treat `/icons` as source of truth and regenerate `/src/core` and spritesheet outputs instead of hand-editing generated artifacts." It names no command.
- `ARCHITECTURE.md`:
  - :114 lists `smeegl` as "Spritesheet generation during build workflows".
  - :123 says package build flows include icon/spritesheet generation plus tsdown packaging.
  - :141 says to "use package or repo build flows to regenerate".
  - It names no commands and no spreet.
- `apps/docs/content/docs/packages/ntds/` has five files: index.mdx, core.mdx, constants.mdx, masked.mdx and meta.json.
  - `index.mdx:302-308`: "generated ... using the `smeegl` tool. To add new symbols: 1. Add SVG files to `packages/ntds/icons/core/` or `.../masked/` 2. Run `pnpm build` to regenerate components and spritesheet 3. Run `pnpm index` to update package exports".
  - `masked.mdx:31,33` says the IDs are "deterministic and stable across builds" and generated by smeegl with CRC-32 decimal encoding.
- `.index.json` has four ntds entries (constants, core, index, masked), but their `doc` paths do not exist on disk. The docs actually live under `content/docs/packages/ntds/`.

**22. Consumers of @accelint/ntds.**
- No workspace `package.json` depends on it, and no code in apps, packages or tooling imports it.
- References outside the package are limited to the docs pages (code snippets), `apps/docs/.index.json`, root docs, and an option in `.github/ISSUE_TEMPLATE/bug_report.yml:94`.
- Nothing builds or tests against ntds `dist` or `src`.

**23. Archived icon changes.**
- Both changes are about `@accelint/icons`, not ntds. Neither mentions smeegl, spreet or spritesheet regeneration. ntds appears only as an out-of-scope note (the 32px COP variants "match the ntds masked-icon convention") and in a changeset list.
- Batch 1 (2026-10-19) commands, from tasks/design:
  - `pnpm --filter @accelint/icons build`. Generation runs `svgr` and rewrites all of `src/icons/*.tsx` and `src/icons/index.ts`. Build then runs tsdown, license, and `biome check --write --linter-enabled=false`.
  - tsdown rewrites `package.json` `exports`.
  - `pnpm indexer`/`pnpm index` is not run for icons (no `index` script).
  - The gate: `pnpm run build`; `pnpm tsc --noEmit -p tsconfig.dist.json` in design-toolkit and map-toolkit; `test`; `lint`; `format`; then `format:check`, `lint:deps`, `lint:package`, `lint:fs`. Then confirm `git status` shows no unexpected diffs.
- Files: 18 new SVGs hand-copied, then regenerated `.tsx`, `index.ts` lines, `exports` keys and `dist`. Hand-edited: `catalog.tsx` and the changeset.
- Recorded: parallel builds are forbidden, because "Do not run two builds at the same time".
- Batch 2 (2026-12-07): `pnpm generate:icons` plus "the package index step", then `pnpm run build`. The test criteria require only 7 new `.svg`, `.tsx` and index lines. Task 4.2 (the gate run) is unchecked.
- No unexpected modifications are recorded. The pr-description says `git status` showed only the expected diffs.

## @accelint/icons

**24. icons scripts.**
- `build` = `pnpm generate:icons && pnpm tsdown && pnpm run license && pnpm run check --linter-enabled=false`.
- `generate:icons` = `svgr --no-prettier --config-file svgr.config.mjs -- src/svg`.
- `check` = `pnpm biome check --write .`; `license` = `pnpm zx ../../scripts/license.mjs`; `format` = `pnpm biome format . --write --verbose`; `format:check` = `pnpm biome format . --verbose`.
- `pnpm run check --linter-enabled=false` becomes `biome check --write . --linter-enabled=false`. It applies the formatter plus assist actions (organizeImports) over `src/icons/*.tsx` and `index.ts`, and does not touch `package.json`.
- svgr 8.1.0 reads `src/svg` (SVGs only) and `svgr.config.mjs` (which imports `src/template.js`). It writes `src/icons/*.tsx` and `src/icons/index.ts`. The CLI has no delete code or clean option, so a `.tsx` for a removed SVG stays on disk. tsdown's entry glob `src/icons/**/*.{ts,tsx}` would still compile it.

**25. Tracked and generated.**
- Tracked: `src/svg/*.svg` (266), `src/icons/*.tsx` (266) plus `src/icons/index.ts`, `src/template.js`, `svgr.config.mjs`, `package.json`, `tsdown.config.ts`, and an essentially empty `src/index.ts` (license header plus a GENERATED comment, no exports).
- `template.js` shapes each component file. `svgr.config.mjs` supplies svgo plugins, `replaceAttrValues`, `svgProps`, dimensions and `titleProp`. The index uses svgr's default template.
- The build rewrites `package.json` `exports` through tsdown `exports: true` (sorted, `./package.json` last). It does not rewrite `src/index.ts`; the package has no `index` script.
- A regeneration in /tmp (svgr, license, then `biome check --write --linter-enabled=false`) produced byte-identical files to the tracked ones. Raw svgr output differs from tracked output (quotes, semicolons, no header, export order).
- The only time-dependent value is the license header year. A cold full `pnpm run build` left icons files unchanged.

**26. icons docs.**
- README "Build Process" (:207-214) lists four steps: `pnpm generate:icons`, `pnpm tsdown`, `pnpm run license`, `pnpm run format`.
  - `package.json` runs `check --linter-enabled=false` as step 4, not `format`.
- README "Adding New Icons" (:176-196) says `pnpm generate:icons`, then `pnpm build`.
- `ARCHITECTURE.md:73-81,118,136` describes SVGR generation and tsdown packaging with no command or ordering.
- `AGENTS.md:10`: "Treat `src/svg` as source of truth; regenerate React icon outputs instead of hand-editing generated icon files."

## @accelint/design-foundation

**27. Scripts and generators.**
- `build` = `pnpm generate && pnpm tsdown`.
- `generate` = `pnpm gen:tokens && pnpm gen:variants && pnpm run license && pnpm run format`.
- `gen:tokens` = `pnpm zx scripts/generate-tokens.mjs`; `gen:variants` = `node scripts/generate-variants.mjs`.
- `format` = `pnpm format:biome && pnpm format:css`.
  - `format:biome` = `pnpm biome format . --write --verbose`.
  - `format:css` = `pnpm oxfmt --write "./src/**/*.css"`.
- `check` = `pnpm biome check --write . && pnpm format:css`.
- `format:check` = `pnpm format:biome:check && pnpm format:css:check`.
- `generate-tokens.mjs` reads `src/tokens/primitive.json` and `semantic.json`, and writes `src/tokens/tokens.css`, `index.ts` and `themes.css`.
- `generate-variants.mjs` reads `src/variants/variants.json` and writes `src/variants/variants.css`.
- Inputs and outputs share the directories `src/tokens` and `src/variants`. The generators delete nothing; they write fixed filenames.
- They write no license header, so `license` and `format` follow.

**28. Workspace imports and stability.**
- `generate-tokens.mjs` imports `cssRgbaStringToRgba255Tuple` and `hexToRgba255Tuple` from `@accelint/converters`, and `isCssRgbaString` and `isHexColor` from `@accelint/predicates`.
  - `@accelint/constants` is declared as a dependency but not imported by the scripts.
- Those packages export `.` as `./dist/index.js`. Their `dist` exists in the checkout and is untracked, so the generator resolves to built `dist`, not source.
  - `turbo run build` builds converters and predicates first (`^build`). Running `pnpm generate` directly does not.
- Generated tracked files: `src/tokens/tokens.css`, `themes.css`, `index.ts` and `src/variants/variants.css`.
- Regenerating from the tracked inputs, then running license, biome and oxfmt, was byte-identical. The raw generator output differs from the tracked files (uppercase hex, one-line `light-dark(...)`, JSON-style `index.ts`), so tracked content depends on biome 2.5.13 and oxfmt 0.82.0. There are no timestamps; only the license year varies.
- No Turbo task or input is declared for `generate`.

**29. Oxfmt.**
- Configs: `tooling/oxfmt-config/config.js` (printWidth 80, singleQuote, `sortTailwindcss: {}`), `packages/design-foundation/oxfmt.config.ts` and `packages/design-toolkit/oxfmt.config.ts`. There is no root config.
- Only design-foundation and design-toolkit run `oxfmt` (`format:css` and `format:css:check`).
- `stylesheet` is `'./src/theme.css'` in design-foundation and `'../design-foundation/src/theme.css'` in design-toolkit.
  - It is used for `@apply` class sorting. Oxfmt reads the file and every `@import` it follows.
  - `theme.css` imports `tailwindcss`, `./tokens/themes.css` and `./variants/variants.css`, which are the generated files.
  - Observed: removing the `themes.css` import changed the sort order of an `@apply`, so output depends on the stylesheet contents.
- Archived `2026-12-09-oxfmt-config-design-migration` records: shared base in `tooling/oxfmt-config`; per-package config importing and spreading it; nearest config wins and configs are not merged; stylesheet paths must point at source `src/theme.css`, never `dist`; 57 of 65 toolkit CSS files change without a stylesheet; Biome's CSS formatter is disabled in both packages.

**30. Consumers.**
- Exports: `./styles` -> `./dist/index.css`, `./tokens` -> `./dist/tokens/index.js`, `./lib/utils` -> `./dist/lib/utils.js`. All consumers resolve to `dist` through `exports`.
- design-toolkit:
  - `@reference '@accelint/design-foundation/styles';` at line 13 of 65 `*.module.css` files, processed by Tailwind in the consuming build.
  - `clsx` from `lib/utils` in 156 files, plus `designTokens`.
- map-toolkit: `.storybook/index.css:13` imports styles, and `src/deckgl/grid-layers/shared/constants.ts:17` imports tokens.
- apps/next: `app/globals.css:16` imports styles (via `@tailwindcss/postcss`), plus vitest setup and `clsx`.
- visual-regression and memlab workflows trigger on `packages/design-foundation/**`.

## License headers, Biome and formatting

**31. License script.**
- `scripts/license.mjs`, with no arguments, takes the glob `**/*{.js,.ts,.mts,.tsx,.jsx,.mjs,.css,.md,.mdx}` relative to cwd.
  - It ignores `**/node_modules/**`, `**/dist/**`, README/LICENSE/CHANGELOG, `.changeset`, `.github` and all `*.md`/`*.mdx`.
  - It passes no `gitignore` option. Observed: `tooling/smeegl/coverage/lcov-report/*.js` (gitignored) carry license headers.
- With arguments (`argv.files` or positional, as lefthook's `{staged_files}`), it uses those files.
- It writes, in place, a header to files lacking a match for `/Copyright \d+ Hypergiant/`, placing it after a leading shebang if present.
- The year is `new Date().getFullYear()` in `scripts/license.js`.
- `getBanner()` feeds `outputOptions.banner` in all 24 `tsdown.config.ts` files (every package and tooling config with a tsdown config). Seven tooling packages have no tsdown config.
- `scripts/license.js` and `scripts/build-index.ts` lie outside any package directory, so they are not inputs to any package task hash.

**32. Biome configuration.**
- Root `biome.json` extends `@accelint/biome-config/analyzer`, `/formatter` and `/linter`. These resolve through the root devDependency link to `tooling/biome-config/{analyzer,formatter,linter}.json`.
- `files.includes`: `**/*.js`, `**/*.mjs`, `**/*.ts`, `**/*.tsx`, `**/*.json`, `!**/package.json`, `!!**/tracing.json`, `!!.agents`, `!!.github`. `ignoreUnknown: true`.
- `vcs`: enabled, git, `useIgnoreFile: true`. The root `.gitignore` is read (it ignores dist, .next, build, coverage, .turbo, node_modules and storybook-static).
- The `overrides` entry has `includes` only (no settings).
- Formatter: space indent 2, line width 80, LF, single quotes, JSX single quotes, always semicolons, trailing commas "all". `useEditorconfig` is not set (a root `.editorconfig` exists).
- Package-level `biome.json` files with `root: false, extends: "//"` exist in 6 packages: design-foundation, design-toolkit, hotkey-manager, icons, map-toolkit and ntds. The other 27 have none and use the root config.
- The result for `biome format .` or `check --write .` in a package therefore depends on files outside the package: root `biome.json`, `tooling/biome-config/*.json`, and the root `.gitignore`.

**33. Versions.**
- Biome: root `package.json:14` `^2.5.13`; `$schema` 2.5.13 in `biome.json` and the tooling configs; lockfile `@biomejs/biome@2.5.13`; installed 2.5.13.
- Oxfmt: `^0.82.0` in the root, design-foundation and design-toolkit; lockfile and installed 0.82.0.
- Other formatter-related files: `.editorconfig` (not referenced by Biome config), `.ls-lint.yml` (file-name rules only), `.syncpackrc` (dependency version rules).

**34. lefthook.yml** (changed in f91bbbe3, 2026-12-10).
- pre-commit (parallel, skipped on merge/rebase):
  - A piped group `index-license-check`:
    - `index`: glob `**/src/**/*.{ts,tsx}`, run `pnpm turbo run index --filter='[HEAD]'`, no `stage_fixed`.
    - `license`: glob `**/*.{js,jsx,mts,ts,tsx}`, run `pnpm zx scripts/license.mjs {staged_files}`, `stage_fixed: true`.
    - `check`: run `pnpm biome check --write --no-errors-on-unmatched --files-ignore-unknown=true {staged_files}`, `stage_fixed: true`.
  - `format-deps`: glob `**/package.json`, run `pnpm run format:deps`, `stage_fixed: true`.
- pre-push (parallel): `audit:docblocks || true`, `typecheck`, `typecheck:scripts` (glob `scripts/**`), `lint:deps`, `lint:package`, `lint:fs`. `index`, `license` and `check` are not in pre-push.
- Only `index` calls Turbo directly. `license` and `check` call scripts directly (not the Turbo `check` task).
- `ARCHITECTURE.md:182` still says pre-commit runs `pnpm run check && pnpm run format:deps` and pre-push runs only a non-blocking JSDoc audit, which describes the lefthook.yml before f91bbbe3. `openspec/config.yaml:61-63` carries the older wording too.
- `.pre-commit-config.yaml` (Python pre-commit framework: detect-secrets, check-yaml, trufflehog) is not referenced by lefthook.yml.

**35. Exact commands per package.** Write = modifies files; read = reports only.

| Script | Command | Mode |
|---|---|---|
| `check` | `pnpm biome check --write .` (design-foundation and design-toolkit append `&& pnpm format:css`; eslint-config adds `--no-errors-on-unmatched`) | write |
| `format` | `pnpm biome format . --write --verbose` (design-* use `pnpm format:biome && pnpm format:css`) | write |
| `format:check` | `pnpm biome format . --verbose` (design-* use `pnpm format:biome:check && pnpm format:css:check`) | read |
| `license` | `pnpm zx ../../scripts/license.mjs` (32 packages) | write |
| `index` | `pnpm zx ../../scripts/build-index.ts packages/<x>` | write |

**36. Concurrent execution under Turbo.**
- Turbo concurrency defaults to 10 (docs).
- Each package's `license`, `format`, `check` and `format:check` run with cwd set to the package directory. Globs and `biome ... .` are relative to it. `build-index.ts` chdirs to the repo root but globs only `packages/<name>/src/**` and writes only that package's `src/index.ts`. So the write sets are disjoint across packages.
- Cross-package reads exist: design-toolkit's `oxfmt` `stylesheet` is `../design-foundation/src/theme.css` (plus its imported `themes.css` and `variants.css`).
  - design-foundation `build`, `generate`, `format` and `check` write those files.
  - design-toolkit's `format`, `check` and `format:check` have no `^build` or ordering dependency on them in `turbo.json`.
  - `build` for design-toolkit does depend on `^build`.
- The task that exposed the race in the repo's history was `constellation-tracker` (reading dependencies' `catalog-info.yaml` files while rewritten), fixed in 3318f8df.
- No script formats the repo root, sibling packages or `node_modules`.

## map-toolkit

**37. `build:icons`.**
- `packages/map-toolkit/package.json:233`: `smeegl --in '.storybook/icons' --out 'src/deckgl/shapes/__fixtures__/atlas'`.
- Input: `.storybook/icons/` (two tracked SVGs, `marker.svg` and `marker-serious.svg`). Output: `atlas.png`, `atlas.json` (spreet) and `atlas.ts` (smeegl).
- All three outputs are tracked; `git check-ignore` returns nothing. The tracked `atlas.ts` has a license header and the `.json` is formatted, so `build:icons` itself does not run license or format.
- Imported by `__fixtures__/mock-shapes-with-icons.ts`, `mock-shapes-3d-color.ts`, `coffin-corner.stories.tsx`, `html-overlay.stories.tsx`, `display-shape-layer/index.test.ts` and two other stories. A docs `.mdx` references `./assets/atlas.png`, which does not exist.
- Only `package.json:233` and a comment (`display-shape-layer.stories.tsx:530`: "To regenerate icons: pnpm build:icons") reference it. No Turbo task, workflow or hook calls it.
- map-toolkit lists `@accelint/smeegl: workspace:*` as a devDependency, so the shim exists at `packages/map-toolkit/node_modules/.bin/smeegl`. spreet is not listed anywhere.

## Turbo behavior (docs for 2.11.5)

Primary source: the docs bundled in `node_modules/turbo/docs` (stated to match the installed version), cross-checked against `v2-11-5.turborepo.dev` pages. "Observed" means `--dry=json` on the repo or a scratch fixture; no real task was run there.

**38. Hash computation.**
- Docs: "Under the hood, Turborepo creates two hashes: a global hash and a task hash. If either of the hashes change, the task will miss cache."
- Global hash inputs per the docs table:
  - the resolved task definitions, and lockfile changes affecting the workspace root;
  - source files of internal packages the root `package.json` depends on;
  - `globalDependencies` file contents and `globalEnv` values;
  - flags that affect task runtime, and passthrough args.
- Package/task hash: package-config changes, lockfile changes affecting the package, the package's `package.json`, and file changes.
- Default inputs: `inputs` default "all files in the package that are checked into source control". Custom `inputs` are relative to `package.json` and always include `package.json`, `turbo.json` and lockfiles. Using `inputs` opts out of default `.gitignore` handling. `$TURBO_DEFAULT$` restores the default. `$TURBO_ROOT$` makes the glob repo-root-relative.
- The docs say nothing explicit about untracked, non-ignored files.
  - Observed on a fixture: default inputs included an untracked `src/untracked.ts` but not gitignored files. A PR for v2.9.4 describes the same.
- `env` and `globalEnv` values change the hash. `passThroughEnv` and `globalPassThroughEnv` do not contribute.
- Dependency tasks: the caching table has no row for dependency-task hashes. Docs text implies dependents rebuild when a dependency rebuilds, and `dependsOn: ["^task"]` is the way to account for dependency changes.
- Docs on `cache: false`: only "ensuring that a task always runs when it is in the task's execution graph". They do not say how it affects dependents' hashes.
  - Observed on a fixture: a `cache: false` task still has a hash, and its dependent's hash changed when that task's package files changed. Real cache-hit behavior for dependents of an uncached task was not observed on the fixture.
  - Observed in this repo: `ntds#build` is a cache hit while the 16 `index` tasks always show "cache bypass".

**39. Outputs.**
- Docs: Turborepo caches files matching `outputs` and "restore[s] the files from the cache" on a hit. A task with no declared outputs caches only logs. Output paths must resolve inside the repo root.
- The docs do not state what happens on a cache hit when files at the output paths already exist, were modified, or are tracked by git.
  - PR #12209 (v2.8.15) describes a manifest-based skip of writes when size, mtime and mode match, rewriting otherwise.
- `watch.mdx` warns that tasks writing files checked into source control can loop watch mode.
- On overlap of `outputs` with a task's own `inputs`, or rewriting hashed files:
  - There is no general statement. The native-toolchain guides say to exclude generated binaries from `inputs` so they "do not invalidate their own build cache", and note that formatting "defaults to uncached" because it mutates sources.
  - The docs also assume tasks are deterministic.
- `--force`: "Ignore existing cached artifacts and re-execute all tasks"; it disables reading, not writing.

**40. `dependsOn` forms.**
- Forms: `task` (same package), `^task` (dependencies' tasks), `pkg#task`. `//#task` appears in examples and a root-task message; there is no dedicated paragraph. `$TURBO_EXTENDS$` is a Package Configuration microsyntax, not a dependency form: it appends instead of replacing, and must be the first array element.
- For `pkg#task` on a package that is not a `package.json` dependency, the docs have no direct statement. `filterUsingTasks` text says `web#build -> schema#gen` "is traversed even if `web` has no package-level dependency on `schema`".
  - Observed on a fixture: `turbo run build --filter=a --dry=json` with root `"a#build": {"dependsOn": ["b#gen"]}` listed both `a#build` and `b#gen`, while `packages` was `["a"]`.
  - This repo has no `pkg#task` entries.
- `--dry` for packages with no script: observed `command: "<NONEXISTENT>"`, a hash and a cache status. Docs call these transit nodes. The future flag `strictTaskEntrypointSelection` (default false) changes entrypoint selection.

**41. Package Configurations and root tasks.**
- Package Configurations: `turbo.json` with `"extends": ["//"]` first. Scalars are inherited; arrays (`outputs`, `env`, `inputs`, `dependsOn`, `passThroughEnv`) replace by default, and `$TURBO_EXTENDS$` appends. Task-level `extends: false` excludes an inherited task.
- Documented limitations: no `workspace#task` entries inside Package Configurations; only the `tasks` key can be overridden; root `turbo.json` cannot use `extends`.
- Root tasks: register `"//#name": {}` in the root `turbo.json` with a root script. Run as `turbo run name` or `turbo run //#name`. Docs warn a root task whose script calls `turbo` risks infinite recursion.
- The docs do not state how `--filter` treats root tasks.
  - Observed on a fixture: `turbo run lint:root --filter=a` ran zero tasks.
  - PR #12212 (v2.8.17) tabulates root-task scoping rules.
- Version history for both features: `$TURBO_EXTENDS$` in 2.5.7; task-level `extends` in 2.7.0; the `pkg#task` skipping change in 2.8.14/2.9.0; `//#` CLI fix in 2.8.17.

**42. Scheduling and flags.**
- Docs: "Turborepo will always parallelize any work that it can". `--concurrency` defaults to `10`, accepts an integer or `%`, and `1` forces serial execution. `--parallel` is deprecated and "ignor[es] the task dependency graph". Docs describe no locking or serialization between tasks writing overlapping files. Ordering is via `dependsOn`.
- `--force` re-executes all tasks. `--cache` sets read/write modes only (default `local:rw,remote:rw`). `--affected` selects packages changed against `main...HEAD` (task-level matching under the `affectedUsingTaskInputs` flag). `--dry` prints details without executing.
- Observed: `turbo run --help` also lists `--cache-workers`.

**43. `inputs` outside the package directory.**
- Docs: `$TURBO_ROOT$/tsconfig.json` is the documented way for a file outside the package directory. `globalDependencies` is the documented way for files that should affect every task.
- The docs do not say what a bare `../` path does.
  - Observed on a fixture (2.11.5): `$TURBO_ROOT$/biome.json`, a sibling path (`../b/src/**`) and a non-package path (`../../shared/biome.json`) were all accepted and listed, and their changes altered hashes. An absolute path was rejected ("`inputs` cannot contain an absolute path").
- The Biome guide recommends a Root Task and warns that root-level Biome use causes cache misses across all tasks when configuration changes.
- PR #12363 notes `--filter=[main]` misses changes to files outside every package directory under `filterUsingTasks`.

## Task execution on a clean tree

**44. Cold `pnpm run build` from a fresh checkout.** Setup: `git clone` of HEAD, `pnpm install --offline --frozen-lockfile` (7.8s; `prepare` built the smeegl and constellation-tracker `dist`), no `.turbo` cache, spreet absent, `CI=true`.
- Run 1 (37s wall): exit 0, "Tasks: 40 successful, 40 total; Cached: 0 cached".
  - The ntds log shows `✖ Command failed: spreet ... /bin/sh: spreet: command not found` for the masked step, yet the build continued and exited 0.
  - `git status`: one tracked file changed, ` M packages/ntds/src/core/index.ts` (13 insertions, 13 deletions). The export lines are reordered: smeegl's discovery order (top-level files first, then subdirectories) vs the committed alphabetical order.
  - Nothing else changed, including `masked.*`, `package.json` and `src/index.ts`.
- Run 2 (immediately after, tree still dirty): 40 successful, 23 cached. The 16 `*:index` tasks print "cache bypass, force executing". 23 of 24 `build` tasks are `cache hit`. `@accelint/ntds:build` is a `cache miss` (hash 01a543a935d1e356 -> df46bac4730a2cbe), because the changed `src/core/index.ts` is an input. The tree stayed identical.
- Run 3: 24 cached of 40; `ntds#build` hit df46bac4730a2cbe.
- After `git checkout` of `src/core/index.ts`, run 4: `ntds#build` hit the original hash 01a543a935d1e356 and `git status` was clean (a hit restores `dist/**`, it does not re-run the generators).
- With every `dist` and `.next` removed but `.turbo` kept, run 5 restored all 24 builds from cache; `git status` clean.
- The same ntds hash 01a543a935d1e356 appears in the working repo (which had a stale smeegl dist, see Q45) and in the fresh clone. smeegl's source and dist are not inputs to the ntds hash.
- `pnpm run format:check` (see Q16) did not flag the reordered `index.ts`.
- Linux/CI ordering of `readdir` was not tested.

**45. smeegl `dist` absent or older than `src`.**
- Turbo `build` never builds smeegl (it has no `build` script and is not in ntds's dependency graph). `dist` comes from:
  - `prepare` during `pnpm install` (every workflow runs install; no workflow passes `--ignore-scripts`);
  - the root `pre-build` task (`pnpm run pre-build`, explicit only in ci.yml). It has `outputs ["dist/**","build/**"]`, and its hash covers smeegl's package files.
- In local development, `pnpm install` or `pnpm run pre-build`.
- Absent `dist`: observed `Cannot find module '.../tooling/smeegl/dist/main.mjs'`, `MODULE_NOT_FOUND`, exit 1. No files change, and the ntds `build` fails.
- Older than `src`: observed in this working copy.
  - `tooling/smeegl/dist/main.mjs` was built at 09:59 from another branch's source; `src` has mtime 10:01 after a checkout. The `dist` template contains `import type { JSX, SVGProps }` and `: JSX.Element`; HEAD source does not.
  - Running `turbo run build --filter=@accelint/ntds --force` against that stale dist modified 48 tracked files (all 47 `src/core/*.tsx` plus `index.ts`), 107 insertions and 107 deletions (JSX import and return type).
  - A `pre-build` cache hit restored a dist built from HEAD source.

## Release, changesets, docs

**46. Changesets.**
- `.changeset/config.json`: `changelog "@changesets/cli/changelog"`, `commit false`, `fixed []`, `linked []`, `access "public"`, `baseBranch "main"`, `updateInternalDependencies "patch"`, `ignore []`, `privatePackages {version: false, tag: false}`.
- All 9 tooling packages (smeegl, biome-config, oxfmt-config, typescript-config, constellation-tracker, eslint-config, prettier-config, turbo-filter, vitest-config) have `private: false` and public `publishConfig`; none is in `ignore`. Private: the root, `@apps/docs` and `@apps/next`.
- `documentation/workflows.md:39`: "If changes are being made to `src/*` files or "config" for artifact output a Changesets is required." It says nothing on tooling-only, build-only or CI-only changes.
  - Root `AGENTS.md:66`: docs-, tests-, Storybook- and comment-only changes need none.
  - `PULL_REQUEST_TEMPLATE.md:12`: "Added changeset (for bug fixes / features)".
  - No workflow checks for a changeset except `publish-experimental.yml:47-54`.
- Current `.changeset/*.md`: cool-moons-stop (oxfmt-config minor), tidy-classes-sort (design-foundation and design-toolkit patch), violet-toes-draw (design-foundation patch). None is for smeegl, biome-config, typescript-config or constellation-tracker.
- History, without a changeset in the same commit or PR: 3318f8df (`turbo.json` only), 95ffae26 (turbo.json), 328d480b (.ls-lint.yml), f91bbbe3 (lefthook, scripts, package scripts), cd7433b3 (workflows, .npmrc, pnpm-workspace.yaml), 41fe6f39 (icons package.json, build-index.ts, turbo.json), 03db6c9f (CI format gate), 7280c8e9 (license script plus tsdown configs).
- With a changeset: 37b79c7e (biome-config minor), d2f399ea/9996294a (smeegl patch), and PR #1080 (`.changeset/chatty-stars-sleep.md`, "Rebuilt with the Node 24 toolchain ... No functional changes", patches including smeegl and biome-config).

**47. Published files and build-output comparison.**
- ntds `files`: `./dist/**`, `./catalog-info.yaml`, `./CHANGELOG.md`, `./package.json`, `./README.md`. The `exports` map has 54 keys, including `./spritesheets/*.png` and `*.json`.
- icons `files`: `dist/**` plus the same four files. `exports` has 268 keys.
- design-foundation `files`: `./dist/**` and `./catalog-info.yaml`. `exports` has 8 keys (including `./styles` -> `./dist/index.css`).
- grep of `scripts/`, `.github/`, `lefthook.yml` and package scripts found no script that compares build output between runs or commits.
  - `publint` (`lint:package`) checks package metadata only.
  - `scripts/validate-docs-index.js` checks `apps/docs/.index.json` against the filesystem.
  - `EPISTEMIC-MAP.md` EM-008 and EM-424 state that no CI step verifies generated artifacts are current.

**48. Build-orchestration docs.**
- Root `ARCHITECTURE.md`: :182 ("Build orchestration: Turbo ... `build` depends on `index`, `^index` and `^build`; `check`/`format`/`format:check` depend on `license`. Git hooks via lefthook: pre-commit runs `pnpm run check && pnpm run format:deps` ...; pre-push runs a non-blocking JSDoc audit"); :200 verification gate and CI list; :206 ("Generated code: package root `src/index.ts` barrels are generated by `scripts/build-index.ts`... via `pnpm index`; never hand-edit"); :114 notes some packages prefix a code-generation step.
  - It does not say that `license` depends on `index`, and it omits the lefthook pre-push jobs.
- `openspec/config.yaml`: :19-20 "Build orchestration: Turbo (turbo.json; build dependsOn index, ^index, ^build)"; :56-63 lefthook pre-commit runs `check` and `format:deps`; :64-67 barrels via `pnpm index`; :105-106 and :279 "pnpm indexer"; :201-203 the license header is auto-applied by the turbo license task. It does not mention `pre-build`, smeegl or spreet.
- `CONTRIBUTING.md` (31 lines) and `documentation/getting-started.md` (16 lines) do not mention these tasks. `documentation/workflows.md` mentions only changesets.
- `AGENTS.md` (root): :55 `pnpm indexer`/`pnpm index`; :73 `pnpm run pre-build` "for CI parity for generated executables"; :78 `pnpm run format` and `format:check` "can regenerate license headers and barrel indexes through Turbo".
- `EPISTEMIC-MAP.md` (dated 2026-12-03) has relevant claims, some now outdated: EM-065/345/431 (spreet unpinned, not installed in CI, smeegl exits 0 when it is missing), EM-334 (neither generator removes orphaned output), EM-347 (ntds uses smeegl without declaring it).

**49. icons / design-foundation / smeegl docs.**
- icons: `README.md` four-step Build Process (see Q26), which differs from `package.json`; `ARCHITECTURE.md` and `AGENTS.md` give no commands or order.
- design-foundation:
  - `AGENTS.md:10`: "Treat token and variant JSON files as source of truth; regenerate emitted artifacts instead of hand-editing generated outputs."
  - `ARCHITECTURE.md:144` mentions generation scripts. It states no order.
  - `README.md` mentions only `pnpm --filter=@accelint/design-foundation run build`.
  - `src/tokens/README.md` and `src/variants/README.md` document `pnpm gen:tokens` and `pnpm gen:variants`, and say generation is "part of the build process".
  - `src/variants/README.md:53` says the output is `src/tokens/variants.css`, while the file is `src/variants/variants.css`.
- smeegl: `README.md` (prerequisites, CLI options, output formats) only. There is no `ARCHITECTURE.md` or `AGENTS.md`. Docs pages under `apps/docs/content/docs/tooling/smeegl/` document the CLI and API, and do not mention ntds, icons, `pre-build` or build order.

<!-- qrspi:complete -->
