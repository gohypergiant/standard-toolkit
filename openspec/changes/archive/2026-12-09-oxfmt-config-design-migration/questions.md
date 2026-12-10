Snapshot: 2026-12-09T16:20:48Z @ 47201ea7

# Research Questions

1. In `tooling/prettier-config`, what options does the exported base config set (plugins, `requirePragma`, per-file overrides for CSS and CSS Modules, `singleQuote`, `printWidth` or other output-affecting options)? Which entry points does the package export? What do its `package.json`, `catalog-info.yaml`, README, LICENSE and `files` list contain? Which workspace packages depend on it?

2. In `packages/design-toolkit` and `packages/design-foundation`, what does each `prettier.config.js` contain? What are the exact values of `tailwindAttributes`, `tailwindFunctions` and `tailwindStylesheet`? Does any entry use a regex? How does each file resolve the stylesheet path, and what does that path point to?

3. How does `packages/design-foundation/src/index.css` define the Tailwind v4 setup? Which `@import`, `@theme`, `@utility`, `@variant`, `@layer` and `@plugin` constructs does it use, and how do the custom `fg-*`, `bg-*` and spacing tokens get defined? Which of these files are generated and which are hand-written?

4. Across the CSS files in `packages/design-toolkit/src` and `packages/design-foundation/src` (about 69 files), how many use `@apply`? How many are CSS Modules (`*.module.css`)? Which use `composes`, `:global`, `light-dark()`, `@theme`, `@utility`, `@variant` or `@layer`? Which files, if any, contain a Prettier pragma comment?

5. In `packages/design-toolkit/package.json` and `packages/design-foundation/package.json`, what do the `check`, `format`, `format:biome`, `format:biome:check`, `format:check`, `format:prettier` and `format:prettier:check` scripts run? What globs do they use? What do the Prettier-related devDependencies look like, and how are they referenced (`workspace:*`, catalog or version range)?

6. In `packages/design-foundation`, what do `scripts/generate-tokens.mjs` and `scripts/generate-variants.mjs` write, and where? How do the `generate` and `build` scripts order the license, token and variant steps and the format step? Is the generated token stylesheet tracked in git? How does it lay out `light-dark()` values and multi-line declarations? Which formatter is responsible for that layout today?

7. What does each of `packages/design-toolkit/biome.json`, `packages/design-foundation/biome.json` and the root `biome.json` set for CSS formatting and file includes/ignores? How does Biome's `useSortedClasses` rule (attributes, functions) work today? Which files does Biome's `format` and `check` cover in each package, and do any of them overlap with the CSS files Prettier covers?

8. How does `lefthook.yml` define the pre-commit hook? Which root and per-package scripts does it call, does it stage the fixed files, and which globs does it filter on? Which CI workflow files under `.github/workflows` run `format:check`, `check`, `lint`, `build` or `pre-build`? On which operating systems and architectures do they run?

9. What does `pnpm-workspace.yaml` contain? Cover `publicHoistPattern` entries (including the `prettier-plugin-tailwindcss` one), `onlyBuiltDependencies`, `allowBuilds` or other install-script allowlists, `catalog` entries, `minimumReleaseAge` or similar supply-chain settings, and package globs (including whether `tooling/*` is included). Which root `package.json` scripts and Turbo tasks (`turbo.json`) invoke format, check, lint and `lint:package` across packages?

10. What settings do `.vscode/settings.json` and `.vscode/extensions.json` have for `[css]`, `[tailwindcss]`, default formatters, format-on-save, code actions and recommended extensions? Which other file types in the repo use Prettier (for example `packages/icons` with SVGR)? Is any other tooling configured to use Prettier (ESLint configs, `.editorconfig`, `.prettierignore`, `.prettierrc*`)?

11. What does the repo's `.editorconfig` set (indent style and size, `max_line_length`, quote or line-ending settings, per-glob sections)? What `printWidth`, if any, does the current Prettier config resolve to for CSS files? What do the `biome.json` files use for `lineWidth`?

