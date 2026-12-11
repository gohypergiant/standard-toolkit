Snapshot: 2026-12-09T16:28:49Z @ 47201ea7

# Research Findings

Research findings (facts only). Snapshot 2026-12-09 @ 47201ea7, branch chore/prettier-integrate-tailwind. I did not use `sem impact`: the questions name no code entities. Experiments for Q18-21 ran in /tmp/oxfmt-research (outside the repo), using oxfmt 0.82.0 against copies of the 69 tracked CSS files and Prettier 3.7.4 / plugin 0.7.2.

## Q1 prettier-config
- `tooling/prettier-config/prettier.config.js` (license header, type `Config`) exports `{ plugins: ['prettier-plugin-tailwindcss'], requirePragma: true, overrides: [{ files: ['*.css','*.module.css'], options: { requirePragma: false, singleQuote: true } }] }`.
- It sets no `printWidth` or other output options, so Prettier defaults apply (80 wide, double quotes outside CSS).
- The only export is `./config` -> `./prettier.config.js`.
- `package.json`:
  - `@accelint/prettier-config` v0.2.1, Apache-2.0, `type: module`, `private: false`, `publishConfig.access: public`, `sideEffects: false`.
  - Owner `default/pathfinder`, `subPath` tooling/prettier-config, `$schema` set.
  - `dependencies`: prettier ^3.7.4, prettier-plugin-tailwindcss ^0.7.2; `devDependencies` is `{}`.
  - `files`: catalog-info.yaml, CHANGELOG.md, package.json, prettier.config.js, README.md.
  - Scripts: `check` (biome check --write), `format`, `format:check`, `lint`, `lint:package` (publint), `license`, `constellation-tracker`.
- There is no LICENSE file in the package dir. The root LICENSE exists, and `license` is declared only in `package.json`.
- `catalog-info.yaml` (backstage Component `accelint_prettier-config`): lifecycle `production`, type `library`, owner `group:default/pathfinder`, `package/version: 0.2.1`.
- README: documents the pragma requirement, CSS overrides, VSCode and lefthook examples. It says nothing about deprecation.
- CHANGELOG: 0.1.0 "Initial release" (eba7ce9), 0.1.1, 0.2.0, 0.2.1.
- Dependents: only `packages/design-toolkit` and `packages/design-foundation` (devDependency `workspace:*`). Both catalog-info.yaml files also list it (`component:accelint_prettier-config`, `accelint_prettier-config@0.2.1`).

## Q2 per-package prettier.config.js
- Both import `@accelint/prettier-config/config` and spread it.
- Values (identical in both): `tailwindAttributes: ['className','classNames','@apply']`, `tailwindFunctions: ['clsx']`. No regex entries.
- `tailwindStylesheet`:
  - design-toolkit: `'../design-foundation/src/index.css'`.
  - design-foundation: `'./src/index.css'`.
- Both are resolved relative to the config file. The toolkit comment says it points at source because `./styles` (dist/index.css) is build output. The config was added in HEAD commit 47201ea7.

## Q3 design-foundation/src/index.css (153 lines)
It uses:
- Top-level `@layer theme, base, components, components.l1 ... components.l5, utilities;`
- `@import` of the two fontsource packages, then `'tailwindcss'`, `./tokens/themes.css` and `./variants/variants.css`.
- Two `@theme {}` blocks:
  - The first resets `--color-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--spacing-*` and `--text-*` to `initial`, and defines two `--animate-fade-*` entries plus the `fade-enter` and `fade-exit` `@keyframes` nested inside.
  - The second sets `--color-current: currentColor`.
- `@layer theme { * { @variant dark {color-scheme:dark} @variant light {...} } }`.
- Four `@source inline(...)` lines.
- Hand-written `@utility` rules: `bg-*`, `fg-*`, `icon-*`, `outline-*` (each using `--value(--bg-*, --domain-*, --primitive-*)`, `--modifier(integer)` and `rgb(from ...)`), `shadow-*`, `outline`, `text-*`.
- A plain `html { @apply bg-surface-default font-primary fg-primary-bold; }`, and an `@layer base` with scrollbar rules using `@apply`.
- There is no `@plugin`.

