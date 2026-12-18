# Proposal

## Why

Driving requirement: the MGRS and GARS grid-layer stories in `@accelint/map-toolkit` Storybook do not draw a grid. The decorator stories show only the basemap, and the Interactive stories show the Storybook error screen. The research inputs carry no ticket ID.

Research found one root cause, and it is not in the grid layers. All 50 of 50 stories (Storybook dev server and production build) throw `ReferenceError: React is not defined` in their `render` function.

- Commit `c0399af0` (2026-12-12, "build: isolated declarations for map-toolkit") added `**/*.stories.tsx` to the `exclude` of `tsconfig.dist.json`. `tsconfig.dev.json` never listed stories in `include`.
- Vite finds a tsconfig per file (tsconfck), so all 18 `*.stories.tsx` files now resolve to the solution `tsconfig.json` (`files: []`, no `compilerOptions`). Vite's esbuild therefore gets no `jsx: react-jsx` and emits classic `React.createElement(...)`.
- No story imports `React`, and Storybook's Vite pipeline has no `@vitejs/plugin-react`. Files outside `*.stories.tsx` (for example `src/decorators/deckgl.tsx`) still resolve to `tsconfig.dist.json` and use the automatic runtime.
- With `React` defined by a network-level patch, all six grid stories rendered correctly (lines, labels, hover and click events). The fiber registration, `sideEffects`, library interop and layer logic need no fix for rendering.

Why it stayed hidden: no gate step builds, runs or typechecks a story. `pnpm run build` does not build Storybook, no CI workflow runs Storybook, and no tsconfig program contains the story files.

## What Changes

- Add `./src/**/*.stories.tsx` to `include` in `packages/map-toolkit/tsconfig.dev.json`, the same entry `packages/design-toolkit/tsconfig.dev.json` already has. Stories then resolve to a program that extends `tsconfig.dist.json` (`jsx: react-jsx`), which restores the automatic runtime in Storybook. Stories also return to `pnpm typecheck:dev`, which checks the JSX typing of `<mgrsLayer>` and `<garsLayer>`.
- Correct `packages/map-toolkit/ARCHITECTURE.md` lines 29-30, which say `tsconfig.dist.json` covers stories and `tsconfig.dev.json` covers only tests.
- No change to layer code, fiber modules, `package.json`, `vite.config.js`, `.storybook/*` or `tsdown.config.ts`. No dependency changes.
- **BREAKING**: none. Nothing in `dist` or the published `exports` changes.

## Capabilities

### New Capabilities
- `map-toolkit-storybook-stories`: every `@accelint/map-toolkit` story file compiles with the automatic JSX runtime in Storybook's Vite pipeline, and belongs to a typechecked TypeScript program.

### Modified Capabilities
None. `coordinate-grid-layers` is not changed (see scope boundaries).

## Scope Boundaries (out of scope)

- Drift between `coordinate-grid-layers` spec, `.docs.mdx` pages and code that research recorded: draw order, `GridZones.getGridRange` vs `getZones`, GARS `labelMaxZoom`, 100km layers empty at zoom 9 and above, unvalidated custom `zoomRanges`, `@ngageoint/*` "peer" wording and the `grid-js` link target.
- Event-name strings in story docblocks and log text (`grid.hover.enter`, `grid.click`, `gridcell:hover`) and the `enableEvents` example in the `base-grid-layer.ts` docblock. The emitted names are `gridCell:hover` and `gridCell:click`.
- The `package.json` `sideEffects` list, which has `src` entries for the grid fiber modules but no `dist` entries. This does not affect Storybook (the `@/` alias path keeps the side effect), but a self-reference build dropped the `dist` grid fiber import. It changes a published manifest and needs its own measurement and approval.
- An automated guard against stories losing their JSX settings (a unit test over Vite's esbuild transform was tried and dropped), a CI job that builds or runs Storybook, `@storybook/addon-vitest` (peers `vitest ^3||^4`, installed 5.1.2) and `@storybook/test-runner`. These are shared tooling or new dependencies and need approval.
- Missing `apps/docs` grid-layer pages that `deckgl/index.mdx` links to.
- Fixing the 121 existing `typecheck:dev` errors, all in `*.test.ts` files. A trial run at design time showed the 18 stories add none.

## Impact

- Packages touched: `@accelint/map-toolkit` only (`tsconfig.dev.json` and `ARCHITECTURE.md`). `design-toolkit` is not touched.
- Downstream dependents: `apps/next` consumes the `map-toolkit` `dist`. The emitted JavaScript and declarations do not change.
- Dependencies: none added.
- Semver and changeset: none needed. The change is config and docs only, and no shipped source under `dist` changes (AGENTS.md: tests-only, Storybook-only and docs-only changes need no changeset).
- Verification: the full gate (`build`, `typecheck`, `test`, `lint`, `format`), `pnpm typecheck:dev` before and after, and a Storybook run that loads the six grid stories.
