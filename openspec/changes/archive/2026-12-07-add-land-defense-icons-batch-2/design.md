---
change: add-land-defense-icons-batch-2
created_at: "2026-12-04T17:57:58Z"
started_at: "2026-12-04T18:02:45Z"
completed_at: "2026-12-04T18:42:00Z"
specs_touched: [land-defense-icons]
decisions:
  - id: D1
    choice: Add all 7 zip icons; leave the shipped humvee alone
    rationale: humvee already ships and the zip has no humvee artwork (confirmed not needed); anchor and general-station are wanted, the ticket is out of date
    alternatives: [add only the 5 ticket icons, replace humvee with a redesign]
  - id: D2
    choice: Normalize artwork by translation into the 24px frame at native size, recolored to #898989
    rationale: SVGR forces a 24 viewBox without rescaling path data and does not map #C3C5C7; translation preserves the supplied design
    alternatives: [scale up to the family's 22px extent, change svgr.config.mjs to map #C3C5C7]
  - id: D3
    choice: Edit the main land-defense-icons spec in place (widen to 25 icons, totals 266) and carry no spec delta
    rationale: One source of truth for the icon contract; separate batch-2 requirements would duplicate batch 1 and leave two conflicting totals after archive
    alternatives: [ADDED batch-2 requirements, new capability land-defense-icons-batch-2]
  - id: D4
    choice: air-defense-artillery, troops and truck go in map dynamic; military-installation and communication-site go in map static
    rationale: Matches the batch-1 mobile/static split and existing static entries; no new group needed
    alternatives: [new land defense group]
  - id: D5
    choice: One @accelint/icons minor changeset, no design-toolkit changeset; correct README 230+ and docs 268 counts
    rationale: Same as batch 1; the catalog is excluded from the design-toolkit build and the counts are stale
    alternatives: [patch bump, leave counts stale]
  - id: D6
    choice: Verify with the AGENTS.md gate in order plus lint:package, lint:fs, lint:deps, a 266-per-layer count including .d.ts, and a grep for leftover #C3C5C7
    rationale: build is not a type gate for design-toolkit and publint does not catch a missing .d.ts
    alternatives: [build and publint only]
---

# Design

## Current State

- `@accelint/icons` ships 259 icons. Pipeline: `src/svg/<name>.svg` -> `pnpm generate:icons` (SVGR + SVGO via `svgr.config.mjs` and `src/template.js`) -> `src/icons/<name>.tsx` + `src/icons/index.ts` barrel -> tsdown build writes the `package.json` `exports` map (`exports: true`) and `dist/*.js`/`*.d.ts` (unbundled, treeshaken).
- SVGR rewrites the root to `viewBox="0 0 24 24"` and `fill="none"` and drops `width`/`height`, but it does NOT scale path data. It maps only `#898989`, `#fff`, `#ffffff` and `white` to `currentColor`.
- Existing sources: `#898989` fill, 24px frame, about 1px padding, chunky filled silhouettes. `humvee` (batch 1, 285fdb6e) already exists in all layers and in the catalog.
- Catalog: `packages/design-toolkit/src/icons/catalog.tsx` is a hand-maintained object of groups (`actions`, `symbols`, `map dynamic`, `map static`, `controls`, `feedback`), each `{ name, icon: <Icon.X /> }`. Rendered by `icons.stories.tsx` (`Foundation/Icons`). Excluded from the design-toolkit build (`'!src/icons'`).
- The icons package has no tests. Completeness was checked once by counts in batch 1.
- Supplied zip (a zip supplied outside the repo, untrusted, extract into an empty directory): 7 SVGs, each one `<path>` with fill `#C3C5C7`, own viewBox (20x20, 22x16, 18x20, 19x20, 17x20, 16x20), `width`/`height` set. No `humvee.svg`. Extra: `anchor`, `general-station`.

```
zip svg --(normalize: viewBox, center, fill)--> src/svg/<n>.svg
   --> pnpm generate:icons --> src/icons/<n>.tsx + index.ts line
   --> tsdown build --> package.json exports + dist/<n>.js,.d.ts
   --> catalog.tsx entry (hand) --> Foundation/Icons story
```

## Desired End State

- 7 new icons (`air-defense-artillery`, `anchor`, `communication-site`, `general-station`, `military-installation`, `troops`, `truck`) in every layer; 266 total. Behavior is in `openspec/specs/land-defense-icons/spec.md`.
- 259 existing icons, root `src/index.ts`, and design-toolkit `dist` unchanged.
- README and docs-page counts match the real total.

## Goals / Non-Goals

**Goals:** satisfy the existing icon contract with minimal geometry change; additive release; one catalog entry per icon.

**Non-Goals:** no variants, no humvee change, no anchor/general-station, no new test framework, no edits to `svgr.config.mjs` or other tooling (root/tooling edits need approval). Accessibility: icons are plain SVG components (no react-aria); the catalog story only renders them, so no keyboard or focus behavior changes. Title/titleId behavior comes from the template unchanged.

## Patterns to Follow

- `packages/icons/AGENTS.md` icon contract (sizing, `currentColor`, title props).
- Batch-1 precedent: `.changeset/land-defense-icons.md` (`minor`), catalog placement of platforms in `'map dynamic'` and installations in `'map static'`.
- The main spec's layer-count scenarios define the check; they now use 266.

## Patterns to Avoid

- Hand-editing root `src/index.ts` (generated; `pnpm indexer`).
- Committing or running anything from the extracted zip directory; keep scripts outside it.
- Leaving `#C3C5C7` in committed sources (SVGR will emit it verbatim).

## Decisions

### Decision 1: Scope is all 7 zip icons
- **Choice:** Add all seven (`anchor` and `general-station` included, confirmed wanted; the ticket is out of date). Do not touch `humvee` (confirmed not needed).
- **Rationale:** The ticket's humvee already ships and the zip omits it. The two extras are wanted.
- **Alternatives:** add only the 5 ticket icons; replace humvee with a redesign (no artwork supplied).

### Decision 2: Normalize artwork by translation, not scaling, into the 24px frame
- **Choice:** Wrap or rewrite each path so it is centered in `0 0 24 24` at its native size, with fill `#898989`. Keep path shapes; record the offset applied. Verify bounds within 0 to 24.
- **Rationale:** SVGR forces a 24 viewBox without rescaling, so un-normalized sources would render off-center or clipped. Translation preserves the supplied design exactly.
- **Alternatives:** scale up to the family's 22px extent (changes artwork, risks mismatch with the designer's intent; revisit under Open Question 3); change `svgr.config.mjs` to also map `#C3C5C7` (tooling edit, affects all icons, one existing `slash.svg` uses that color and would change output).

