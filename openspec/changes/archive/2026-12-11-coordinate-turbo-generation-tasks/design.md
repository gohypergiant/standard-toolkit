---
change: coordinate-turbo-generation-tasks
created_at: "2026-12-11T17:44:21Z"
started_at: "2026-12-11T18:24:03Z"
completed_at: "2026-12-11T20:49:03Z"
specs_touched: [generation-task-orchestration]
decisions:
  - id: D1
    choice: "One root generate task with per-package generate scripts; build depends on generate"
    rationale: "design-foundation already uses the name; one task name lets build, index and other tasks reference a generator without knowing which one"
    alternatives: ["Keep generators in build and add inputs and outputs there", "One task per generator (gen:tokens, generate:icons)"]
  - id: D2
    choice: "Package Configuration turbo.json (extends the root) in ntds, icons, design-foundation and design-toolkit"
    rationale: "Inputs and outputs differ per package and belong next to the code; avoids the pkg#task edge cases Turbo changed in 2.8.14 and 2.9.0"
    alternatives: ["Per-package generate entries in the root turbo.json", "A generic root task with no inputs"]
  - id: D3
    choice: "generate leaves committed bytes: generator, then license, then Biome, with generated paths declared as outputs"
    rationale: "A cache hit restores exactly the tracked bytes, and index and build read settled files"
    alternatives: ["Raw generator output, then Turbo license and format tasks before build"]
  - id: D4
    choice: "ntds orders index after generate in packages/ntds/turbo.json; the root index task stays free of edges"
    rationale: "ntds#index must read the new src/core files, and a root edge would pull generate into the lefthook index job for every changed package"
    alternatives: ["Root index dependsOn generate", "Call the barrel script at the end of ntds generate"]
  - id: D5
    choice: "ntds declares @accelint/smeegl as a workspace:* devDependency and generate depends on ^pre-build"
    rationale: "The dependency becomes a normal package edge; pre-build is cached on smeegl files, so a stale dist cannot reach generation and a missing dist is built"
    alternatives: ["smeegl pre-build in dependsOn with no declared dependency", "Keep relying on prepare and the explicit pre-build step in ci.yml"]
  - id: D6
    choice: "Deterministic export order comes from Biome (check --linter-enabled=false) at the end of ntds generate, not from smeegl"
    rationale: "smeegl index order comes from readdir and varies by platform; normalizing after generation needs no tooling change or changeset"
    alternatives: ["Sort inside smeegl build-react-files.ts (fallback if spike S2 fails)"]
  - id: D7
    choice: "Masked spritesheet leaves the default graph: generate:core is in generate, generate:masked is a manual script"
    rationale: "spreet is unpinned, not installed in CI, and its PNG bytes differ across versions; smeegl exits 0 when spreet fails, so a cached task would store failure as success"
    alternatives: ["Install pinned spreet in six workflows and make smeegl fail on error", "Keep it in build"]
  - id: D8
    choice: "design-toolkit format, format:check and check wait on ^generate"
    rationale: "Only design-toolkit reads another package's generated files while formatting"
    alternatives: ["The same edge at the root", "^format chaining"]
  - id: D9
    choice: "Cached generate with explicit inputs (source directories, generator config, Biome and license files via $TURBO_ROOT$) and per-package outputs"
    rationale: "Generator and dependency freshness reach the hash through dependency task hashes and the lockfile; listing inputs, not defaults, keeps outputs out of the key"
    alternatives: ["cache: false (fallback if spike S1 fails)"]
---

# Design

## Context

See `proposal.md` for motivation and `specs/generation-task-orchestration/spec.md` for the requirements.

### Current State (HEAD `f91bbbe3`)