Custom tokens are defined in generated files:
- `src/tokens/tokens.css` (225 lines): `@theme static` with `--primitive-*` values.
- `src/tokens/themes.css` (377 lines): `@import './tokens.css'; @theme static { --bg-*/--fg-*/... : light-dark(var(--primitive-x, #hex), var(--primitive-y, #hex)); }`, written multi-line.
- `src/variants/variants.css` (96 lines): `@custom-variant name (&:where([data-...="..."]));`, one per line, from `variants.json`.
- All three generated files are tracked in git. tokens.css and themes.css carry a "generated, do not edit" comment. Only `index.css` is hand-written.

## Q4 CSS inventory (69 tracked CSS files)
- Distribution: 65 are `*.module.css` (design-toolkit) and 4 are not (foundation: index.css, themes.css, tokens.css, variants.css).
- `@apply`: 66 files. `@layer`: 66. `@variant`: 53.
- `composes`: 0. `:global`: 1 (`input/styles.module.css`).
- `light-dark(`: 1 (themes.css). `@theme`: 3 (index.css, themes.css, tokens.css).
- `@utility`: 2 (index.css, `gantt/components/content-row/styles.module.css`).
- `@custom-variant`: 1. `@keyframes`: 2 (index.css, notice). `@container`: 1 (floating-card). `@plugin`: 0.
- Prettier pragma comments (`@format`, `@prettier`): 0.
- Module files start with `@reference '@accelint/design-foundation/styles';`.

## Q5 scripts (identical in both packages)
- `check`: `pnpm biome check --write . && pnpm format:prettier`.
- `format`: `pnpm format:biome && pnpm format:prettier`.
- `format:biome`: `pnpm biome format . --write --verbose`.
- `format:biome:check`: `pnpm biome format . --verbose`.
- `format:check`: `pnpm format:biome:check && pnpm format:prettier:check`.
- `format:prettier`: `pnpm prettier --write "./src/**/*.css"`.
- `format:prettier:check`: `pnpm prettier --check "./src/**/*.css"`.
- Prettier devDependencies in both packages: `@accelint/prettier-config` `workspace:*`, `prettier` ^3.7.4, `prettier-plugin-tailwindcss` ^0.7.2 (version ranges, not catalog). There is no catalog in the repo.
- Both pass `prettier --check` today ("All matched files use Prettier code style").

## Q6 design-foundation generation
- `generate` = `pnpm gen:tokens && pnpm gen:variants && pnpm run license && pnpm run format`. `build` = `pnpm generate && pnpm tsdown`.
- `generate-tokens.mjs` (zx) writes `src/tokens/tokens.css` (`@theme static` primitives, one declaration per line) and `src/tokens/themes.css`. It emits each `light-dark(var(--x, fallback), var(--y, fallback))` on a single line, and a box-shadow variant with the offsets outside `light-dark()`.
- `generate-variants.mjs` writes `src/variants/variants.css` (join of `@custom-variant` lines).
- The `format` step (Biome with CSS formatter disabled, then Prettier on `./src/**/*.css`) breaks the one-line `light-dark(` calls onto multi-line form. Prettier is therefore the formatter that owns this layout today.
- I collapsed the committed themes.css to one-line `light-dark()` and ran oxfmt (printWidth 80). The output was byte-identical to the committed file.

## Q7 Biome
- Root `biome.json` (2.5.13 schema) extends `@accelint/biome-config/{analyzer,formatter,linter}`. `files.includes` covers `**/*.js,mjs,ts,tsx,json` with `!!` ignores for tracing.json, .agents and .github; there is no `*.css` include; `ignoreUnknown: true`; `vcs.useIgnoreFile: true`.
- Both package `biome.json` files set `css.formatter.enabled: false` and the nursery rule `useSortedClasses` (level error, fix safe):
  - toolkit: attributes `["classList"]`, functions `["clsx","cn","cva","tv","tw","twMerge"]`.
  - foundation: attributes `["classList"]`, functions `["tv","twMerge"]`.
- Biome's `format` and `check` therefore never touch the CSS files that Prettier formats. There is no overlap.
- The shared formatter config sets `lineWidth: 80`, indent 2 spaces and single quotes.

## Q8 hooks and CI
- `lefthook.yml` pre-commit: one command `format`, running `pnpm run check && pnpm run format:deps` with `stage_fixed: true`. There is no glob filter. Root `check` is `turbo run check`, which depends on `license`. Pre-push runs `audit:docblocks || true`.
- `ci.yml` (one job, `ubuntu-latest`) runs, in order:
  - `pnpm install`
  - `pre-build`
  - `build`
  - `typecheck`
  - `format:check`
  - `lint`
  - `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`
  - `typecheck:scripts`
  - `test`
