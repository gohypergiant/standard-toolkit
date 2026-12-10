# Tasks

Approval gates (AGENTS.md): adding `oxfmt` as a dependency, creating a `tooling/*` package, and editing `pnpm-workspace.yaml`, `.vscode/*` or other root configs need engineer approval BEFORE the edit. Do not commit or push.

## 1. Gated spike: prove oxfmt sorts like Prettier in the real repo

Depends on: approval to add the `oxfmt` dependency.

- [x] 1.1 [PKG:design-foundation] Install `oxfmt` as a devDependency under the repo's pnpm 12 settings. As a required preflight, retain `src/index.css` as the runtime Tailwind compilation entry containing the Tailwind directives, `@source` declarations, generated token/variant imports, custom `@utility` vocabulary, font imports, wildcard resets, and runtime/base CSS. Maintain `src/theme.css` as Oxfmt's formatter-only Tailwind stylesheet; it is not a runtime import. Add a temporary `oxfmt.config.ts` (`printWidth: 80`, `singleQuote: true`, `sortPackageJson: false`, `sortTailwindcss` with `stylesheet: './src/theme.css'`, attributes `className`, `classNames`, functions `clsx`). Confirm the formatter stylesheet's `@import` dependencies resolve. Record whether install needs an `allowBuilds` entry. Test: `pnpm install` succeeds with no new build-script warning, or the warning is recorded; `pnpm oxfmt --check "./src/**/*.css"` exits 0 on all foundation CSS files; Tailwind CLI compilation of `src/index.css` succeeds and includes `--font-primary`.
- [x] 1.2 [PKG:design-toolkit] Add the same temporary config with `stylesheet: '../design-foundation/src/theme.css'` and run oxfmt over the 65 CSS Modules. Test: `oxfmt --check "./src/**/*.css"` exits 0 (zero diff).
- [x] 1.3 [PKG:design-toolkit] Run the non-vacuous controls: (a) insert a deliberately mis-ordered `@apply` (for example `p-xs fg-primary-bold flex bg-interactive-muted`) in one scratch file and confirm `--check` fails and `--write` yields the Prettier order `flex bg-interactive-muted p-xs fg-primary-bold`; (b) run with no `stylesheet` and confirm many files change; (c) confirm `oxfmt` output of a one-line `light-dark()` regenerated `themes.css` equals the committed file; (d) confirm that native CSS still sorts `@apply` when it is omitted from `attributes`, and document that `attributes` governs markup attributes rather than CSS at-rules; (e) confirm the full runtime `index.css` intentionally remains the app-bundled entry point. Test: all five outcomes match; revert the scratch file. GATE: if (a) or (c) fails, stop and escalate (upstream issue or keep Prettier); do not continue to slice 2.
- [x] 1.4 [PKG:design-toolkit] Snapshot `dist/**/*.css` and a Tailwind CLI compile of foundation `src/index.css` from the current Prettier state for slice 3 comparison, and verify the `oxc.oxc-vscode` extension formats a `css` file and whether it handles `tailwindcss`-language files. Test: snapshot directories exist outside the repo tree; findings noted in the PR description.

### Tasks 1.3–1.4 implementation notes

- Control (a): with `stylesheet: '../design-foundation/src/theme.css'`, `oxfmt --check` failed on the deliberately misordered scratch `@apply`; `--write` produced `flex bg-interactive-muted p-xs fg-primary-bold`.
- Control (b): a temporary config without `stylesheet` changed 57 toolkit CSS files. All were restored.
- Control (c): `pnpm gen:tokens`, `pnpm license`, and `oxfmt --write ./src/tokens/themes.css` produced a byte-identical `themes.css` relative to `HEAD`. The generator emits the one-line `light-dark()` values; `pnpm license` is required to restore the generated-file header before comparison.
- Control (d): removing `attributes` from the temporary config still made the native CSS `@apply` check fail and sorted it to the stated order. `attributes` controls markup attributes, not CSS at-rules.
- Control (e): `src/index.css` remains the independent runtime Tailwind compilation entry, retains the Tailwind directives, generated imports, custom utility vocabulary, and font/runtime/base CSS, and the public `./styles` export remains `./dist/index.css`. `src/theme.css` is used only for Oxfmt sort resolution and is not imported at runtime.
- Snapshots for slice 3: `/tmp/oxfmt-config-design-migration-snapshots/design-toolkit-dist/` contains 66 `dist/**/*.css` files; `/tmp/oxfmt-config-design-migration-snapshots/foundation-tailwind/index.css` is the Tailwind CLI compile of foundation `src/index.css` (SHA-256 `80a8a2f0d3a7d9f3b758f14f95f8adcd2d750f833ad9b2dc0289cca1a358431b`).
- `oxc.oxc-vscode` 1.64.1 is installed locally. Its extension metadata describes Oxfmt integration, enables Oxfmt by default, and activates for `css`. This session could not directly format a file in VS Code because the `code` CLI is unavailable. The metadata has no `tailwindcss` activation and no `tailwindcss` reference, so direct `tailwindcss`-language formatting is unverified and must not be claimed.
- No existing PR description/notes artifact exists in the repository; only `.github/PULL_REQUEST_TEMPLATE.md` exists. No PR was created. These task notes are the task-related record for the required findings.