12. How are the existing shared config packages in `tooling/*` (`biome-config`, `eslint-config`, `prettier-config`, `typescript-config`, `vitest-config`) laid out? Compare their `package.json` fields (`name`, `version`, `license`, `repository`, `publishConfig`, `exports`, `files`, `type`), license headers, README, `catalog-info.yaml` and CHANGELOG. How do they get indexed, built, linted with `lint:package` (publint), and picked up by the `lint:fs`, `lint:deps` and `lint:rac` scripts?

13. How do `apps/docs/.index.json` entries map sources to docs pages? Look at the `prettier-config` entry in particular (the `source` and `doc` paths, and the mismatch between the `.mdx` path it names and the actual docs file location), and the entries for `biome-config` and `eslint-config`. What do the `apps/docs/content/docs/tooling` directory and its `meta.json` or navigation files look like? Which docs pages link to the Prettier page?

14. Which files outside the two design packages mention Prettier (root `ARCHITECTURE.md`, both packages' `ARCHITECTURE.md` and `AGENTS.md`, `openspec/config.yaml`, `catalog-info.yaml` files, `.agents/*`, docs pages for Biome and ESLint, `documentation/*`, root `package.json`)? What does each statement say about CSS formatting?

15. How does `.changeset` work in this repo (`config.json`, `fixed` or `linked` groups, ignore lists)? What conventions do existing changesets follow for a new package's initial release? What is the recent changeset that reordered `@apply` classes for custom tokens, and which packages and bump levels does it use? What does `documentation/workflows.md` say about changesets?

16. What are the proposal, design, specs and task lists of the OpenSpec changes `refactor-light-dark-css`, `add-select-cascade`, `table-option-passthrough`, and the untracked `oxfmt-config-design-migration` under `openspec/changes`? Which CSS files, generator scripts and capabilities does each touch? What does `openspec/config.yaml` say about formatting, and which spec files under `openspec/specs` mention Prettier or CSS formatting?

17. How does the compiled CSS get produced for each design package (`tsdown.config.ts`, `postcss.config.mjs`, `packages/postcss-tailwind-css-modules`, the `./styles` export, `dist/index.css`)? Which scripts or tests could compare compiled output before and after a source change? Which visual-regression and Storybook setups exist for design-toolkit, and how do they run?

18. In the official oxfmt documentation (oxc.rs) and the `oxfmt` npm package, what are the following? The config file formats and discovery rules (`.oxfmtrc.json`, `oxfmt.config.ts`), whether config can be extended or imported from a package, and how paths such as `stylesheet` resolve. The behavior of `sortTailwindcss` (`stylesheet`, `attributes`, `functions`, `preserveWhitespace`) for CSS, SCSS and Less files, including `@apply`. How CSS, `@theme`, `@utility`, `@variant`, `@layer`, `light-dark()`, `composes` and `:global` are formatted. Which Prettier options are supported or unsupported (`requirePragma`, `insertPragma`, `singleQuote`, `printWidth` and its default, overrides, and regex-based entries). How `--migrate prettier` behaves. How `ignorePatterns` and file arguments select files. The CLI flags (`--check`, `--write`, `--list-different`, `--no-error-on-unmatched-pattern`).

19. How is the `oxfmt` package distributed (platform-specific optional dependencies, a postinstall script, native binaries)? Which platforms and architectures does it support, which Node versions does it need, what are its current published version and release cadence, and does it require an install-script allowlist entry under pnpm? What license does it have? How does it relate to `prettier-plugin-tailwindcss` in how it sorts classes (same algorithm, how it reads the Tailwind v4 stylesheet, known differences)?

20. In the OpenSpec change `oxfmt-config-design-migration` and the `tickets/` directory, what artifacts exist so far, and what do they say about the current state of the work?

21. Which editor extensions provide oxfmt support in VS Code (the extension ID, the `editor.defaultFormatter` value, how it finds the config file, and which language IDs such as `css` and `tailwindcss` it supports)? How does it handle Tailwind CSS files?

22. What do `AGENTS.md`, `.agents/outline.md` and its linked pages say about shared config packages, documentation, changesets and Tailwind or CSS conventions? What do the `AGENTS.md` and `ARCHITECTURE.md` of both design packages say about formatting, CSS, and the verification gate? Which ignore files (`.gitignore`, `.biomeignore`, `.prettierignore`) and `.git-blame-ignore-revs` exist today?

<!-- qrspi:complete -->