- `visual-regression.yml` and `visual-regression-update.yml` run `pnpm install` and `build` on `ubuntu-latest`, then Playwright chromium.
- All 13 jobs across the workflows use `ubuntu-latest` only. Architecture is not pinned in the workflow files (I assume GitHub-hosted x64 but did not verify).
- Pre-commit does not run `format:check`, only `check`.

## Q9 pnpm-workspace and Turbo
- Packages: `apps/*`, `packages/*`, `tooling/*`.
- `enablePrePostScripts: true`.
- `publicHoistPattern`: `'*@vitest/coverage-istanbul*'`, `'*prettier-plugin-tailwindcss*'`.
- `overrides`: `@deck.gl-community/layers ~9.2.8`, `@internationalized/date ~3.12.1`.
- `patchedDependencies`: geodesy@2.4.0.
- `linkWorkspacePackages: false`.
- `nodeOptions: --max-old-space-size=16384`.
- `allowBuilds`: `@parcel/watcher, esbuild, lefthook, puppeteer, sharp, sleep` (all true).
- There is no `onlyBuiltDependencies`, no `catalog`, and no `minimumReleaseAge`.
- Root: `packageManager pnpm@12.21.0`, engines node >=24 and pnpm >=12.
- `.npmrc` contains only `registry` and `fund=false`.
- Root scripts delegate to Turbo: `format`, `format:check`, `check`, `lint`, `lint:package`, `pre-build`, `build`, `typecheck`. `lint:fs`, `lint:deps`, `lint:rac` and `typecheck:scripts` are root-only.
- `turbo.json`: `check` dependsOn `license`; `format` and `format:check` dependsOn `license` (cache false); `lint` and `lint:package` are empty tasks.

## Q10 editor and other Prettier users
- `.vscode/settings.json`: default formatter `biomejs.biome`, formatOnSave true, and `source.organizeImports.biome` on save. `[css]` and `[tailwindcss]` both use `esbenp.prettier-vscode`. json/js/jsx/ts/tsx use Biome, markdown uses `yzhang.markdown-all-in-one`, and xml uses `redhat.vscode-xml`.
- `.vscode/extensions.json` recommends `biomejs.biome`, `bradlc.vscode-tailwindcss`, `clinyong.vscode-css-modules`, `editorconfig.editorconfig`, `esbenp.prettier-vscode` and others.
- `packages/icons` has a `prettier` ^3.7.4 devDependency, and its SVGR config sets `prettier: false` (script uses `--no-prettier`). Prettier is not otherwise used there.
- `.prettierignore` and `.prettierrc*` do not exist. There is no ESLint config in use and no `.biomeignore`. `.editorconfig` exists (see Q11). `.git-blame-ignore-revs` does not exist.

## Q11 editorconfig, widths
- `.editorconfig`: `[*]` root=true, indent_style=space, indent_size=2, end_of_line=lf, charset=utf-8, trim_trailing_whitespace=true, insert_final_newline=true; `[*.md]` trim_trailing_whitespace=false. There is no `max_line_length`, quote setting or per-glob section beyond md.
- Prettier resolves to `printWidth` 80 for CSS (default; the config sets none).
- Biome `lineWidth` is 80.

## Q12 tooling/* layout
- biome-config (v1.1.1), eslint-config (0.1.4), typescript-config (0.1.4), vitest-config (0.1.6) and prettier-config (0.2.1) are all Apache-2.0, `type: module`, public, `sideEffects: false`, with README, CHANGELOG and catalog-info.yaml. All share the same script set: `check`, `format`, `format:check`, `lint`, `lint:package` (`pnpm publint`), `license`, `constellation-tracker`.
- Exports and files:
  - biome-config: exports ./analyzer, ./formatter and ./linter (json files).
  - typescript-config: many subpath exports plus files `./tsc/**` and `./bundler/**`.
  - vitest-config: dom, no-dom and mocks.
  - eslint-config: no exports, a placeholder.