### Decision 3: Edit the main spec in place
- **Choice:** Widen the existing `openspec/specs/land-defense-icons/spec.md` requirements to cover all 25 icons and update totals to 266. Only the normalization rule for the 5 supplied icons is new text. No spec delta in this change.
- **Rationale:** Batch-2 contract requirements would repeat batch 1 (rendering, accessible title, inventory, collision, catalog) and leave two totals (259 and 266) that can drift. Editing in place keeps one source of truth and removes the archive-time reconcile step.
- **Alternatives:** ADDED requirements with their own totals; new capability `land-defense-icons-batch-2` (not a durable behavior boundary).

### Decision 4: Catalog placement
- **Choice:** `air-defense-artillery`, `troops`, `truck` in `'map dynamic'`; `military-installation`, `communication-site`, `anchor`, `general-station` in `'map static'`. Keep the catalog's loose alphabetical order.
- **Rationale:** Matches batch-1 mobile/static split and existing static entries (`building`, `radar-site`). No new group needed.
- **Alternatives:** a new "land defense" group (not used in batch 1; changes catalog structure).

### Decision 5: Release and doc counts
- **Choice:** One changeset, `@accelint/icons: minor`. No design-toolkit changeset. Update README "230+" lines and the docs-page "268" to the real count (266) or neutral wording; fix only the count, not the `.index.json` path mismatch.
- **Rationale:** Same as batch 1; counts are stale and hard-coded.
- **Alternatives:** patch bump (new exports are a minor under the repo's policy); leave counts stale.

### Decision 6: Verification
- **Choice:** Run the AGENTS.md gate in order (`build`, `tsc -p tsconfig.dist.json` in design-toolkit and map-toolkit, `test`, `lint`, `format`) plus `lint:package`, `lint:fs`, `lint:deps`. Count layers (266 each, `.d.ts` included) and grep generated files for `#C3C5C7`. Stories: `Foundation/Icons` demonstrates the change. No visual-regression baseline covers it.
- **Rationale:** `build` is not a type gate for design-toolkit; `publint` does not catch a missing `.d.ts`.

## Risks / Trade-offs

- [Visual mismatch: 16 to 22px Material-style glyphs next to 24px chunky silhouettes] -> Translation-only keeps the design; note in the PR; allow later rescale.
- [Path closure and `evenodd` in `air-defense-artillery` not verified] -> Check each path data and render at 12/16/20/24px before generation.
- [`pnpm`/SVGR output unobserved for these files] -> Run `pnpm generate:icons` and inspect diffs; confirm only additive changes.
- [Build/format rewrite tracked files] -> Review `git status` after each step; confirm no existing icon changes.

## Migration Plan

Additive. Rollback is reverting the PR; no consumer changes are needed. In-repo consumers use `workspace:*`, so the catalog resolves new icons in the same PR. Publication happens through the normal changesets release (not in beta mode; `.changeset/pre.json` is absent).

## Open Questions

1. Resolved: the artwork is owned by the project, so no license or provenance question remains.
2. Resolved: humvee needs no change (confirmed not needed).
3. Resolved for now: keep translation (Decision 2) and see how it looks in use. A 1.1x rescale to the family's 22px extent was generated for comparison and not applied; revisit if the translated icons look out of family.
4. Resolved: `anchor` and `general-station` are wanted; the ticket is out of date. They are added.
5. Resolved: `air-defense-artillery` over `ada` (ada is ambiguous); `communication-site` and `comms-site` both acceptable, so the zip's `communication-site` stays.
