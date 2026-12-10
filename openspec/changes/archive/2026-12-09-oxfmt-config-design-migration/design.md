---
change: oxfmt-config-design-migration
created_at: "2026-12-09T18:17:08Z"
started_at: "2026-12-09T20:08:16Z"
completed_at: "2026-12-09T23:58:42Z"
specs_touched: []
decisions:
  - id: D1
    choice: Run a gated spike in the repo first (real pnpm 12 install, real stylesheet, control run, mis-ordered @apply); stop and escalate if class order differs from Prettier
    rationale: The research ran in /tmp under npm, and oxfmt fails silently (no sort) when stylesheet imports do not resolve, so a zero diff could be vacuous
    alternatives: [Trust the /tmp result]
  - id: D2
    choice: Shared base exported from @accelint/oxfmt-config; each package has an oxfmt.config.ts that spreads it and sets its own stylesheet, attributes and functions
    rationale: JSON configs cannot import and the shared package cannot know the stylesheet path; the pattern worked in testing though undocumented upstream
    alternatives: [Duplicate .oxfmtrc.json per package, Commit --migrate output as-is]
  - id: D3
    choice: Base sets printWidth 80, singleQuote true, sortPackageJson false and Tailwind sorting on, all explicit
    rationale: 80 matches today's resolved Prettier width and Biome lineWidth, giving zero reformat diff; sortPackageJson false stops oxfmt reordering package.json
    alternatives: [Adopt printWidth 100, Scope singleQuote to CSS overrides]
  - id: D4
    choice: Replace pragmas with explicit CSS-only globs plus ignorePatterns, and document the difference
    rationale: requirePragma is unsupported, and explicit globs keep Biome and oxfmt disjoint and protect package.json
    alternatives: [Run oxfmt with no path, Reuse .prettierignore]
  - id: D5
    choice: Replace format:prettier[:check] with format:css[:check], which invoke oxfmt, and wire them in where Prettier sits; keep generate ending in format and leave lefthook and CI unchanged
    rationale: CSS-specific names accurately describe the scripts while preserving the existing gates, and the generated token output was stable under oxfmt in research
    alternatives: [format:oxfmt[:check], Lefthook glob filters]
  - id: D6
    choice: Retain the prettier-plugin-tailwindcss public-hoist pattern because unchanged @accelint/prettier-config requires it; do not add an allowBuilds entry for oxfmt; packages/icons keeps its Prettier devDependency
    rationale: The published Prettier config still depends on the plugin, and the spike showed oxfmt needs no install-script allowlist entry
    alternatives: [Remove the required hoist pattern, Pre-emptively allowlist oxfmt]
  - id: D7
    choice: Use oxc.oxc-vscode as default formatter for [css] and [tailwindcss] and recommend it; drop esbenp.prettier-vscode unless another language needs it
    rationale: The extension runs oxfmt --lsp from local node_modules and auto-discovers the nearest config
    alternatives: [Keep Prettier in the editor]
  - id: D8
    choice: Verify compiled CSS by diffing dist/**/*.css and compiling with the Tailwind CLI before and after; run Storybook and visual regression only if a diff is accepted
    rationale: No existing test compares compiled CSS output
    alternatives: [Visual regression only]
---

# Design

## Context

See proposal.md for motivation and scope.

### Current State

