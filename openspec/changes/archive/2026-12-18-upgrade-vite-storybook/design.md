---
change: upgrade-vite-storybook
created_at: "2026-12-18T16:24:15Z"
started_at: "2026-12-18T16:28:46Z"
completed_at: "2026-12-18T18:37:46Z"
specs_touched: []
decisions:
  - id: D1
    choice: Storybook ^11 in both packages, stepping 9 -> 10 -> 11
    rationale: Latest stable target; automigrations only exist from 10
    alternatives: [stop at 10.6.11, jump directly 9 -> 11]
  - id: D2
    choice: Vite ^8 everywhere, after Storybook, with plugin-react 6.x
    rationale: Vitest, @tailwindcss/vite and Storybook 11 already allow Vite 8; plugin-react 6 Babel removal does not affect react() with no options
    alternatives: [plugin-react 5.2.0, stay on Vite 7]
  - id: D3
    choice: ESM config via import.meta.resolve with a resolved core.builder entry path
    rationale: Removes the reason the earlier attempt stopped (ea76d9ee); keeps pnpm hoisting protection
    alternatives: [bare package names without getAbsolutePath]
  - id: D4
    choice: Try Storybook 11 docgenServer first, fall back to docgenServer false with react-docgen-typescript
    rationale: Prefer supported path, keep documented fallback for the propFilter gap
    alternatives: [keep react-docgen-typescript from the start]
  - id: D5
    choice: Replace optimizeDeps.esbuildOptions with optimizeDeps.rolldownOptions, keep build.target esnext
    rationale: Avoids deprecation warnings and partial auto-conversion
    alternatives: [rely on auto conversion]
  - id: D6
    choice: Bump vite-tsconfig-paths to ^6, do not adopt resolve.tsconfigPaths
    rationale: Built-in option only covers files in tsconfig include and is Vite 8 only; adopting it is its own change
    alternatives: [switch to resolve.tsconfigPaths and drop the dependency]
  - id: D7
    choice: design-foundation keeps vite as optionalDependency, bumped to ^8
    rationale: Part of shipped manifest, only a type import uses it; changeset patch pending approval
    alternatives: [move to optional peer, leave at ^7]
  - id: D8
    choice: Add .storybook main.ts, manager.ts and design-toolkit preview.ts to tsconfig.dev.json in this change
    rationale: Those files are in no tsconfig and are what migrations break; engineer chose in-change coverage
    alternatives: [follow-up change, manual tsc runs only]
  - id: D9
    choice: Dependency bumps and tooling/vitest-config edit go through engineer approval
    rationale: AGENTS.md approval boundaries
    alternatives: []
---

# Design

## Current State

See proposal.md for motivation. Facts below come from research at `8a034c04`.

```
             vite 7.3.8 (single resolved version)
   ┌───────────────┬──────────────────┬─────────────────────┐
 Storybook 9.1.21   Vitest 5.1.2        tsdown / next build
 (builder-vite      via @accelint/      (do not use Vite)
  ^5-^7)            vitest-config
   │                 │ plugin-react 4.7.0 (vite <=7)
   │                 │ vite-tsconfig-paths 5.1.4
   ▼                 ▼
 design-toolkit, map-toolkit        ~20 packages, apps/next
```

- Storybook lives in `design-toolkit` (port 6006) and `map-toolkit` (port 6007). Both are `"type": "module"` but `.storybook/main.ts` uses `require.resolve` via `getAbsolutePath` and `__dirname`, which only works because the Storybook 9 loader tolerates it.
- `design-toolkit/.storybook/main.ts` sets `core.builder: getAbsolutePath('@storybook/builder-vite')` (a package directory), `typescript.reactDocgen: 'react-docgen-typescript'` with a `propFilter` and `tsconfigPath: ../tsconfig.dev.json`.
- `map-toolkit/.storybook/main.ts` has `viteFinal` (alias `@`), `managerHead`, `previewHead` and no docgen settings. Its `vite.config.js` sets `optimizeDeps.esbuildOptions` (esbuild specific) and `build.target: esnext`, with no `react()` plugin (automatic JSX runtime).
- Storybook's builder loads the package `vite.config.*`, so Vite 8 changes reach Storybook through those files.
- `main.ts`, `manager.ts` and `design-toolkit/preview.ts` are in no tsconfig, so type errors in them are not caught.
- `design-foundation` declares `vite` twice (devDependency and `optionalDependencies`, the latter ships in the published manifest) only for `import type { CSSModulesOptions } from 'vite'` in the deprecated `./lib/vite` helper.
- `@vitejs/plugin-react` and `vite-tsconfig-paths` are regular dependencies of the published `@accelint/vitest-config`.
- Stories (92) and docs MDX (90) import only `@storybook/react-vite`, `@storybook/addon-docs/blocks`, `storybook/actions|theming|manager-api` and `@storybook/addon-themes`. All of these still exist in Storybook 11.
- Visual regression runs against `apps/next` (Vitest browser, Playwright), not Storybook. No CI job builds Storybook; Vercel does.