- No tooling config package has a LICENSE file. All were created in commit 0d664670 "create tooling workspace".
- They are picked up by the `tooling/*` workspace glob, so Turbo runs their scripts. `lint:package` is a per-package publint. ls-lint requires kebab-case file names (the `ignore` list excludes .changeset, .github, apps/docs and others). `lint:deps` is syncpack, which applies `^` ranges by default. `lint:rac` (`scripts/rac-deps.ts`) checks react-aria-family version consistency. Config packages have no `index` script or barrels.
- Constellation-tracker keeps catalog-info.yaml versions in sync (`changeset:version` runs it).

## Q13 docs index
- `apps/docs/.index.json` (version 1.0) entry for prettier-config:
  - `source`: `tooling/prettier-config/prettier.config.js`
  - `doc`: `apps/docs/content/docs/tooling/prettier-config.mdx`
  - `entities`: `["config"]`
- The actual page is `apps/docs/content/docs/tooling/prettier-config/index.mdx` (it has its own `meta.json` with `pages: ["index","..."]`). `prettier-config.mdx` does not exist.
- biome-config entries map to per-file docs: analyzer.json -> `biome-config/analyzer.mdx`, formatter.json -> `formatter.mdx`, linter.json -> `linter.mdx`, package.json -> `biome-config/index.mdx`.
- eslint-config: `package.json` -> `tooling/eslint-config.mdx`, which also does not exist (the real page is `eslint-config/index.mdx`).
- `scripts/validate-docs-index.js` currently reports 37 errors and 126 warnings repo-wide, and it is not referenced by CI or package.json.
- `tooling/meta.json` is `{"title":"Tooling","pages":["..."]}`. Each tool dir has a `meta.json` with `title` and `pages`.
- Links to the Prettier page:
  - `biome-config/formatter.mdx` (line 310) and `biome-config/index.mdx` (line 151): `[Prettier Configuration](../prettier-config)`.
  - `eslint-config/index.mdx` line 59: "Prettier configuration (also deprecated in favor of Biome)".
- The prettier page frontmatter has `deprecated: false`. The eslint page has `deprecated: true` plus a "> **Deprecated**" banner.
- Neither the Prettier page nor the ESLint page lists a Prettier-specific section for CSS.

## Q14 Prettier mentions outside the design packages
- Root `ARCHITECTURE.md`:
  - line 41: "Shared Prettier config — still used for CSS in design-toolkit and design-foundation"
  - line 89: tooling list
  - line 132: "prettier-config (still consumed for CSS formatting)"
  - line 204: "Prettier + prettier-plugin-tailwindcss for CSS in design-toolkit and design-foundation only"
- design-foundation `ARCHITECTURE.md` line 148: "Prettier for CSS-oriented formatting". design-toolkit `ARCHITECTURE.md` line 152: "Prettier for CSS/Tailwind formatting".
- Root `AGENTS.md` line 78: "For CSS-heavy packages, use the repo/package scripts rather than running Prettier directly." The package-level AGENTS.md files do not mention Prettier.
- `openspec/config.yaml` lines 56-57: "Prettier + prettier-plugin-tailwindcss for CSS in design-toolkit and design-foundation only".
- `.agents/skills/accelint-api-docs/SKILL.md` line 124 lists prettier-config under tooling/.
- `EPISTEMIC-MAP.md` mentions it. `pnpm-workspace.yaml` has the hoist pattern. Both design `catalog-info.yaml` files list it.
- `openspec/specs/api-doc-generation` and `docs-content-structure` list prettier-config among the tooling docs.
- Archived changes mention it incidentally.
- `.agents/ecosystem.md`, `react.md`, `components.md`, `documentation/*` and the root `package.json` do not mention Prettier.

## Q15 changesets
- `.changeset/config.json`: changelog `@changesets/cli/changelog`, `commit: false`, `fixed: []`, `linked: []`, `access: public`, `baseBranch: main`, `updateInternalDependencies: patch`, `ignore: []`, `privatePackages: {version:false, tag:false}`.
- The only changeset on disk is `tidy-classes-sort.md`, added in HEAD commit 47201ea7: `'@accelint/design-foundation': patch` and `'@accelint/design-toolkit': patch`. The text says it reorders Tailwind classes inside `@apply` in the shipped CSS so custom tokens (fg-*, bg-*, spacing) sort with built-in utilities, and that the source text changes while compiled CSS is unchanged.
- New-package precedent: prettier-config's changelog 0.1.0 reads "Minor Changes - eba7ce9: Initial release."
- `documentation/workflows.md` says a changeset is required when `src/*` or output-affecting config changes (`pnpm changeset`), and explains semver.
- Release flow: `release.yml` on ubuntu-latest, with an npm token written to `.npmrc`.