- `tooling/prettier-config/prettier.config.js` sets `plugins: [prettier-plugin-tailwindcss]`, `requirePragma: true`, and an override for `*.css`/`*.module.css` with `requirePragma: false`, `singleQuote: true`. It sets no `printWidth`, so CSS resolves to 80.
- design-toolkit and design-foundation each have `prettier.config.js` spreading that base and adding `tailwindAttributes: ['className','classNames','@apply']`, `tailwindFunctions: ['clsx']` and `tailwindStylesheet` (`../design-foundation/src/index.css` and `./src/index.css`). No regex entries.
- The foundation runtime compilation entry, `src/index.css`, retains required font imports, the wildcard `@theme` reset, and runtime/base CSS. It imports `src/theme.css` after that reset and declares only `@source inline('relative')` at the entry level. `src/theme.css` owns the shared Tailwind directives, generated token/variant imports, shared inline sources, and custom `@utility` definitions. Oxfmt loads `theme.css` to derive custom utility order, while the runtime compile uses the identical shared context.
- Scripts in both packages: `check` = `biome check --write . && format:prettier`; `format` = biome format + `format:prettier`; `format:check` = biome check + `format:prettier:check`; Prettier globs are `./src/**/*.css`.
- Biome's CSS formatter is off in both packages and the root has no CSS include, so Biome and Prettier never overlap. Biome `useSortedClasses` (TSX) is unaffected.
- design-foundation `generate` = tokens, variants, license, then `format`. `generate-tokens.mjs` writes `light-dark(...)` on one line; the format step (Prettier today) breaks it multi-line. Generated `tokens.css`, `themes.css`, `variants.css` are tracked.
- 69 tracked CSS files: 65 CSS Modules, 4 foundation files; 66 use `@apply`; 0 use `composes`; 1 uses `:global`. No Prettier pragmas anywhere.
- lefthook pre-commit runs `pnpm run check && pnpm run format:deps` with `stage_fixed: true` and no glob. CI (`ubuntu-latest`) runs `format:check`.
- `pnpm-workspace.yaml`: `publicHoistPattern` includes `*prettier-plugin-tailwindcss*`; `allowBuilds` is an explicit allowlist; no catalog, no `minimumReleaseAge`.
- `.vscode/settings.json` maps `[css]` and `[tailwindcss]` to `esbenp.prettier-vscode`.

### Research evidence (oxfmt 0.82.0, copies of all 69 files)

- With `printWidth: 80`, `singleQuote: true`, the minimal `theme.css` stylesheet, and its `@import` dependencies installed: oxfmt's check passes for all 65 toolkit CSS Modules, and the generated `themes.css` is byte-identical after collapsing and reformatting.
- Pitfall: using the complete runtime `index.css` as the stylesheet causes oxfmt's sorter to leave class lists unsorted. A Tailwind-specific `theme.css` avoids its font imports and wildcard resets. With no stylesheet, 57 of 65 toolkit files change.
- Native CSS `@apply` directives are sorted whenever `sortTailwindcss` is enabled. The `attributes` list controls markup attributes and does not disable native CSS `@apply` sorting.
- `requirePragma`/`insertPragma` are accepted but ignored; regex entries in `attributes` are accepted but unsupported. Default `printWidth` is 100 (9 toolkit files plus foundation `index.css`/`themes.css` would change); leaving `singleQuote` unset changes 13 files.
- `sortPackageJson` is on by default. `.oxfmtrc.json` cannot import; an `oxfmt.config.mts`/`.ts` in a `type: module` package can import and spread a base config (worked in test). Configs are not merged; nearest wins; `stylesheet` resolves relative to the config file.

### Desired End State

```
 @accelint/oxfmt-config  (base: sortTailwindcss on, singleQuote, printWidth 80)
        ^                      ^
        | import+spread        | import+spread
 design-foundation       design-toolkit
 oxfmt.config.ts         oxfmt.config.ts
  stylesheet ./src/theme.css   stylesheet ../design-foundation/src/theme.css
        |                      |
        v                      v
   oxfmt "./src/**/*.css"  (Biome keeps TS/TSX/JSON; CSS off in Biome)

 design-foundation/src
   index.css --> runtime Tailwind compilation entry: fonts, wildcard reset,
                 import of theme.css, entry-level @source inline('relative'), runtime/base CSS
   theme.css --> shared Tailwind sort and runtime context: directives, generated imports,
                 shared sources, and @utility vocabulary

 package scripts
   format:css / format:css:check --> oxfmt write/check
```

The CSS script names change to `format:css` and `format:css:check`; their gating roles, lefthook flow, and CI steps are unchanged. Class order in all 69 files is unchanged.

## Goals / Non-Goals

**Goals:**
- Identical `@apply` order and CSS layout (zero diff) with a non-vacuous proof.
- A shared, explicit base config so no output-affecting option relies on oxfmt defaults.
- `theme.css` provides the shared Tailwind context for Oxfmt and runtime compilation, while `index.css` remains the runtime entry for fonts, wildcard reset, entry-level source, and runtime/base CSS.
- A stable generate-then-format loop for the foundation tokens.
- A single shared Tailwind context without duplicate directives, imports, or custom utilities.