- `turbo.json` is the only Turbo file. `build` depends on `index`, `^index`, `^build`. `index` has no dependencies. `license` depends on `index`. `check`, `format` and `format:check` depend on `license`. `index`, `license`, `format`, `format:check` and `check` are `cache: false`. No task declares `inputs`.
- Generators run inside package `build` scripts through `pnpm run` chains, which Turbo cannot see:
  - `packages/ntds`: `build:icons:color` (smeegl REACT to `src/core`), `build:icons:masked` (smeegl SPRITESHEET, needs the `spreet` binary), `license`, `format`, `tsdown`.
  - `packages/icons`: `generate:icons` (svgr to `src/icons`), `tsdown`, `license`, `check --linter-enabled=false`.
  - `packages/design-foundation`: `generate` (tokens, variants, `license`, `format`), `tsdown`. The generators import `@accelint/converters` and `@accelint/predicates` from their `dist`.
- smeegl is not in ntds's dependency graph. `pnpm exec smeegl` resolves to the root `node_modules/.bin` shim. `tooling/smeegl/dist` comes only from `prepare` (install) or an explicit `pre-build`.
- spreet is unpinned and installed by no workflow. smeegl exits 0 when it is missing, so `build:icons:masked` is a silent no-op in CI.
- design-toolkit's `format:css` (`oxfmt`) reads `../design-foundation/src/theme.css` and the generated `themes.css` and `variants.css` it imports. Nothing orders it after design-foundation generation.
- `lefthook.yml` pre-commit runs `pnpm turbo run index --filter='[HEAD]'`, so any edge added to the root `index` task runs for every package a commit touches.
- Tracked generated files are in each package's default task inputs, so a task that rewrites them changes its own hash.

```
Today: turbo run build --filter=@accelint/ntds

  ntds#index  (no deps; reads src/core as it was, writes src/index.ts)
  ntds#build  = one script: smeegl core -> smeegl masked -> license -> format -> tsdown
  smeegl      = not in the graph (dist from `prepare`; may be stale or absent)
```

## Desired End State

```
smeegl#pre-build --> ntds#generate --> ntds#index --> ntds#license --> format/check
 (cached, hashed)    smeegl core        src/index.ts
                     + license + check        \
                          \                    \
                           +------------------> ntds#build (tsdown only)

converters#build, predicates#build --> design-foundation#generate --> design-foundation#build
design-foundation#generate, icons#generate --> design-toolkit#format | format:check | check
```

- `generate` is a root task. `ntds`, `icons` and `design-foundation` each have a `generate` script that leaves its output in committed form (generator, then `license`, then Biome). Their `build` scripts run `pnpm tsdown` only.
- Per-package `turbo.json` files (`extends: ["//"]`) hold `generate` inputs, outputs and ordering. design-toolkit's file only adds `^generate` to three tasks.
- One `pnpm run build` on an added icon or token updates `src`, the barrel and `dist`. A cold build on a clean checkout leaves `git status` clean.
- spreet work is a manual `generate:masked` script and is not in any default task.
- Unchanged: tsdown configs and banners, `exports` key sets, `index`, `license`, `format` and `check` behavior for the other packages, `prepare` and `pre-build`, `lefthook.yml`, all workflows, and `tooling/*`.
- Accepted published-output differences: NTDS declaration files can change only in tsdown's internal JSX-runtime alias numbering. Icons declaration files can change the same aliases; icons source maps now embed normalized generated sources; and `dist/index.js` has deterministic import ordering. No export key or runtime symbol changes.
- No component, accessibility, Storybook or map-toolkit runtime change. map-toolkit `build:icons` is untouched.

### Illustration: what changes in the task graph

Added with `show-me`. These restate the diagrams above and add no new decisions.

`turbo run build --filter=@accelint/ntds`, before and after:

```diff
 turbo run build --filter=@accelint/ntds
+  smeegl#pre-build     cached on smeegl files; builds dist when missing or stale
+  ntds#generate        generate:core -> license -> check --linter-enabled=false
-  ntds#index           no edge to generation; read src/core before it was regenerated
+  ntds#index           after generate; reads settled src/core
   ntds#build
-    build:icons:color, build:icons:masked, license, format, tsdown
+    tsdown
+  (manual) generate:masked   smeegl SPRITESHEET -> masked.*; in no default task
```