## Q16 OpenSpec changes
- `oxfmt-config-design-migration` (untracked) has `.openspec.yaml` (schema spec-driven, created 2026-12-09) and `questions.md` only. There is no proposal, design, specs or tasks yet.
- `refactor-light-dark-css` (not archived):
  - Proposal: generate `light-dark()` tokens in `generate-tokens.mjs`.
  - Touches `generate-tokens.mjs`, `themes.css` (generated) and `theme-provider.tsx`.
  - Capability: `css-light-dark-tokens`.
  - All tasks are `[x]` (task 4.4 notes themes.css grew to 377 lines because of multi-line `light-dark()` formatting).
  - Its spec "Output simplified variant blocks" has the `@variant dark/light` blocks defined statically in index.css.
- `add-select-cascade`: Tree cascade selection (design-toolkit component work). I found no CSS or `.css` references in its markdown files. tasks.md is 328 lines, with 5 checked and 10 unchecked boxes by my count (tasks.md not read in full).
- `table-option-passthrough`: TanStack option passthrough for Table (no CSS references). tasks.md is 77 lines. By a grep count, `[x]` has 0 matches and `[ ]` has 15.
- `beta-experimental-releases` and `converge-map-store-duplicate-evaluations` also exist in changes/.
- `openspec/config.yaml` mentions formatting only at lines 56-62 (Biome 2, Prettier for CSS, lefthook pre-commit `check` + `format:deps`) and line 258 (gate: build, test, lint, format).
- No spec under `openspec/specs` contains requirements about CSS formatting or Prettier beyond the two tooling-doc lists above. `specs/INDEX.md` has 21 capabilities, and `css-light-dark-tokens` is not yet in it.

## Q17 compiled CSS and VRT
- `tsdown.config.ts` in both design packages does not compile CSS. It copies `src/**/*.css` to `dist` verbatim via `rollup-plugin-copy` (`flatten:false`, hook writeBundle) and marks `/\.css$/` as external. Foundation adds `pkg['./styles'] = './dist/index.css'`. The toolkit uses `exports: true`.
- design-toolkit has `postcss.config.mjs` with `@accelint/postcss-tailwind-css-modules` (it wraps `group/` and `peer/` classes in `:global()` for `*.module.css`). Its `vite.config.ts` uses `@tailwindcss/vite`.
- Prettier's output changes dist CSS only as whitespace/`@apply` order (byte diff of `dist/**/*.css` before and after would show it). I found no existing test that compares compiled CSS output; `@tailwindcss/cli` is a devDependency in both packages.
- design-toolkit has `.storybook/` (`preview`: `storybook dev -p 6006`; `build-storybook`), about 72 stories, and unit tests in `src` (`vitest --dir=src`). Visual regression is in `apps/next` (`pnpm visual`, `visual:update`, vitest `--project=visual`, about 98 `*.visual.tsx` files) and runs via the `visual-regression.yml` workflow (Playwright chromium, ubuntu-latest). `visual-regression-update.yml` pushes updated baselines to the branch.

## Q18 oxfmt docs and tested behavior (v0.82.0)
Config files and discovery:
- Auto-discovered file names are `.oxfmtrc.json`, `.oxfmtrc.jsonc`, `oxfmt.config.ts` and `oxfmt.config.mts`. `-c/--config` also accepts .cts/.js/.mjs/.cjs. The nearest config to each file wins, and configs are not merged.
- Having both `.oxfmtrc.json` and `oxfmt.config.ts` in one dir is an error (I reproduced "Both ... found").
- The docs do not document `extends`. I tested a `oxfmt.config.mts` that does `import base from '@acc/oxfmt-config/config'` and spreads it with a merged `sortTailwindcss` plus a local `stylesheet`; it worked (zero diff on 65 files). A `.ts` config in a CommonJS package failed with "Cannot use import statement outside a module"; the real packages are `type: module`.
- JSON configs cannot import. `stylesheet` and `config` paths resolve relative to the oxfmt config file.
- `.editorconfig` is a fallback for end_of_line, indent_style, indent_size, max_line_length, insert_final_newline. Only the nearest .editorconfig is read and `root=true` is ignored.