## Desired End State

- One resolved `vite` 8.x across the workspace. Storybook 11.x in both packages. `@vitejs/plugin-react` and `vite-tsconfig-paths` at Vite 8 compatible majors.
- `.storybook/main.ts` files are valid ESM with no `require` or `__dirname`.
- `pnpm run build`, `typecheck`, `test`, `lint`, `format` and the CI-only checks pass. `pnpm --filter=@accelint/<pkg> build-storybook` and `preview` work for both packages.
- Unchanged: story and MDX content, public exports of published packages, apps/docs, visual-regression baselines, accessibility behavior of components (no component code changes).

## Goals / Non-Goals

**Goals:** a safe staged upgrade where each stage leaves the repo green; keep the Storybook UX (themes, docs container, code panel, sort order, Playground name); keep docs prop tables at least as good as today.

**Non-Goals:** Vitest, React, Tailwind or Playwright upgrades; new Storybook CI job; changing the `typecheck`/`typecheck:dev` split; the Vite 8 built-in `resolve.tsconfigPaths` migration; Storybook 12 prep beyond not using removed APIs.

## Patterns to Follow

- ESM config: `createRequire(import.meta.url)` or `import.meta.resolve` plus `fileURLToPath` for paths.
- `mergeConfig` use in `tooling/vitest-config` consumers (`dom.js`, `no-dom.js`).
- Precedent changeset for tooling preset changes: `669f68f2` (Vitest 5, `@accelint/vitest-config: minor`).

## Patterns to Avoid

- Skipping to Storybook 11 with `upgrade` directly: automigrations for versions below 10 are dropped, so 9 -> 10 -> 11 must be run in order.
- Treating `pnpm run build` as proof: tsdown does not touch Vite or Storybook. Verify with `build-storybook`, `preview` smoke and `pnpm typecheck`.
- Hand-editing generated `src/index.ts` barrels.

## Upgrade Order

```
Stage 0  baseline: build-storybook for both pkgs on Vite 7 / SB 9 (record warnings)
Stage 1  SB 9 -> 10 (+ ESM main.ts, core.builder path), still Vite 7
Stage 2  SB 10 -> 11 (docgen, themes, globals), still Vite 7 (SB 11 allows 6.3-8)
Stage 3  Vite 7 -> 8 + plugin-react + vite-tsconfig-paths + map vite.config
Stage 4  full gate, docs, changesets
```

Each stage is independently verifiable and revertable. Vite moves last because it is the largest runtime change (Rolldown, Oxc) and Storybook 11 already accepts both Vite 7 and 8, so a Vite regression is not confused with a Storybook one.

## Resolved Decisions

**Decision 1: Storybook goes to 11, via 10.**
Choice: ^11 in both packages, stepping 9 -> 10 -> 11 with `npx storybook@<major> upgrade` at each step. Rationale: target is the latest stable (11.0.7), and automigrations only exist from 10. Alternatives: stop at 10.6.11 (still ESM work, but another migration later; rejected); jump directly (loses automigrations).