## 2. Shared config package `@accelint/oxfmt-config`

Depends on: slice 1 gate passed; approval to add a `tooling/*` package and a new public export surface (semver: new package, minor).

- [x] 2.1 [PKG:oxfmt-config] Create `tooling/oxfmt-config` modeled on `tooling/biome-config` and `tooling/typescript-config`: `package.json` (`type: module`, Apache-2.0, public, `sideEffects: false`, `exports` of `./config`, `files` list, standard scripts, `oxfmt` as dependency if the base type needs it), license header, `catalog-info.yaml`, and a base config exporting `printWidth: 80`, `singleQuote: true`, `sortPackageJson: false` and Tailwind sorting enabled. Test: `pnpm install`, then `pnpm --filter @accelint/oxfmt-config lint:package` (publint) and `pnpm --filter @accelint/oxfmt-config check` pass; `pnpm lint:fs` and `pnpm lint:deps` pass at the root (resolve any syncpack `^` versus exact-pin question for `oxfmt` and ask before editing root config).
- [x] 2.2 [PKG:oxfmt-config] Write the README (usage, per-package `oxfmt.config.ts` example, how to set `stylesheet`, `attributes`, and `functions`, the fact that native CSS `@apply` sorting does not depend on `attributes`, VS Code setup, and the difference that `requirePragma` is not supported so file selection uses explicit globs). Test: the README example copied into a scratch package runs `oxfmt --check` without error; no `pnpm-workspace.yaml` or root file changes needed for docs.
- [x] 2.3 [PKG:docs] Add `apps/docs/content/docs/tooling/oxfmt-config/index.mdx` with a `meta.json`, add the `oxfmt-config` entry to `apps/docs/.index.json` using the real `index.mdx` path (the existing prettier entry points at a non-existent `.mdx`; do not copy it), and keep the prettier page not deprecated. Check `.index.json` first. Test: `node scripts/validate-docs-index.js` shows no new errors for the oxfmt entry, and the docs site builds if it is part of `pnpm run build`.

## 3. Migrate design-foundation, then design-toolkit

Depends on: 2.1. Foundation first because its stylesheet is the shared `stylesheet` source and its generate loop must be stable.

- [x] 3.1 [PKG:design-foundation] Add `oxfmt.config.ts` (spread base, `stylesheet: './src/theme.css'`, attributes `className`, `classNames`, functions `clsx`, `ignorePatterns` so only CSS is touched). Replace `format:prettier[:check]` with `format:css[:check]` on `"./src/**/*.css"`, rewire `check`, `format`, `format:check`, keep `generate` ending in `format`. Remove `prettier`, `prettier-plugin-tailwindcss`, `@accelint/prettier-config` and `prettier.config.js`; add `oxfmt` and `@accelint/oxfmt-config` (`workspace:*`); update `catalog-info.yaml`. Test: `pnpm --filter @accelint/design-foundation generate` leaves `git diff --stat` empty for `src/tokens/*.css` and `src/variants/variants.css`; `format:check` passes; the mis-ordered `@apply` control (revert after) makes `format:check` fail; `index.css` remains the runtime Tailwind compilation entry with all directives, `@source` declarations, generated imports, custom utilities, and runtime/base CSS, while `theme.css` remains formatter-only and is not a runtime import.
- [x] 3.2 [PKG:design-toolkit] Same migration for design-toolkit with `stylesheet: '../design-foundation/src/theme.css'`, the same script and dependency changes, and `catalog-info.yaml` update. Test: `pnpm --filter @accelint/design-toolkit format:check` passes and `git diff` shows no change under `packages/design-toolkit/src/**/*.css`; mis-ordered `@apply` control fails `format:check` then is reverted; `pnpm biome check` still ignores CSS (no overlap).
- [x] 3.3 [PKG:design-toolkit] Verify compiled CSS. Test: rebuild, diff `dist/**/*.css` against the 1.4 snapshot (expect no diff, or only whitespace and `@apply` order), and compare the Tailwind CLI compile of foundation `src/index.css` byte for byte. If any diff is accepted, run Storybook (`build-storybook`) and `pnpm visual` in `apps/next`; otherwise note they were not needed.
- [x] 3.4 [PKG:design-toolkit] Confirm the pre-commit flow. Test: with a mis-ordered `@apply` staged, `pnpm run check` (the lefthook command) fixes it and `stage_fixed` would restage it; `lefthook.yml` and CI workflows need no change (CI runs `format:check` on ubuntu-latest; the Linux binary is exercised by the PR CI run).