New cross-package edges:

```mermaid
flowchart LR
  pre["smeegl#pre-build"] --> ng["ntds#generate"]
  ng --> ni["ntds#index"] --> nl["ntds#license"] --> nf["ntds#format / check"]
  ng --> nb["ntds#build (tsdown)"]
  ni --> nb
  cp["converters#build, predicates#build"] --> dg["design-foundation#generate"]
  dg --> db["design-foundation#build"]
  dg --> dt["design-toolkit#format / format:check / check"]
  ig["icons#generate"] --> dt
  ig --> ib["icons#build (tsdown)"]
```

## Goals / Non-Goals

**Goals:** Turbo can order generation against index, license, format and the generator tool. Output is stable and cacheable. Cache keys list real inputs. Published artifacts do not change.

**Non-Goals:** Fixing smeegl exit codes, pinning or installing spreet, orphan-file cleanup, a CI dirty-tree guard (Open Question 1), and a Turbo remote cache.

## Patterns to Follow

- `3318f8df`: cross-package ordering fixed with a `dependsOn` edge in `turbo.json`, no new tooling.
- `packages/design-foundation/package.json` `generate`: generator, then `license`, then format, so the output is in committed form.
- `packages/icons/package.json` `build`: `check --linter-enabled=false` as the normalization step (formatter plus `organizeImports`).
- Package Configurations: `"extends": ["//"]` first; `$TURBO_EXTENDS$` appends to an inherited array.

## Patterns to Avoid

- `globalDependencies` for Biome or license files. It would invalidate every task when one config changes.
- A `pkg#task` edge inside a Package Configuration (documented limitation).
- Root-level edges on `index` that reach `generate` or `^build` (pre-commit cost, Decision 4).
- Outputs listed inside `inputs`, which makes a task invalidate its own cache.

## Resolved Decisions

### Decision 1: One root `generate` task, per-package scripts
- **Choice:** Add `generate` to root `turbo.json` (no `dependsOn`). Add `generate` to `build.dependsOn`. Packages without a `generate` script get an empty transit node.
- **Rationale:** `design-foundation` already uses the name. One task name lets `build`, `index` and other tasks reference a generator without knowing which one.
- **Alternatives:** Keep generators in `build` and add inputs and outputs there (cannot order `index`, no seam for other tasks). One task per generator (`gen:tokens`, `generate:icons`), which spreads names across three packages.

### Decision 2: Package Configurations for per-package settings
- **Choice:** New `turbo.json` in `packages/ntds`, `packages/icons`, `packages/design-foundation` and `packages/design-toolkit`, each with `"extends": ["//"]`.
- **Rationale:** Inputs and outputs differ per package and belong next to the code. They avoid the `pkg#task` edge cases Turbo changed in 2.8.14 and 2.9.0. The repo's tasks stay generic at the root.
- **Alternatives:** `@accelint/<pkg>#generate` entries in the root file (one file, but per-package globs pile up and the edge semantics changed between 2.8.x and 2.9.x). A generic root task with no `inputs` (default inputs include the generated outputs).

