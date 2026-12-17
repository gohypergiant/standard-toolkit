---
change: fix-grid-layer-storybook-rendering
created_at: "2026-12-17T16:10:21Z"
started_at: "2026-12-17T16:17:53Z"
completed_at: "2026-12-17T16:41:19Z"
specs_touched: [map-toolkit-storybook-stories]
decisions:
  - id: D1
    choice: "Fix at the tsconfig level: add `./src/**/*.stories.tsx` to `include` in `packages/map-toolkit/tsconfig.dev.json`"
    rationale: "The root cause is a story-to-tsconfig mapping that c0399af0 broke. Restoring it fixes the Storybook JSX transform and the type coverage together, matches design-toolkit, and is one line in a package-local file. The design-time experiment showed the automatic runtime and 0 new type errors."
    alternatives: ["esbuild jsx automatic in vite.config.js or viteFinal", "import React in the 18 stories", "@vitejs/plugin-react in Storybook", "remove the stories exclusion from tsconfig.dist.json", "new tsconfig.stories.json referenced from the solution file"]
  - id: D3
    choice: "Verify rendering by hand with pnpm preview (six grid stories plus two other stories) instead of adding an automated browser test"
    rationale: "No repo mechanism runs stories, and adding one is a tooling and dependency decision outside this fix. The manual run is the only check for the symptom."
    alternatives: ["Vitest browser mode in map-toolkit"]
  - id: D4
    choice: "No changeset"
    rationale: "Only tsconfig.dev.json and an architecture doc change. No file under dist changes, so there is no semver impact (AGENTS.md: tests-only, Storybook-only and docs-only changes need none)."
    alternatives: ["a patch changeset"]
---

# Design

Motivation and scope: see `proposal.md`. Requirements: see `specs/map-toolkit-storybook-stories/spec.md`. Paths are relative to `packages/map-toolkit` (`MT`) unless noted.

## Current State

All 18 `src/**/*.stories.tsx` files lose their JSX settings in Storybook. Vite's esbuild transform finds a tsconfig per file (tsconfck, solution-style lookup) and copies only a few `compilerOptions`, including `jsx`. Storybook's Vite pipeline has no `@vitejs/plugin-react`, so the tsconfig is the only source of the JSX mode.

```
src/deckgl/grid-layers/mgrs/layer.stories.tsx
        |  tsconfck: nearest tsconfig.json = solution file ("files": [], no compilerOptions)
        v
  tsconfig.json --references--> tsconfig.dist.json  exclude "**/*.stories.tsx"          (no match)
                  |
                  +-----------> tsconfig.dev.json   include tests, src/test, .storybook  (no match)
        |  no referenced program matches -> solution file is used -> no `jsx`
        v
  Vite esbuild: classic JSX  ->  React.createElement("mgrsLayer", ...)
        v
  story imports no React  ->  ReferenceError: React is not defined  (render function)
```

- `c0399af0` added the stories `exclude` to `tsconfig.dist.json`. That matches the documented split (AGENTS.md: `typecheck` checks shipped source, `typecheck:dev` checks tests and Storybook). The gap is that `tsconfig.dev.json` (extends dist, `jsx: react-jsx`, `isolatedDeclarations: false`) was not given the stories.
- `packages/design-toolkit/tsconfig.dev.json` already lists `./src/**/*.stories.tsx` in `include`. `MT` is the odd one out.
- Files outside the stories (`src/**/*.ts`, `src/decorators/deckgl.tsx`, `.storybook/preview.tsx`) resolve to `tsconfig.dist.json` and keep the automatic runtime. `*.test.ts` resolves to `tsconfig.dev.json`.
- The unit-test pipeline (`@accelint/vitest-config/dom`) includes `@vitejs/plugin-react`, so Vitest would compile the same story correctly. Rendering stories under Vitest cannot reproduce the defect.
- Nothing in the gate touches stories: `pnpm run build` runs only `tsdown`, no CI workflow runs Storybook, and neither `typecheck` program lists a story.
- Checked at design time in a throwaway copy of the tsconfigs under `/tmp` (the repo was not edited):
  - Vite 7.3.8 `transformWithEsbuild` on `mgrs/layer.stories.tsx` emits `React.createElement("mgrsLayer"...)` with the current tsconfigs.
  - Adding `./src/**/*.stories.tsx` to the dev `include` makes it emit `jsx("mgrsLayer"...)` with a `react/jsx-runtime` import.
  - `tsc --noEmit -p tsconfig.dev.json` reports 121 errors before and 121 after. All are in `*.test.ts` files. The program then lists 18 story files and they add no errors.
  - A story with `<mgrsLayer notAProp={1} />` reports `TS2322 ... not assignable to type 'MGRSLayerProps'`, so the stories now guard the JSX typing.

