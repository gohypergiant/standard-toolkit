# Tasks

Stages follow design.md "Upgrade Order". Each group leaves the repo green and is independently revertable. All dependency edits and the `tooling/vitest-config` edit need engineer approval before they are made (AGENTS.md, design Decision 9). Do not run `git commit` unless the engineer asks.

## 1. Baseline and Storybook 9 -> 10 (Vite stays 7)

Depends on: nothing.

- [x] 1.1 [PKG:design-toolkit] [PKG:map-toolkit] Run `pnpm install`, then `pnpm --filter=@accelint/design-toolkit build-storybook` and `pnpm --filter=@accelint/map-toolkit build-storybook` on the current Vite 7 / SB 9 tree. Record warnings and capture Controls/Docs prop tables for Button, DatePicker and Table (design-toolkit) as the docgen baseline. Test: both builds exit 0 and the baseline notes (warnings, prop table screenshots or text) are saved for later comparison.
- [x] 1.2 [PKG:design-toolkit] [PKG:map-toolkit] Add `.storybook/main.ts`, `manager.ts` and design-toolkit `preview.ts` to each package's `tsconfig.dev.json`, keeping `tsconfig.dist.json` unchanged (Decision 8). Test: `pnpm --filter=@accelint/<pkg> typecheck:dev` runs on the new files (fix own regressions) and `pnpm --filter=@accelint/<pkg> typecheck` is unchanged and passes.
- [x] 1.3 [PKG:design-toolkit] [PKG:map-toolkit] Bump `storybook` and `@storybook/{addon-docs,addon-themes,builder-vite,react-vite}` to ^10 (approval first), run `npx storybook@10 upgrade` automigrations, and set tsconfig `moduleResolution` to `bundler`/`node16`/`nodenext` if flagged. Test: `pnpm install` succeeds and `typecheck:dev` passes for both packages.
- [x] 1.4 [PKG:design-toolkit] [PKG:map-toolkit] Convert both `.storybook/main.ts` to valid ESM: replace `getAbsolutePath`/`require.resolve`/`__dirname` with `import.meta.resolve` + `fileURLToPath` (or `createRequire(import.meta.url)`), and give `core.builder` (design-toolkit) a fully resolved builder entry path (Decision 3). Test: `build-storybook` exits 0 for both packages and `pnpm --filter=@accelint/<pkg> preview` starts (design 6006, map 6007) and renders Button (design) and MGRS Default (map) with no config errors.

## 2. Storybook 10 -> 11 (Vite stays 7)

Depends on: group 1.

- [x] 2.1 [PKG:design-toolkit] [PKG:map-toolkit] Bump Storybook packages to ^11 (approval first), add `typescript` where it is a required peer, run `npx storybook@11 upgrade`, and apply the 11 migrations to `preview`/`manager` (`globalTypes` -> `initialGlobals` if used, `addon-themes` `useThemeParameters` removal, `sidebar.filters`). Test: `pnpm install` succeeds, `typecheck:dev` passes for both, and `build-storybook` exits 0 for both.
- [x] 2.2 [PKG:design-toolkit] (Decision: engineer accepted the leaked node_modules props because builder-side docgen is being deprecated; no fallback and no new dependencies. Button shows 42 props vs 10 baseline, DateField 34 vs 11, Table matches. `typescript.reactDocgen*` removed from design-toolkit `main.ts`; build-storybook exits 0.) Try the Storybook 11 default docgen (`features.docgenServer`, `docgenTsconfig: 'auto'`), removing `typescript.reactDocgen`/`reactDocgenTypescriptOptions`. Compare Button, DatePicker and Table prop tables with the 1.1 baseline. If `react-aria-components`, `@react-types/datepicker` or `node_modules` props leak because `propFilter` has no equivalent, set `features.docgenServer: false` and add `react-docgen-typescript` and `@joshwooding/vite-plugin-react-docgen-typescript` ^0.7.0 (approval first) with the existing options (Decision 4). Test: Controls and Docs tables match the baseline for the three components; the chosen path and reason are recorded in the task notes.
- [x] 2.3 [PKG:design-toolkit] [PKG:map-toolkit] (Engineer verified all items manually in `preview`: pass.) Smoke the SB 11 UI: manager theme and brand title, light/dark theme switcher, docs container theme, Code panel, standalone MDX pages, sort order (Foundation, Layout, Components), `Playground` default name, `StrictMode` decorator, and keyboard focus in the manager. Verify map stories per `map-toolkit-storybook-stories`: MGRS zoom 9 (GZD 4 lines/1 label, 10km 336 lines/198 labels), GARS zoom 7 (30-minute 256 lines/128 labels), Interactive stories emit `gridCell:hover`/`click`. Test: each item above is observed in `preview` and listed with pass/fail; no console missing-React errors.

## 3. Vite 7 -> 8 with plugin-react 6 and vite-tsconfig-paths 6

Depends on: group 2 (Vite moves last so regressions are not confused with Storybook).