## 4. Editor, root config, docs and cleanup

Depends on: slice 3. Requires approval for each root config edit.

- [x] 4.1 [PKG:root] Update `.vscode/settings.json` (`[css]` and `[tailwindcss]` default formatter `oxc.oxc-vscode`) and `.vscode/extensions.json` (recommend `oxc.oxc-vscode`; drop `esbenp.prettier-vscode` only if no other language needs it). Test: JSON stays valid (`pnpm biome check .vscode` or the repo format check); open a CSS file and confirm format-on-save keeps it unchanged.
- [x] 4.2 [PKG:root] Retain the `*prettier-plugin-tailwindcss*` entry in `publicHoistPattern` because unchanged `@accelint/prettier-config` requires it; do not add an `allowBuilds` entry for `oxfmt` because the spike showed none is needed (`packages/icons` keeps its own `prettier`). Test: verify the retained hoist pattern through the `tooling/prettier-config` dependency, the lockfile importer and resolution, and the `pnpm-workspace.yaml` `publicHoistPattern` entry.
- [x] 4.3 [PKG:docs] Update root `ARCHITECTURE.md` (lines about Prettier for CSS), both design packages' `ARCHITECTURE.md` "Code Quality Tools", and `openspec/config.yaml` (lines 56-57) to say oxfmt formats CSS; leave `@accelint/prettier-config` docs and package unchanged (deprecation is follow-up PATH-NNN+1). Test: `grep -rn "Prettier" ARCHITECTURE.md packages/design-*/ARCHITECTURE.md openspec/config.yaml` shows no statement that CSS uses Prettier.

## 5. Verification gate and changeset

Depends on: slices 1-4.

- [x] 5.1 [PKG:root] Run the gate in order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`, plus `pnpm run pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`. Test: every command exits 0; `git status` shows no unexpected regenerated files.
- [x] 5.2 [PKG:root] Create changesets with `pnpm changeset`: `@accelint/oxfmt-config` minor ("Initial release"); `@accelint/design-foundation` and `@accelint/design-toolkit` patch only if shipped CSS source text changed, otherwise add the reason in the PR. Test: `.changeset/*.md` lists the right packages and bump levels, and `pnpm changeset status` succeeds.

### Task 5.2 implementation notes

- Added `cool-moons-stop.md` for `@accelint/oxfmt-config` (minor, "Initial release") and `violet-toes-draw.md` for `@accelint/design-foundation` (patch). Foundation's shipped `src/index.css` changed as part of the theme split.
- Added no `@accelint/design-toolkit` changeset: `git diff HEAD -- packages/design-toolkit/src` is empty, so its shipped CSS source did not change. The existing `tidy-classes-sort.md` includes a design-toolkit patch and was left unchanged; it accounts for the design-toolkit patch shown by `pnpm changeset status`.
- [x] 5.3 [PKG:root] Prepare PR notes per `.github/PULL_REQUEST_TEMPLATE.md`: spike evidence (zero-diff, controls, install and allowlist result), the pragma-to-glob behavior difference, the oxfmt 0.x drift risk, and unverified items (runner CPU architecture, `tailwindcss` language handling if not confirmed). Test: PR notes list each command run and its result.

### Task 5.3 implementation notes

No PR was created. Use the following ready-to-paste draft.

**Title:** `chore: migrate design CSS formatting to Oxfmt`

**Body:**

```md
Closes PATH-NNN (repository ticket; no GitHub issue exists)

The design packages currently depend on Prettier and `prettier-plugin-tailwindcss` only to format CSS and sort Tailwind utilities. This migration adds `@accelint/oxfmt-config`, moves those packages to Oxfmt, and preserves the generated and runtime CSS contract. It does not deprecate or change the published `@accelint/prettier-config` package.

`packages/design-foundation/src/index.css` remains the public runtime stylesheet. It now imports `./theme.css`, while `theme.css` owns Tailwind directives, generated theme and variant imports, and the custom utility vocabulary Oxfmt must load. Placing that import after the wildcard reset keeps generated token definitions authoritative in the Tailwind compile. The foundation Tailwind CLI output is byte-identical to the pre-migration snapshot: SHA-256 `80a8a2f0d3a7d9f3b758f14f95f8adcd2d750f833ad9b2dc0289cca1a358431b`.

The spike was non-vacuous. `oxfmt --check` produced zero differences for all 65 design-toolkit CSS Modules when its `stylesheet` points to `../design-foundation/src/theme.css`. A deliberately misordered `@apply` made `--check` fail; `--write` restored `flex bg-interactive-muted p-xs fg-primary-bold`, matching Prettier. Removing `stylesheet` changed 57 toolkit CSS files, so the zero-diff result proves the stylesheet is loaded. Reformatting regenerated one-line `light-dark()` output produced a byte-identical `themes.css`. Native CSS `@apply` sorting still works without `attributes`; `attributes` applies to markup attributes, not CSS at-rules. `pnpm install` completed without a new build-script warning, so Oxfmt needs no `allowBuilds` entry.

The compiled-CSS control rebuilt the design toolkit and regenerated its baseline from the current `HEAD`: 65 toolkit CSS files. The regenerated files had no accepted CSS diff. The foundation Tailwind compile also matched the SHA above byte for byte. Storybook and visual regression were intentionally not run: the agreed escalation rule requires them only when a compiled CSS difference is accepted, and no difference was accepted.

Oxfmt does not implement Prettier's `requirePragma` behavior. The package scripts therefore use explicit `"./src/**/*.css"` globs and `ignorePatterns`, rather than pragma selection. This keeps Oxfmt limited to CSS and keeps Biome responsible for TS, TSX, and JSON. The config pins output-affecting settings, but Oxfmt remains a 0.x dependency; its formatter output can drift on upgrades, so upgrades require output review.