**Non-Goals:**
- Inventing an `extends` mechanism or contributing upstream to oxfmt.
- Changing the compiled-CSS pipeline (tsdown copies CSS verbatim; no PostCSS change).

## Patterns to Follow

- Other `tooling/*` packages (`biome-config`, `typescript-config`) for `package.json` fields, license header, README, `catalog-info.yaml`, `lint:package` (publint).
- `apps/docs/.index.json` biome-config entries for docs mapping (use the real `index.mdx` path, not the mismatched prettier entry).

## Patterns to Avoid

- Do not hand-edit generated barrels or generated token CSS; regenerate.
- Do not point `stylesheet` at `dist/index.css` (build output) or `src/index.css` (the full runtime stylesheet).
- Do not rely on `--migrate=prettier` output unreviewed.

## Resolved Decisions

### Decision 1: Spike first, with a gate

**Choice:** Before building, rerun the experiment inside the repo (real pnpm 12 install, real `theme.css` stylesheet, all CSS files) including a control run without `stylesheet` and a deliberately mis-ordered `@apply`. If sorting does not match Prettier, stop and escalate (upstream issue or keep Prettier).
**Rationale:** The research ran in `/tmp` under npm; install behavior under repo settings and the silent no-sort failure mode are unverified.
**Alternatives:** Trust the `/tmp` result (rejected: vacuous-zero-diff risk).

### Decision 2: Shared base via a TS/ESM config import

**Choice:** `@accelint/oxfmt-config` exports a base object from `./config`; each package has `oxfmt.config.ts` that spreads it, merges `sortTailwindcss` (base fields plus local `stylesheet`, markup `attributes`, `functions`) and sets nothing else. Packages are `type: module`. Both configs point to foundation's `src/theme.css`, not its complete `src/index.css`.
**Rationale:** JSON configs cannot import and the shared package cannot know the stylesheet path. oxfmt can correctly sort the design system's custom utility classes only from the Tailwind-specific stylesheet; the complete stylesheet's font imports and wildcard resets cause its class-order loader to return no ordering. The pattern worked in testing, though undocumented upstream.
**Alternatives:** Duplicate `.oxfmtrc.json` in each package (no shared config, defeats the package); `--migrate` output committed as-is (carries Prettier-isms, `sortPackageJson: false` must be kept deliberately); use `index.css` as the stylesheet (rejected: the non-vacuous ordering control fails).

### Decision 3: Explicit options

**Choice:** Base sets `printWidth: 80`, `singleQuote: true`, `sortPackageJson: false`, and Tailwind sorting enabled. Add `sortPackageJson: false` because oxfmt would otherwise reorder `package.json`, which Biome/syncpack own.
**Rationale:** 80 matches today's resolved Prettier width, Biome `lineWidth` and the repo's editorconfig (no `max_line_length`), producing zero reformat diff. Oxfmt's 100 default would reformat 11 files.
**Alternatives:** Adopt 100 (larger diff, no benefit); scope `singleQuote` to CSS overrides (all files oxfmt formats here are CSS, so a top-level value is simpler; revisit if non-CSS files are added).

### Decision 4: File selection replaces pragmas

**Choice:** oxfmt scripts pass explicit globs (`"./src/**/*.css"`) and the package configs add `ignorePatterns` for anything else; drop the `requirePragma` behavior and document it as a known difference.
**Rationale:** Pragmas are unsupported. Explicit CSS-only globs keep Biome and oxfmt disjoint and prevent oxfmt from touching `package.json`, which has no pragma protection.
**Alternatives:** Run `oxfmt` with no path (formats the whole dir, including JSON/TS: rejected); `.prettierignore` reuse (not needed).

### Decision 5: Script and hook shape

**Choice:** Replace `format:prettier[:check]` with `format:css[:check]` (`oxfmt --write` / `oxfmt --check` on the CSS glob); wire them into `check`, `format`, `format:check` exactly where Prettier sits. Keep foundation `generate` ending in `format`. Keep lefthook unchanged (it already calls `check` and stages fixed files).
**Rationale:** CSS-specific names accurately describe the formatter while preserving the existing gates; Q6 evidence shows the format step output is stable on the generated file.
**Alternatives:** `format:oxfmt[:check]` (rejected: names an implementation rather than the formatted surface); Lefthook glob filters (not needed; no behavior change).

