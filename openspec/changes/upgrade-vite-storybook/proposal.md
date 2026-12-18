# Proposal

## Why

The workspace is on Vite 7.3.8 and Storybook 9.1.21 while the latest stable releases are Vite 8.4.4 and Storybook 11.0.7. Vitest 5.1.2 and `@tailwindcss/vite` 4.3.5 already accept Vite 8, but `@vitejs/plugin-react` 4.7.0 stops at Vite 7, so the Vite 8 move is blocked by the plugin and Storybook, not by the test runner. Storybook 9 is two majors behind and Storybook 11 drops automigrations for versions below 10, so the upgrade has to go 9 -> 10 -> 11. An earlier attempt stopped at 9.1.16 because of ESM issues (commit `ea76d9ee`); the ESM work is now a known, scoped task.

## What Changes

- Upgrade `vite` from ^7.2.7 to ^8 in `design-toolkit`, `map-toolkit`, `design-foundation` and `apps/next`.
- Upgrade `storybook` and `@storybook/{addon-docs,addon-themes,builder-vite,react-vite}` from ^9.1.16 to ^11 in `design-toolkit` and `map-toolkit`. Add `typescript` as a Storybook peer where it is required.
- Upgrade `@vitejs/plugin-react` from ^4.3.2 to a Vite 8 compatible release in `tooling/vitest-config` (regular dependency) and `design-toolkit`. Repo call sites use `react()` with no options, so the removed Babel option is not used.
- Upgrade `vite-tsconfig-paths` from ^5.1.4 to ^6 in `tooling/vitest-config`, `design-toolkit` and `design-foundation`.
- Convert both `.storybook/main.ts` files to valid ESM: remove `require.resolve` and `__dirname`, and give `core.builder` a fully resolved entry path.
- Replace `typescript.reactDocgen` with the Storybook 11 docgen setup in `design-toolkit`, and decide how the `propFilter` behavior is preserved.
- Replace the esbuild-specific `optimizeDeps.esbuildOptions` in `map-toolkit/vite.config.js` with the Vite 8 equivalent.
- Fix anything Storybook 10 and 11 migrations flag in `preview` and `manager` files (for example `addon-themes` API changes, `initialGlobals`).
- Update the `design-foundation` `vite` entry (devDependency and optionalDependency) as needed.
- Update contributor docs that name affected commands or setup.
- **BREAKING (tooling consumers):** `@accelint/vitest-config` will depend on a Vite 8 only `@vitejs/plugin-react`, so consumers of the published preset need Vite 8 (Vitest 5.1.2 already allows it).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
None. The existing `map-toolkit-storybook-stories` requirements (automatic JSX runtime in dev and prod builds, MGRS/GARS grid rendering, `typecheck:dev` coverage) must keep holding but do not change.

This change sets `skip_specs: true` in `.openspec.yaml`: it is a tooling upgrade with no spec-level behavior change.

## Impact

- **Packages touched:** `@accelint/design-toolkit`, `@accelint/map-toolkit`, `@accelint/design-foundation`, `@accelint/vitest-config`, `apps/next`, root `pnpm-lock.yaml`.
- **Downstream dependents:** about 20 workspace packages consume `@accelint/vitest-config`; Vercel Storybook deployments for design-toolkit and map-toolkit run `build-storybook` (see `documentation/DEPLOYMENT.md`).
- **Not affected:** `apps/docs` (Next + Fumadocs, no Vite), `next build`, tsdown builds, published runtime exports.
- **Approval needed (AGENTS.md):** dependency upgrades, and the `tooling/vitest-config` change.
- **Changeset:** `@accelint/vitest-config` needs one (expected minor, matching the Vitest 5 precedent `669f68f2`, with Vite 8 stated in the note). `design-foundation` needs one only if its `vite` optionalDependency range changes; to be confirmed in design. Storybook-only changes in design-toolkit and map-toolkit need none.
- **Out of scope:** upgrading Vitest, Playwright, Tailwind or React; removing the deprecated `design-foundation` Vite helpers; changing visual-regression baselines (they run against `apps/next`, not Storybook); adding a Storybook CI job; rewriting stories or MDX beyond what migrations require; Dependabot/Renovate setup.