`@accelint/prettier-config` intentionally remains unchanged and published. Its dependency on `prettier-plugin-tailwindcss` still requires the existing `*prettier-plugin-tailwindcss*` `publicHoistPattern`; removing it is out of scope. `packages/icons` also keeps its independent Prettier dependency.

## ✅ Pull Request Checklist

- Issue link: no GitHub issue exists; the work tracks repository ticket `PATH-NNN`.
- Commit: use the PR title as the conventional-commit squash subject.
- Storybook and visual regression: not applicable and not run because no compiled CSS difference was accepted.
- Documentation, test instructions, and changesets: included.

## 📝 Test Instructions

### Spike and CSS parity

- `pnpm install` — exited 0 with no new Oxfmt build-script warning; no `allowBuilds` entry was added.
- `pnpm oxfmt --check "./src/**/*.css"` in `packages/design-foundation` — exited 0.
- `oxfmt --check "./src/**/*.css"` in `packages/design-toolkit` — exited 0 with zero differences across 65 CSS Modules.
- Scratch `@apply` control — `oxfmt --check` exited nonzero for `p-xs fg-primary-bold flex bg-interactive-muted`; `oxfmt --write` produced `flex bg-interactive-muted p-xs fg-primary-bold`. The scratch file was reverted.
- No-stylesheet control — Oxfmt changed 57 toolkit CSS files; all changes were restored.
- `pnpm gen:tokens && pnpm license && oxfmt --write ./src/tokens/themes.css` — regenerated `themes.css` was byte-identical to `HEAD`.
- `pnpm --filter @accelint/design-foundation generate` and both design packages' `format:check` commands — exited 0; generated foundation token and variant CSS stayed clean.
- Rebuilt design-toolkit CSS and diffed the regenerated 65-file current-`HEAD` baseline — no accepted diff. The foundation Tailwind CLI compile of `src/index.css` was byte-identical to SHA-256 `80a8a2f0d3a7d9f3b758f14f95f8adcd2d750f833ad9b2dc0289cca1a358431b`.
- `pnpm run check` with the misordered scratch `@apply` staged — exited 0 after correcting it; `stage_fixed` would restage the fix. The scratch change was reverted.

### Repository gate