## Desired End State

```
layer.stories.tsx --tsconfck--> tsconfig.json --references--> tsconfig.dist.json (excluded)
                                         \-----------------> tsconfig.dev.json   include "./src/**/*.stories.tsx"  MATCH
                                                                   | extends tsconfig.dist.json
                                                                   v
                                                      jsx: "react-jsx" -> Vite esbuild automatic runtime
                                                                   v
                                                      jsx("mgrsLayer", ...) -> story renders
```

Changes:
- `tsconfig.dev.json`: one `include` entry.
- `ARCHITECTURE.md` lines 29-30 describe the tsconfig split correctly.

Unchanged: layer code, fiber modules, `package.json`, `vite.config.js`, `.storybook/*`, `tsdown.config.ts`, `tsconfig.dist.json`, every emitted `dist` file, and the public export surface.

## Goals / Non-Goals

**Goals:**
- Every story renders in Storybook without a JSX-runtime error, and the six grid stories draw their grid.
- Stories are typechecked again, with no new `typecheck:dev` errors.

**Non-Goals:**
- Changing how Storybook, Vite or tsdown are configured.
- Measuring or changing layer performance. `BaseGridLayer` rebuilds all sublayers on every viewport change; research recorded this and this change leaves it alone.
- Running Storybook automatically in CI, or rendering stories in Vitest (see Decision 3).

## Patterns to Follow

- `packages/design-toolkit/tsconfig.dev.json`: stories listed in the dev program's `include`, dist program excludes them.
- `MT/tsconfig.dev.json`: dev extends dist and overrides `include`, `exclude`, `isolatedDeclarations` and `types`. Add the entry beside `./src/**/*.test.tsx`.

## Patterns to Avoid

- Importing `React` into stories to satisfy the classic runtime. It would be needed in every present and future story.
- Adding a JSX option to `tsconfig.json` (solution file). It is deliberately option-free (`files: []`) and is never a typecheck target.
- Adding stories back to `tsconfig.dist.json`. That puts them into the shipped-source `pnpm typecheck`.

## Resolved Decisions

### Decision 1: Fix at the tsconfig level, by adding stories to `tsconfig.dev.json`
**Choice:** Add `"./src/**/*.stories.tsx"` to `include` in `MT/tsconfig.dev.json`.

**Rationale:** The root cause is a story-to-tsconfig mapping that c0399af0 broke. Restoring the mapping fixes the Storybook transform and the type coverage together, the editor language server sees the same settings, and it matches `design-toolkit`. It is one line in a package-local file. The design-time experiment showed the transform flips to the automatic runtime and adds 0 type errors.

**Alternatives Considered:**
- `esbuild: { jsx: 'automatic' }` in `vite.config.js` or `viteFinal`: fixes Storybook only, leaves stories untyped and unknown to the editor, and hides the cause. Rejected.
- `import React` in 18 stories: churn, fragile for new stories, fights the `react-jsx` setup. Rejected.
- `@vitejs/plugin-react` in Storybook: a new dependency (approval needed), and the `react-vite` builder omits it. Rejected.
- Remove the stories exclusion from `tsconfig.dist.json`: reverses c0399af0 and puts stories back into the shipped-source `pnpm typecheck` (under `isolatedDeclarations: true`). Rejected.
- A new `tsconfig.stories.json` referenced from the solution file: one more file for no gain over the dev program. Rejected.