Tailwind sorting:
- `sortTailwindcss` options: `stylesheet`, `config`, `attributes` (`[]`, exact match, regexes unsupported), `functions` (same), `preserveWhitespace`, `preserveDuplicates`. It applies to JS/TS/HTML/Vue/Svelte/CSS/SCSS/Less.
- `@apply` is sorted only when `"@apply"` is in `attributes`. Without it, a mis-ordered `@apply` was left unchanged in my probe.
- Tailwind loading, key finding:
  - With the real design-foundation `stylesheet`, sorting only worked after the stylesheet's `@import` dependencies (`tailwindcss`, `@fontsource-variable/*`) were resolvable.
  - Before I installed the fontsource packages, a deliberately mis-ordered `@apply` was not reordered at all and no error was shown, so a "0 diff" result was vacuous.
  - After installing them, oxfmt's output matched Prettier on my probe: `@apply flex items-center bg-interactive-muted p-xs px-l fg-primary-bold;`
  - With no `stylesheet`, order differs: custom tokens sort wrongly and 57 of 65 toolkit files would change.
- A regex entry in `attributes` and `requirePragma`/`insertPragma` are accepted without any error. `--migrate=prettier` reports `"requirePragma" is not supported, skipping...` and the pragma options have no effect. A mis-ordered `@apply` in a file without a pragma is still sorted.

Formatting results (my copies of all 69 files, `printWidth: 80`, `singleQuote: true`, stylesheet + attributes `['className','classNames','@apply']`, functions `['clsx']`, deps installed):
- `oxfmt --check` reported zero changes for design-foundation (4 files, including generated themes.css) and design-toolkit (65 files).
- With the oxfmt default `printWidth` 100, 9 toolkit files and foundation `index.css`/`themes.css` would change. With `singleQuote` left unset, 13 toolkit files change.
- Sorting off or `@apply` not in `attributes` also gave 0 diff on existing files (they are already sorted), so only the mis-ordered probe distinguishes behavior.
- `composes`, `:global()`, `@utility foo-*`, `@variant`, `@layer` and `light-dark()` in my probe file kept their meaning. Quote style inside strings changed to single quotes (`background-color: 'x'`), the same as Prettier.
- `oxfmt` also sorts `package.json` by default (`sortPackageJson` enabled; migrate sets it to false).