**Decision 2: Vite goes to 8, after Storybook.**
Choice: ^8 in all four packages, `@vitejs/plugin-react` 6.x in `tooling/vitest-config` and `design-toolkit`. Rationale: Vitest 5.1.2, `@tailwindcss/vite` 4.3.5 and Storybook 11 already allow Vite 8; plugin-react 6 is the line that supports Vite 8 and its Babel removal does not affect `react()` with no options. Alternatives: plugin-react 5.2.0 (supports Vite 4-8, fewer changes, but remains on the Babel path; fallback if 6.x shows an issue with Vitest or Storybook); stay on Vite 7 (leaves the ecosystem moving ahead).

**Decision 3: ESM config via `import.meta.resolve`.**
Choice: replace `getAbsolutePath` with a helper that uses `fileURLToPath(import.meta.resolve(pkg))` (or `createRequire(import.meta.url).resolve`), and give `core.builder` the resolved builder entry (Storybook 10 requires an entry path, not a directory). Rationale: removes the reason the previous attempt stopped (`ea76d9ee`). Alternative: drop `getAbsolutePath` for bare names, which works in most setups but loses the hoisting protection the helper gives under pnpm; rejected as a change in behavior.

**Decision 4: Docgen for design-toolkit.**
Choice: first try the Storybook 11 default (`features.docgenServer`, `docgenTsconfig: 'auto'`) and compare Controls and Docs prop tables on a representative set (for example Button, DatePicker, Table) against the Stage 0 baseline. If tables regress because `propFilter` (hides `react-aria-components`, `@react-types/datepicker`, `node_modules` props) has no server equivalent, set `features.docgenServer: false` and install `react-docgen-typescript` and `@joshwooding/vite-plugin-react-docgen-typescript` ^0.7.0 explicitly, accepting that this path is removed in Storybook 12. Rationale: prefer the supported path, keep a documented fallback. Map-toolkit has no docgen config and takes the default.

**Decision 5: Replace `optimizeDeps.esbuildOptions` with the Vite 8 form.**
Choice: use `optimizeDeps.rolldownOptions` (Vite auto-converts partially; do it explicitly) and keep `build.target: esnext`. `supported` class-field flags have no Oxc equivalent; confirm they are unneeded at `esnext` and drop them. Rationale: avoids deprecation warnings and relies on documented API. Alternative: keep and rely on auto conversion (silent partial behavior).

**Decision 6 (superseded): Adopt `resolve.tsconfigPaths` and drop `vite-tsconfig-paths`.** Engineer chose to try the swap after Vite 8; tests (54/54), `test:projects`, `typecheck`, `lint`, `lint:deps` and both `build-storybook` runs pass with it, and `typecheck:dev` error counts are unchanged (135/121). `no-dom.js`, design-toolkit and design-foundation now set `resolve.tsconfigPaths: true`. Original decision follows for the record.

**Decision 6: Keep `vite-tsconfig-paths`; do not adopt `resolve.tsconfigPaths`.**
Choice: bump to ^6 (no intentional breaking changes). Rationale: the built-in option is Vite 8 only and applies only to files covered by the tsconfig `include`, which differs from today's behavior across the packages' `tsconfig.dev.json` setups; adopting it is its own change. Alternative: switch now and drop the dependency (follow-up candidate).

**Decision 7 (superseded): `design-foundation` moves `vite` to an optional peer dependency (`^8.0.0`, `peerDependenciesMeta.vite.optional`); the devDependency stays. Engineer chose this after the Vite 8 bump; changeset is minor because `./lib/vite` consumers must now install `vite` themselves. Original decision follows.**
**Decision 7: `design-foundation` keeps `vite` as an optionalDependency, range bumped to ^8.**
Choice: bump both the devDependency and the optionalDependency to ^8. Rationale: it is part of the shipped manifest; only a type import uses it, so the range change is low risk but visible to consumers, hence a changeset (patch) pending approval. Alternatives: move to optional peer (changes the published contract, out of scope); leave at ^7 (two Vite majors installed in the workspace for consumers who opt in, and `CSSModulesOptions` could drift).

**Decision 8: Make config files type-checked where cheap.**
Choice: add `.storybook/main.ts`, `manager.ts` (and design-toolkit `preview.ts`) to each package's `tsconfig.dev.json` in this change, so `typecheck:dev` covers them, and set `moduleResolution` compatible with Storybook 10 (`bundler`, `node16` or `nodenext`) if the check flags it. Do this in Stage 1 so later stages are checked. Rationale: those files are in no tsconfig today and are exactly what migrations break; the engineer chose in-change coverage (Open Question 3). Keep `tsconfig.dist.json` unchanged so shipped typecheck is unaffected. Alternative: follow-up change (rejected by the engineer).

