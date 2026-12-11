# Proposal

## Why

Three packages produce tracked, generated files from inside their own `build` scripts: `@accelint/ntds` (smeegl), `@accelint/icons` (svgr) and `@accelint/design-foundation` (token and variant generators). Turbo only sees the `build` command, so it cannot order those generators against `index`, `license`, `format` or against the tool that runs them. At `f91bbbe3` this shows up as concrete failures:

- ntds `index` runs before icon generation. After adding an icon, `src/index.ts` and `dist/index.js` only gain it on the second build.
- ntds calls `pnpm exec smeegl` without declaring it. smeegl `dist` exists only because `prepare` or `pre-build` ran earlier. A stale `dist` rewrote 48 tracked files under `src/core`.
- A cold `pnpm run build` on a clean checkout leaves `packages/ntds/src/core/index.ts` modified (export order), and `format:check` and CI do not notice.
- design-toolkit's `oxfmt` reads design-foundation's generated CSS with no ordering between the two tasks. Commit `3318f8df` fixed the same class of problem for `constellation-tracker`.

## What Changes

- Add a root Turbo task `generate` and make `build` depend on it. Generators become tasks with declared ordering, inputs and outputs.
- ntds, icons, design-foundation: add a `generate` script (generator, then `license`, then formatting, so the output is in committed form). Their `build` scripts shrink to `pnpm tsdown`.
- Add Package Configuration `turbo.json` files (`extends: ["//"]`) for ntds, icons, design-foundation and design-toolkit. They declare per-package `generate` inputs, outputs and ordering.
- ntds: order `generate` before `index`, declare `@accelint/smeegl` as a `workspace:*` devDependency, and make `generate` depend on smeegl's `pre-build`.
- design-toolkit: order `format`, `format:check` and `check` after `^generate`.
- ntds: move spreet-dependent spritesheet generation out of `build` into an explicit `generate:masked` script. spreet is unpinned and not installed in CI.
- Update the docs that describe how to regenerate outputs (ntds docs page, icons README, design-foundation READMEs, `ARCHITECTURE.md` sections 6 and 8, `openspec/config.yaml`).
- **Contributor workflow change (not a package API change):** after editing `packages/ntds/icons/masked`, run `generate:masked` explicitly. `pnpm build` no longer regenerates the spritesheet.

## Capabilities

### New Capabilities
- `generation-task-orchestration`: how generated source files are produced, ordered, cached and verified in the monorepo build graph (ordering, tool freshness, clean-tree stability, cache correctness, and published-surface compatibility).

### Modified Capabilities
<!-- None. `land-defense-icons` keeps its requirements; its regeneration scenarios must still pass. -->

## Impact

- **Root config:** `turbo.json` (new `generate` task; `build` gains `generate`). Needs approval per `AGENTS.md`.
- **Packages touched:** `@accelint/ntds`, `@accelint/icons`, `@accelint/design-foundation` (scripts, new `turbo.json`, docs); `@accelint/design-toolkit` (new `turbo.json` only). `pnpm-lock.yaml` gains the ntds to smeegl link.
- **Dependency change (workspace-internal):** ntds `devDependencies` gains `@accelint/smeegl: workspace:*`. Needs approval per `AGENTS.md`.
- **Not touched:** `tooling/*` (including smeegl), `.github/workflows`, `lefthook.yml`, `scripts/*`.
- **Downstream dependents:** ntds has none in the workspace. icons feeds design-toolkit and map-toolkit. design-foundation feeds design-toolkit, map-toolkit and apps/next.
- **Behavior visible to developers:** the lefthook `index` job (`turbo run index --filter='[HEAD]'`) will run ntds `generate` (cached) before the ntds barrel.
- **Changeset:** patch changesets for `@accelint/ntds` and `@accelint/icons`. Their `exports` key sets remain unchanged, but moving normalization before tsdown changes generated declaration aliases; icons also ships normalized source maps and deterministic barrel import order.
- **Semver:** no public API change.

## Out of Scope

- smeegl exit codes, spreet provisioning or version pinning, and orphan-file deletion by smeegl or svgr.
- map-toolkit `build:icons` (stays manual).
- A CI step that fails on a dirty tree after build (see Open Questions in `design.md`).
- Turbo remote cache, `pre-build` handling in other workflows, and any change to `license` or `format` behavior.