- `pnpm run pre-build` — exited 0.
- `pnpm run build` — exited 0.
- `pnpm run typecheck` — exited 0.
- `pnpm run test` — exited 0.
- `pnpm run lint` — exited 0.
- `pnpm run format` — exited 0.
- `pnpm run format:check` — exited 0.
- `pnpm run lint:deps` — exited 0.
- `pnpm run lint:rac` — exited 0.
- `pnpm run lint:package` — exited 0.
- `pnpm run typecheck:scripts` — exited 0.
- `pnpm run lint:fs` — reported an unrelated generated-output naming violation. The user waived that violation; it is outside this formatter migration and remains unresolved.
- `pnpm changeset status` — exited 0. It reports a minor release for `@accelint/oxfmt-config`, a patch for `@accelint/design-foundation`, and the existing patch for `@accelint/design-toolkit` from `tidy-classes-sort.md`.

Changesets added by this work are `.changeset/cool-moons-stop.md` (`@accelint/oxfmt-config` minor, “Initial release”) and `.changeset/violet-toes-draw.md` (`@accelint/design-foundation` patch for the shipped `src/index.css` theme split). No new design-toolkit changeset was added because `git diff HEAD -- packages/design-toolkit/src` is empty; the pre-existing `tidy-classes-sort.md` accounts for its status output.

## ❓ Does this PR introduce a breaking change?

- Breaking change: No.

## 🤖 AI Usage

- PR label: add the `ai` label when creating the PR.
- AI usage: documentation, testing, and implementation.

## 💬 Other information

Unverified items remain intentionally visible for review:

- The GitHub-hosted Linux runner CPU architecture is not pinned or verified by the workflow. CI uses `ubuntu-latest`; confirm the Oxfmt optional binary on the PR runner.
- `oxc.oxc-vscode` is installed and activates for `css`, but direct formatting for VS Code's `tailwindcss` language ID is unverified. The extension metadata has no `tailwindcss` activation or reference.
```

### Post-completion option 2 spike outcome

The engineer-selected option 2 eliminates duplicate Tailwind context while preserving compiled output. `src/index.css` imports `./theme.css` after its wildcard `@theme` reset and retains required font imports, the reset, runtime/base CSS, and only `@source inline('relative')`. `src/theme.css` now owns the shared Tailwind directives, generated imports, shared inline sources, and custom utilities used by both Oxfmt sorting and the runtime compile.

From the foundation package directory, `pnpm exec tailwindcss -i ./src/index.css -o /tmp/oxfmt-config-design-migration-option-2.css` produced a byte-identical result to `/tmp/oxfmt-config-design-migration-snapshots/foundation-tailwind/index.css`, with SHA-256 `80a8a2f0d3a7d9f3b758f14f95f8adcd2d750f833ad9b2dc0289cca1a358431b`. `pnpm oxfmt --check "./src/**/*.css"` passed. A temporary `@apply p-xs fg-primary-bold flex bg-interactive-muted` in `index.css` caused the check to fail; `pnpm oxfmt --write` restored `@apply flex bg-interactive-muted p-xs fg-primary-bold`. The control was fully restored before recording this result.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 1** (spike) must finish first. Its gate decides whether the migration proceeds at all, and it records the install and allowlist result that slices 2 and 4 depend on.
- **Slice 3** must wait for task 2.1 (the base config package must exist to be imported).
- **Slice 5** must wait for slices 1-4.

**Independent tasks (can run in parallel):**
- Tasks 2.2 (README) and 2.3 (docs page and `.index.json`) are independent of each other and of slice 3 once 2.1 is done.
- Tasks 4.1 (VS Code settings) and 4.3 (ARCHITECTURE and `openspec/config.yaml` text) are independent of each other.
- Tasks 3.1 and 3.2 touch different packages, but 3.2 relies on the foundation stylesheet and a stable generate loop, so finish 3.1 first.

**Sequential dependencies:**
- 3.1 before 3.2: foundation owns the shared stylesheet and the generate loop.
- 3.3 and 3.4 after 3.1 and 3.2: they verify the combined result.
- 4.2 after 3.1 and 3.2: verify the hoist pattern remains because unchanged `@accelint/prettier-config` still requires the plugin; no `allowBuilds` entry is needed for oxfmt.

**Critical path:**
Slice 1 (gate) → 2.1 → 3.1 → 3.2 → 3.3 → Slice 5

**Recommended implementation order:**
1. Slice 1 (spike). Stop and escalate if the gate fails.
2. Task 2.1, then 2.2 and 2.3 in parallel with slice 3.
3. Slice 3 in order: 3.1, 3.2, then 3.3 and 3.4.
4. Slice 4: 4.1 and 4.3 in parallel, then 4.2.
5. Slice 5: gate, changesets, PR notes.

Approval gates apply throughout: get engineer approval before adding `oxfmt`, creating `tooling/oxfmt-config`, and each root-config edit (`pnpm-workspace.yaml`, `.vscode/*`).