### Decision 3: `generate` leaves committed bytes
- **Choice:** Each `generate` script runs generator(s), then `pnpm run license`, then Biome (`pnpm run check --linter-enabled=false` for ntds and icons; the existing `license` and `format` pair for design-foundation). Declared `outputs` are the generated directories or files.
- **Rationale:** A cache hit restores exactly the tracked bytes. `index` and `build` read settled files.
- **Alternatives:** Raw generator output, then Turbo `license` and `format` tasks before `build` (every package's `build` would rewrite files, and a hit would restore raw bytes over formatted files each run).

### Decision 4: ntds orders `index` after `generate` in its own config
- **Choice:** `packages/ntds/turbo.json` sets `index.dependsOn: ["generate"]`. The root `index` stays free of edges.
- **Rationale:** `ntds#index` must read the new `src/core` files (a stale barrel is the observed bug). The lefthook job runs root `index` for every changed package, so a root edge would add `generate` (and its `^build` edges) to every such commit. The ntds-only edge adds smeegl `pre-build` and `generate`, both cache hits when nothing changed.
- **Alternatives:** Root `index.dependsOn: ["generate"]`. Calling the barrel script at the end of ntds `generate` (two writers on `src/index.ts` without an edge).

### Decision 5: ntds declares smeegl and depends on `^pre-build`
- **Choice:** Add `"@accelint/smeegl": "workspace:*"` to ntds `devDependencies`. ntds `generate` sets `dependsOn: ["^pre-build"]`.
- **Rationale:** The dependency is real, so the edge is a normal package edge and `pnpm exec smeegl` resolves in the package's own `.bin`. `pre-build` is cached on smeegl's files, so a stale `dist` cannot reach generation, and a missing `dist` is built.
- **Alternatives:** `"@accelint/smeegl#pre-build"` in `dependsOn` with no declared dependency (works in 2.11.5 on a fixture, hides the dependency, and still relies on the root shim). Keep relying on `prepare` and `ci.yml`'s explicit `pre-build` (current failure mode).

### Decision 6: Deterministic export order from Biome, not smeegl
- **Choice:** ntds `generate` ends with `check --linter-enabled=false`. The committed `src/core/index.ts` is code-point sorted, which is what `organizeImports` produces.
- **Rationale:** smeegl's index order comes from `readdir` (macOS differs from the committed order; Linux unverified). Normalizing after generation needs no tooling change or changeset.
- **Alternatives:** Sort inside smeegl `build-react-files.ts`. This is the fallback if spike S2 shows Biome does not reproduce the committed order. It touches `tooling/smeegl` (approval, patch changeset).

### Decision 7: Masked spritesheet leaves the default graph
- **Choice:** Rename `build:icons:color` to `generate:core` and `build:icons:masked` to `generate:masked`. `generate` = `pnpm run generate:core && pnpm run license && pnpm run check --linter-enabled=false`. `generate:masked` runs smeegl SPRITESHEET, then the same `license` and `check`. Nothing calls it by default.
- **Rationale:** spreet is unpinned, not installed in CI, and its PNG bytes differ across versions (v0.10.0 notes). smeegl exits 0 when spreet fails. A cached task would store that failure as a success. Today's CI already never regenerates `masked.*`, so this matches behavior.
- **Alternatives:** Install pinned spreet in six workflows and make smeegl fail on error (tooling change, supply-chain surface, bigger blast radius). Keep it in `build` (silent in CI, dirty trees locally when spreet versions differ).

### Decision 8: design-toolkit waits for `^generate`
- **Choice:** `packages/design-toolkit/turbo.json` sets `format`, `format:check` and `check` to `dependsOn: ["$TURBO_EXTENDS$", "^generate"]`.
- **Rationale:** Only design-toolkit reads another package's generated files while formatting. This removes the generate-versus-read window.
- **Alternatives:** The same edge at the root (all downstream formats wait on `^build` of design-foundation). `^format` chaining (serializes every package's format).

### Decision 9: Cached `generate` with explicit inputs
- **Choice:** Default cache on. Inputs list the source directory, generator config and package `biome.json`, plus `$TURBO_ROOT$/biome.json`, `$TURBO_ROOT$/tooling/biome-config/*.json`, `$TURBO_ROOT$/scripts/license.js` and `license.mjs`. design-foundation adds its three JSON sources, `scripts/**`, `src/theme.css`, `oxfmt.config.ts` and `$TURBO_ROOT$/tooling/oxfmt-config/config.js`. Outputs are listed per package: `src/core/**`, `src/icons/**`, and the four design-foundation files.
- **Rationale:** Generator and dependency freshness reach the hash through dependency task hashes and the lockfile. Listing inputs, not defaults, keeps outputs out of the key.
- **Alternatives:** `cache: false` (the pattern for `index` and `license`). It is the fallback if spike S1 fails; observable behavior is the same, only generation re-runs each build.

## Risks / Trade-offs

- [Turbo docs do not say what a cache hit does to existing or modified tracked files] -> Spike S1 first. Fallback is `cache: false` on `generate`.
- [`check --linter-enabled=false` may not reproduce the committed export order] -> Spike S2. Fallback is a smeegl sort (Decision 6).
- [Pre-commit gets slower for commits touching `packages/ntds/src`, and a cache miss rewrites files after the hook's `index` step] -> Measure warm and cold hook time. A rewrite is no worse than today's `index`, which has no `stage_fixed`.
- [`license` and Biome run package-wide inside `generate`, but only some paths are declared outputs] -> They are no-ops on a clean tree. Spec scenario "Cold build on a clean checkout" fails if they are not.
- [design-foundation `format` and `check` can still rewrite the same CSS while design-toolkit's oxfmt reads it] -> Identical bytes are expected but unmeasured (spike S6). Add `^format` only if S6 shows a change.
- [Shared input globs are copied into three configs and can drift] -> The explicit inputs in each strict-JSON package `turbo.json` are the cache-key documentation. A missed config file means a stale cache hit; comments are prohibited because package-level Biome parsing rejects JSONC.
- [Contributors forget `generate:masked`, so `masked.*` drifts] -> Same exposure as CI today. Docs and ntds `AGENTS.md` name the command.
- [Turbo `^2.11.5` allows later minors that changed `extends` or root-task handling before] -> Keep a `--dry=json` snapshot in the verification record.
- [Cached `generate` outputs rely on generators being deterministic] -> Spike S7 compares two cold builds.

## Migration Plan

1. Approvals first (`AGENTS.md`): root `turbo.json` change and the ntds `workspace:*` devDependency.
2. Spikes on a scratch clone, before any edit lands: S1 cache restore over tracked files. S2 Biome export order. S3 `pnpm install --ignore-scripts` then `pnpm run build`. S4 `dist` and `exports` byte comparison before and after. S5 lefthook `index` job timing. S6 oxfmt rewrite of unchanged CSS. S7 two cold builds, `git status`, then a second build for cache hits.
3. Implement in order: ntds dependency and lockfile; scripts; root `turbo.json`; package configs; docs.
4. Docs: `apps/docs/content/docs/packages/ntds/index.mdx` (drop the separate `pnpm index` step; name `generate:masked`), ntds `AGENTS.md` and `ARCHITECTURE.md`, `packages/icons/README.md` ("Build Process" lists `format` as step 4, the script runs `check`), design-foundation `src/tokens/README.md` and `src/variants/README.md`, root `ARCHITECTURE.md` sections 6 and 8 (including the stale lefthook sentence in the same paragraph), `openspec/config.yaml` lines on build orchestration. No new docs pages, so `apps/docs/.index.json` is unchanged.
5. Run the full gate (`build`, `typecheck`, `test`, `lint`, `format`) plus `format:check`, `lint:deps`, `lint:package`, `lint:fs`. Run each spec scenario and record results.
6. Rollback: revert the commit. There is no data or published-API migration. `catalog-info.yaml` for ntds gains smeegl when `constellation-tracker` next runs in the release flow; nothing to hand-edit.

## Open Questions

1. Add `git diff --exit-code` after `pnpm run build` in `ci.yml`? It would enforce the clean-tree requirement (`EPISTEMIC-MAP.md` EM-008, EM-424 note no check exists). Recommendation: follow-up after a few green runs. It changes no approach or task here.
   - **Answer (user):** Leave as a follow-up.
2. Changeset policy. `documentation/workflows.md:39` requires one for "config for artifact output". If S4 shows `dist` and `exports` are identical, this change plans none (matching `41fe6f39`). Confirm that reading, or add patch changesets for ntds, icons and design-foundation.
   - **Answer (user):** Confirmed. No changeset if S4 shows `dist` and `exports` are identical.
3. Should spreet get a pinned version and a CI install later? Out of scope here. It changes nothing in this design because masked generation is manual.
   - **Answer (user):** Yes, out of scope for now.