**Decision 9: Dependency changes go through approval.**
Per AGENTS.md, the dependency bumps and the `tooling/vitest-config` edit require engineer approval before implementation; the proposal lists them.

## Accessibility, Performance, Stories

- No component code changes, so no react-aria or keyboard change. The Storybook a11y addon is not used today. The check is that stories and the docs container still render (spot check keyboard focus in the manager UI after theme API changes).
- No map-toolkit hot path (deck.gl accessors, event dispatch) is edited. The only runtime-affecting file is `map-toolkit/vite.config.js` (dev/build only). Frame-budget analysis not applicable; verify `StrictMode` decorator and `withDeckGL` stories (MGRS zoom 9, GARS zoom 7) still draw per `map-toolkit-storybook-stories`.
- Stories demonstrating the change: existing ones only. Smoke set: design-toolkit Button, DatePicker, Table; map-toolkit MGRS Default/Interactive and GARS grid stories.

## Risks / Trade-offs

- [Docgen regression in design-toolkit] -> Stage 0 baseline comparison, Decision 4 fallback.
- [Vite 8 changes CJS default-import interop, breaking a dependency such as geodesy or deck.gl pieces in map-toolkit] -> run the map Storybook and unit tests; use `legacy.inconsistentCjsInterop` only as a documented stopgap.
- [`@vitejs/plugin-react` 6 and Vitest/jsdom tests behave differently from 4.7.0, with about 20 packages affected] -> run the full `pnpm run test`; fall back to 5.2.0 (Decision 2).
- [`vite-tsconfig-paths` 6 `projectDiscovery` change in monorepo roots] -> run root-level Vitest aggregate and each package's tests.
- [Published `@accelint/vitest-config` consumers outside the repo on Vite 6/7] -> minor changeset with explicit Vite 8 requirement (confirmed by engineer, Open Question 1); 5.2.0 is a technical fallback only.
- [Storybook 11 code panel and non-wrapped standalone MDX change docs appearance] -> visual spot check; `codePanel: true` is already set.
- [Not verifiable from repo] Vercel project settings, Node version used there, and `pnpm install` peer warnings (not observed in research) -> run `pnpm install` at Stage 0 and 4 and report; confirm Vercel Node is 22.12+ (Storybook 11 minimum) before merge.
- [No CI job builds Storybook, so breakage can reach Vercel only] -> run `build-storybook` locally for both packages and report the evidence.

## Migration Plan

Work on branch `build/storybook-11`. Each stage ends with its checks (below) and its own commit only if the engineer asks. Rollback is reverting the stage's manifest and lockfile edits. After merge, confirm both Vercel Storybook deployments build.

Per-stage checks: `pnpm install`, `pnpm --filter=@accelint/design-toolkit build-storybook`, `pnpm --filter=@accelint/map-toolkit build-storybook`, `preview` smoke for both. Final gate in AGENTS.md order plus `pre-build`, `format:check`, `lint:fs`, `lint:deps`, `lint:rac`, `lint:package`, `typecheck:scripts`.

## Open Questions

1. Should `@accelint/vitest-config` require Vite 8 (plugin-react 6) or keep Vite 6/7 support (plugin-react 5.2.0)? This changes the semver note and consumer migration, so it needs engineer input before the dependency edit. Default proposed: Vite 8 with a minor changeset.
   - **Answer:** Use Vite 8 with plugin-react 6. Confirms Decision 2; the 5.2.0 fallback stays only for a technical failure, not for consumer Vite 7 support.
2. Is the Vercel build image on Node 22.12 or newer? Not verifiable from the repo.
   - **Answer:** Yes (stated by the engineer; still not verifiable from the repo).
3. Does the engineer want `main.ts`/`manager.ts` added to a tsconfig (Decision 8 alternative) in this change or as a follow-up?
   - **Answer:** In this change. Decision 8 updated to match.