### Decision 6: Retain the required hoist and avoid an allowlist entry

**Choice:** Retain the `*prettier-plugin-tailwindcss*` public-hoist pattern because unchanged `@accelint/prettier-config` still depends on the plugin. Do not add an `allowBuilds` entry for oxfmt; the spike showed it needs none. `packages/icons` keeps its own Prettier devDependency.
**Rationale:** The unchanged published Prettier config requires the public hoist, while omitting an unnecessary oxfmt allowlist entry avoids widening the supply-chain allowlist.
**Alternatives:** Remove the required hoist pattern (rejected: it would break `@accelint/prettier-config`); pre-emptively allowlist oxfmt (rejected: unneeded trust).

### Decision 7: Editor setup

**Choice:** Set `[css]` and `[tailwindcss]` default formatter to `oxc.oxc-vscode` and recommend it; drop `esbenp.prettier-vscode` unless another language needs it.
**Rationale:** The extension runs `oxfmt --lsp` from local `node_modules` and auto-discovers the nearest config.
**Alternatives:** Keep Prettier in the editor (would disagree with CI).

### Decision 8: Compiled CSS verification

**Choice:** Diff `dist/**/*.css` (tsdown copies source verbatim, so it equals the source diff) and confirm differences are limited to whitespace and `@apply` order; additionally run Tailwind CLI compile before/after on foundation. Run Storybook/visual regression only if any diff is accepted.
**Rationale:** No existing test compares compiled CSS.
**Alternatives:** Visual regression only (slow, indirect).

## Accessibility

No component markup, props, keyboard or React Aria behavior changes. Only CSS source whitespace and `@apply` order may differ, and compiled semantics must not. No Storybook stories are added; existing stories and visual regression act as regression checks if a diff is accepted.

## Risks / Trade-offs

- Silent no-sort when stylesheet imports do not resolve -> mandatory control run and mis-ordered `@apply` fail test in CI-like environment.
- oxfmt is 0.x with roughly weekly releases; formatting may drift -> pin an exact version (not `^`) or rely on the lockfile, and review upgrades; note syncpack applies `^` by default, so an exception may be needed (root config edit, ask).
- Undocumented config-import pattern may break -> the spike verifies it; fallback is per-package JSON generated from the base.
- `.module.css`, `composes`, `:global` are not documented by oxfmt -> only `:global` (1 file) occurs; covered by the zero-diff run.
- Behavior difference: no pragma opt-in; mitigated by explicit globs.
- Platform binaries: CI is ubuntu-latest (arch unverified) and developers use macOS/Windows -> confirm in the spike via a CI run.
- Using a published package from the workspace: `linkWorkspacePackages: false` and `workspace:*` devDependencies follow the existing prettier-config pattern.

## Migration Plan

1. Spike (Decision 1), recorded in the PR. Stop if class order fails.
2. Create `tooling/oxfmt-config` (license header, README, catalog-info, exports, publint, changeset); register docs page and `.index.json`.
3. Retain design-foundation's `src/index.css` as the runtime Tailwind compilation entry for fonts, wildcard reset, entry-level `@source inline('relative')`, and runtime/base CSS. Import `src/theme.css` after the wildcard reset. Use `theme.css` as the shared Tailwind context that Oxfmt loads and the runtime compiles, containing directives, generated imports, shared sources, and custom utilities. Migrate design-foundation, regenerate (`generate`), confirm `format:check` clean; then design-toolkit.
4. Swap VS Code settings, update ARCHITECTURE/`openspec/config.yaml`, remove Prettier deps and `prettier.config.js` from the design packages, retain the `*prettier-plugin-tailwindcss*` public-hoist pattern required by unchanged `@accelint/prettier-config`, and leave `allowBuilds` unchanged.
5. Run the full gate and the `format:check`-fails-on-bad-`@apply` demonstration; revert it.
Rollback: revert the commit; `@accelint/prettier-config` remains published and unchanged.

## Open Questions

No unresolved questions that change the approach. Deferrable: whether `oxfmt` should be pinned exactly versus `^` (depends on the syncpack outcome), and whether `oxc.oxc-vscode` formats `tailwindcss`-language files (spike verifies; fall back to associating those files with `css`).