> Decision 2 (a unit-test guard over Vite's esbuild transform) was dropped after implementation as unnecessary. The ids of the other decisions are kept stable.

### Decision 3: Verify rendering by hand, not by an automated browser test
**Choice:** Verification runs `pnpm preview` (Storybook dev, port 6007) and loads the six grid stories plus one non-grid decorator story and one non-decorator story, in headless Chromium as the research did.

**Rationale:** No repo mechanism runs stories, and adding one is a tooling and dependency decision outside this fix. The manual run is the only check for the symptom; no automated guard is added (see Risks).

**Alternatives Considered:** Vitest browser mode in `MT` (needs new config; only `apps/next` has it). Deferred.

### Decision 4: No changeset
**Choice:** Skip the changeset.

**Rationale:** The change touches `tsconfig.dev.json` and an architecture doc. No file under `dist` changes, so there is no semver impact (AGENTS.md: tests-only, Storybook-only and docs-only changes need none). Evidence to collect: `pnpm run build` output for `MT` unchanged.

**Alternatives Considered:** A patch changeset. Rejected because it would publish a release with no consumer-visible change.

## Performance Implications

No hot path is touched. There is no change to deck.gl accessors, update triggers, `renderLayers`, or any file in the tsdown `entry` set, so the frame budget (16.67 ms) is not affected and no profile is needed. Accessibility: `design-toolkit` is not touched and no component markup or story content changes.

## Storybook Stories

No story is added or edited. The change makes these stories load:
- Verified directly: MGRS Default (zoom 9), CustomColor (zoom 5), Interactive (zoom 7); GARS Default, CustomColors, Interactive (zoom 7).
- Smoke checks for the other 12 story files: `SymbolLayer` (decorator story) and one story from another feature directory, such as `viewport` or `map-mode`.
- Expected observations at 1280x720 (from research with React defined): MGRS Default draws GZD 4 lines and 1 label, 10km 336 lines and 198 labels; GARS Default draws 30-minute 256 lines and 128 labels; Interactive stories emit `gridCell:hover` and `gridCell:click` with `mapId` equal to their map id.

## Risks / Trade-offs

- [No automated guard: a story that loses its tsconfig match would fail again in Storybook without failing any gate step] → Only `pnpm typecheck:dev` coverage and a manual Storybook run catch it. A unit test over `transformWithEsbuild` was tried and dropped; a CI Storybook build is listed under follow-ups.
- [Other stories may fail for a reason the `React` error masked] → Research re-ran only the six grid stories with `React` defined and saw no other errors. The smoke checks cover two more stories; report any other failure as a separate finding.
- [Stories in the dev program increase `typecheck:dev` time] → 18 files; measured 0 new errors. Report the before and after run times.
- [Stale `storybook-static` (built 2026-12-05 from different story code) misleads reviewers] → It is gitignored; rebuild with `pnpm build-storybook` if used for review.

## Migration Plan

1. Record baselines (`typecheck:dev` error count, stories in each program).
2. Edit `tsconfig.dev.json`; confirm `tsc --listFilesOnly` lists 18 stories for the dev program and 0 for the dist program.
3. Run `pnpm typecheck:dev` in `MT`: expect no new errors versus the 121 baseline errors in `*.test.ts` files.
4. Update `ARCHITECTURE.md` lines 29-30.
5. Run the gate in AGENTS.md order (`build`, `typecheck`, `test`, `lint`, `format`) plus `lint:fs`, and the Storybook run from Decision 3.
6. Rollback: revert the commit. There is no data, API or published artifact to migrate.

## Open Questions

No unresolved questions. Follow-ups the human may want to schedule, none of which change this design:
- `package.json` `sideEffects` lists `src` grid fiber files but not `dist/deckgl/grid-layers/{mgrs,gars}/fiber.js`. A self-reference build dropped the `dist` import, which suggests consumers that import the published grid fiber subpaths could lose the `extend(...)` call in production builds. Needs its own measurement, a patch changeset and approval.
- Spec, docs and docblock drift listed under the proposal's scope boundaries.
- A CI job that builds Storybook, or another automated guard, so a story-level failure reaches the gate.