CLI:
- Flags: `--check`, `--write` (default), `--list-different`, `--no-error-on-unmatched-pattern`, `--migrate=prettier|biome`, `-c/--config`, `--init`, `--lsp`, `--stdin-filepath`, `--disable-nested-config`, `--ignore-path`, `--with-node-modules`, `--threads`.
- With no path argument it formats the current directory. Quote globs. A `!` prefix excludes.
- `.gitignore` and `.prettierignore` in the cwd are read (`.prettierignore` is global; ignored files still format if named explicitly, except `.prettierignore` and `ignorePatterns` matches). `ignorePatterns` are gitignore-style, relative to the config dir. `.git`, `node_modules` and lockfiles are skipped by default.
- `--migrate=prettier` on a standalone `prettier.config.mjs` I wrote (same content as the repo's merged config) produced `.oxfmtrc.json` with `printWidth: 80`, `sortTailwindcss.{stylesheet,functions,attributes}`, an override with `singleQuote: true`, and `sortPackageJson: false`. It reported "`requirePragma` is not supported" and that logic in the prettier config is evaluated statically.
- Docs state CSS/SCSS/Less (also .pcss, .postcss) are formatted natively in Rust. `.module.css` is not listed separately. `printWidth` default is 100, `tabWidth` 2, `singleQuote` false, `trailingComma` all.

## Q19 distribution
- `oxfmt` 0.82.0 (published 2026-12-07), license MIT, engines node `^20.19.0 || >=22.12.0`, bin `oxfmt`, one dependency (`tinypool` 2.2.0), no `scripts` (no postinstall).
- Optional peer deps: `svelte`, `vite-plus`, `@astrojs/compiler-rs`.
- Native binaries come as 19 optionalDependencies `@oxfmt/binding-<platform>` (darwin x64/arm64, linux x64/arm64/arm/riscv64/ppc64/s390x in gnu and musl variants, win32 x64/ia32/arm64, android, freebsd, openharmony). The ones I inspected (darwin-arm64, linux-x64-gnu) have `os`/`cpu` fields (`libc` for linux) and no install scripts, so I found no sign it needs a pnpm `allowBuilds` entry (not tested under this repo's pnpm settings).
- Release cadence: roughly weekly (0.67.0 on 2026-09-07 through 0.82.0 on 2026-12-07; 84 versions since 0.0.0 on 2025-09-10). It is still 0.x.
- The oxfmt docs say it "uses the same sorting algorithm as `prettier-plugin-tailwindcss`". In my tests it reproduced the existing Prettier-sorted order on all 69 files and on my probe, when the stylesheet imports resolved. Details of the stylesheet/theme loading in the docs are minimal.

## Q20 current state of the change and tickets
- `openspec/changes/oxfmt-config-design-migration/` has `.openspec.yaml` and `questions.md` only.
- `tickets/` (untracked) has `oxfmt-config-and-design-migration.md` (PATH-NNN, status Not Started, medium priority) and `deprecate-prettier-config.md` (PATH-NNN+1, low priority, depends on the first).
- PATH-NNN covers the new public package `@accelint/oxfmt-config`, migrating both design packages, a spike first, zero class-order diff with a no-stylesheet control, `printWidth` recorded explicitly, pragma handling, editor/docs/changeset updates, and the full verification gate. Its open questions line up with Q18 above.
- PATH-NNN+1 covers deprecating `@accelint/prettier-config` (README notice, docs banner, catalog lifecycle, changeset, manual `npm deprecate` by a human).
- No proposal, design, specs or tasks exist.

## Q21 VS Code
- Extension ID `oxc.oxc-vscode` (v1.64.2, publisher oxc). It is on the VS Code Marketplace and Open VSX.
- The documented formatter setting is `"editor.defaultFormatter": "oxc.oxc-vscode"`. The extension runs `oxfmt --lsp` and requires a local oxfmt install: it searches `node_modules` unless `oxc.path.oxfmt` is set.
- Config: `oxc.fmt.configPath` is optional; otherwise it auto-discovers (nested lookup on, `oxc.fmt.disableNestedConfig` turns it off). `.oxfmtrc.json` and `.oxfmtrc.jsonc` are registered as jsonc.
- Activation events include `onLanguage:css`, `scss` and `less`. `tailwindcss` is not among them (that language ID comes from bradlc.vscode-tailwindcss), and the docs do not describe any Tailwind-specific handling. Whether it formats `tailwindcss`-language files is not verified.

## Q22 agent docs and ignore files
- Root `AGENTS.md` (approval gates):
  - Adding or upgrading a dependency needs approval.
  - Changing a published API, `tooling/*` or root configs needs approval, as does publishing.
  - Changesets are required when source changes.
  - Run the gate: build, typecheck, test, lint, format.
  - Check `apps/docs/.index.json` before docs changes.
  - Run `pnpm indexer`, not hand-edited barrels.
  - Read `.agents/outline.md` first (it links ecosystem.md, react.md, components.md; none mention Prettier, changesets or shared config packages).
- design-toolkit `AGENTS.md` line 11: "Preserve React Aria accessibility semantics and the CSS Modules/Tailwind pipeline when changing components or styling." design-foundation `AGENTS.md`: treat token/variant JSON as source of truth; regenerate emitted artifacts; preserve variant ordering; validate styling changes through downstream consumers. Neither says anything about formatters.
- Both package ARCHITECTURE.md files mention Prettier only in "Code Quality Tools".
- Ignore files that exist: `.gitignore` (node_modules, dist, build, .turbo, coverage, storybook-static, `.agents/*` except skills, `.auditkit` worktrees). No `.prettierignore`, `.biomeignore` or `.git-blame-ignore-revs`. Biome relies on `vcs.useIgnoreFile`.
- `.gitattributes` forces `eol=lf` for js/jsx/ts/tsx/mjs/json/md and not css.

## Not verified
- CPU architecture of the GitHub-hosted runners.
- Whether oxfmt installs cleanly under this repo's pnpm 12 settings (I used npm in /tmp).
- Whether the VS Code extension formats `tailwindcss`-language files.
- Compiled-CSS equivalence (I only compared source formatting).
- Full contents of the add-select-cascade and table-option-passthrough task lists.

<!-- qrspi:complete -->