- [x] 3.1 [PKG:vitest-config] Bump `@vitejs/plugin-react` to ^6 and `vite-tsconfig-paths` to ^6 in `tooling/vitest-config`, and `vite` to ^8 in `apps/next` (approval first; this edits shared tooling, so list the ~20 consumer packages for the engineer). Test: `pnpm install` resolves a single `vite` 8.x for Vitest, and `pnpm run test` passes across the workspace, including the root aggregate `vitest.config.ts`. If plugin-react 6 fails with Vitest or jsdom, fall back to 5.2.0 (Decision 2) and record why.
- [x] 3.2 [PKG:design-toolkit] [PKG:map-toolkit] [PKG:design-foundation] Bump `vite` to ^8, `@vitejs/plugin-react` to ^6 (design-toolkit) and `vite-tsconfig-paths` to ^6 (design-toolkit, design-foundation), including the design-foundation `optionalDependencies` entry (Decision 7). Do not adopt `resolve.tsconfigPaths` (Decision 6). Test: `pnpm install` resolves one Vite 8.x, `pnpm run lint:deps` passes, and `pnpm --filter=@accelint/design-foundation typecheck` passes with the `CSSModulesOptions` type import.
- [x] 3.3 (Engineer verified in preview: pass.) [PKG:map-toolkit] Replace `optimizeDeps.esbuildOptions` in `vite.config.js` with `optimizeDeps.rolldownOptions`, keep `build.target: 'esnext'`, and drop the `supported` class-field flags only after confirming they are unneeded at `esnext` (Decision 5). Test: `build-storybook` and `preview` run with no Vite deprecation warning for `esbuildOptions`, and map stories (MGRS, GARS, a deck.gl story using geodesy) render. If CJS default-import interop breaks a dependency, use `legacy.inconsistentCjsInterop` only as a documented stopgap.
- [x] 3.4 (Engineer verified in preview: pass.) [PKG:design-toolkit] [PKG:map-toolkit] Re-run Storybook on Vite 8: `build-storybook` for both, `preview` smoke from 2.3 (themes, docs container, Button, DatePicker, Table, MGRS/GARS), and `typecheck:dev`. Test: both builds exit 0 with no new warnings versus the 1.1 baseline, and the 2.3 checklist still passes.

## 4. Final gate, docs and changesets

Depends on: groups 1-3.

- [x] 4.1 [PKG:design-toolkit] [PKG:map-toolkit] [PKG:design-foundation] [PKG:vitest-config] Update contributor docs that name affected setup (`documentation/DEPLOYMENT.md`, `CONTRIBUTING.md`, package READMEs, `design-foundation/ARCHITECTURE.md` if wording changes), checking `apps/docs/.index.json` before touching docs. Test: grep for stale Storybook 9, Vite 7 or removed-API mentions returns none, and each documented command runs as written.
- [x] 4.2 [PKG:vitest-config] [PKG:design-foundation] Add changesets: `@accelint/vitest-config` minor stating consumers need Vite 8 (precedent `669f68f2`), and `@accelint/design-foundation` patch for the `vite` optionalDependency range (pending engineer approval). Skip changesets for Storybook-only edits. Test: `pnpm changeset status` lists the expected packages and bump types.
- [x] 4.3 [PKG:design-toolkit] [PKG:map-toolkit] [PKG:design-foundation] [PKG:vitest-config] Run the full verification gate in order: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`, then `pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`; re-run `build-storybook` for both packages. Test: every command exits 0, a single Vite 8.x appears in `pnpm-lock.yaml`, regenerated tracked files are reviewed, and the report lists commands, results, `pnpm install` peer warnings, and gaps (Vercel Node 22.12+ and Vercel build not verifiable from the repo).

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Group 2** must wait for group 1 (Storybook 11 automigrations only run from 10, and the ESM `main.ts` conversion carries forward).
- **Group 3** must wait for group 2 (Vite moves last so a Vite regression is not confused with a Storybook one).
- **Group 4** must wait for groups 1-3 (final gate runs on the finished tree).

**Independent tasks (can run in parallel):**
- 1.2 (tsconfig coverage) can run alongside 1.1 (baseline); both only read the current tree.
- Within a group, the design-toolkit and map-toolkit edits are independent and can be split between agents.
- 3.1 (`tooling/vitest-config`, `apps/next`) and 3.2 (package `vite` bumps) both edit manifests and the lockfile, so run them in one pass rather than in parallel.
- 4.1 (docs) and 4.2 (changesets) are independent of each other.

**Sequential dependencies:**
- 1.3 -> 1.4 (bump before ESM conversion), 2.1 -> 2.2 -> 2.3 (bump, docgen, then smoke), 3.1/3.2 -> 3.3 -> 3.4 (bump before config change and re-run).

**Critical path:**
1.1 -> 1.3 -> 1.4 -> 2.1 -> 2.2 -> 2.3 -> 3.1/3.2 -> 3.3 -> 3.4 -> 4.3

**Recommended implementation order:**
1. Group 1 (run 1.1 and 1.2 together, then 1.3, 1.4).
2. Group 2 in order.
3. Group 3 in order.
4. Group 4 (4.1 and 4.2 in parallel, then 4.3).

## Workflow follow-up

- After merge, confirm both Vercel Storybook deployments (design-toolkit, map-toolkit) build.
- Archive the change after review requirements are satisfied.
