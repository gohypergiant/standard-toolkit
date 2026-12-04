---
change: add-land-defense-icons-batch-2
created_at: "2026-12-04T17:57:58Z"
started_at: "2026-12-04T18:02:45Z"
completed_at: "2026-12-04T18:42:00Z"
specs_touched: [land-defense-icons]
decisions:
  - id: D1
    choice: Add the 5 zip icons that match the ticket; leave humvee, anchor and general-station alone
    rationale: humvee already ships and the zip has no humvee artwork; anchor and general-station were not requested, and adding them would widen the public API
    alternatives: [add all 7 zip icons, replace humvee with a redesign]
  - id: D2
    choice: Normalize artwork by translation into the 24px frame at native size, recolored to #898989
    rationale: SVGR forces a 24 viewBox without rescaling path data and does not map #C3C5C7; translation preserves the supplied design
    alternatives: [scale up to the family's 22px extent, change svgr.config.mjs to map #C3C5C7]
  - id: D3
    choice: Spec delta uses ADDED requirements with their own 264 totals rather than editing batch 1
    rationale: MODIFIED would rewrite 8 long batch-1 requirements; stale 259 totals are reconciled at archive
    alternatives: [new capability land-defense-icons-batch-2]
  - id: D4
    choice: air-defense-artillery, troops and truck go in map dynamic; military-installation and communication-site go in map static
    rationale: Matches the batch-1 mobile/static split and existing static entries; no new group needed
    alternatives: [new land defense group]
  - id: D5
    choice: One @accelint/icons minor changeset, no design-toolkit changeset; correct README 230+ and docs 268 counts
    rationale: Same as batch 1; the catalog is excluded from the design-toolkit build and the counts are stale
    alternatives: [patch bump, leave counts stale]
  - id: D6
    choice: Verify with the AGENTS.md gate in order plus lint:package, lint:fs, lint:deps, a 264-per-layer count including .d.ts, and a grep for leftover #C3C5C7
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
- Supplied zip (`/Users/bsumser/Downloads/add to accelint icons package.zip`, untrusted, extract into an empty directory): 7 SVGs, each one `<path>` with fill `#C3C5C7`, own viewBox (20x20, 22x16, 18x20, 19x20, 17x20, 16x20), `width`/`height` set. No `humvee.svg`. Extra: `anchor`, `general-station`. No license or provenance.

```
zip svg --(normalize: viewBox, center, fill)--> src/svg/<n>.svg
   --> pnpm generate:icons --> src/icons/<n>.tsx + index.ts line
   --> tsdown build --> package.json exports + dist/<n>.js,.d.ts
   --> catalog.tsx entry (hand) --> Foundation/Icons story
```

## Desired End State

- 5 new icons (`air-defense-artillery`, `communication-site`, `military-installation`, `troops`, `truck`) in every layer; 264 total. Behavior is in `specs/land-defense-icons/spec.md`.
- 259 existing icons, root `src/index.ts`, and design-toolkit `dist` unchanged.
- README and docs-page counts match the real total.

## Goals / Non-Goals

**Goals:** satisfy the existing icon contract with minimal geometry change; additive release; one catalog entry per icon.

**Non-Goals:** no variants, no humvee change, no anchor/general-station, no new test framework, no edits to `svgr.config.mjs` or other tooling (root/tooling edits need approval). Accessibility: icons are plain SVG components (no react-aria); the catalog story only renders them, so no keyboard or focus behavior changes. Title/titleId behavior comes from the template unchanged.

## Patterns to Follow

- `packages/icons/AGENTS.md` icon contract (sizing, `currentColor`, title props).
- Batch-1 precedent: `.changeset/land-defense-icons.md` (`minor`), catalog placement of platforms in `'map dynamic'` and installations in `'map static'`.
- Spec scenarios for batch 1 define the layer-count check; reuse them with 264.

## Patterns to Avoid

- Hand-editing root `src/index.ts` (generated; `pnpm indexer`).
- Committing or running anything from the extracted zip directory; keep scripts outside it.
- Leaving `#C3C5C7` in committed sources (SVGR will emit it verbatim).

## Decisions

### Decision 1: Scope is the 5 zip icons that match the ticket
- **Choice:** Add the five matching icons. Do not add `anchor`/`general-station`. Do not touch `humvee`.
- **Rationale:** The ticket's six names include one that already ships and the zip omits it; the two extras were not requested. Silently adding or replacing widens the public API.
- **Alternatives:** add all 7 (public API beyond the ticket); replace humvee with a redesign (no artwork supplied).

### Decision 2: Normalize artwork by translation, not scaling, into the 24px frame
- **Choice:** Wrap or rewrite each path so it is centered in `0 0 24 24` at its native size, with fill `#898989`. Keep path shapes; record the offset applied. Verify bounds within 0 to 24.
- **Rationale:** SVGR forces a 24 viewBox without rescaling, so un-normalized sources would render off-center or clipped. Translation preserves the supplied design exactly.
- **Alternatives:** scale up to the family's 22px extent (changes artwork, risks mismatch with the designer's intent; revisit under Open Question 3); change `svgr.config.mjs` to also map `#C3C5C7` (tooling edit, affects all icons, one existing `slash.svg` uses that color and would change output).

### Decision 3: Spec delta is ADDED, not an edit to batch 1
- **Choice:** Add batch-2 requirements with their own totals (264). The batch-1 "exactly 18" and "259" sentences stay as historical facts.
- **Rationale:** MODIFIED would rewrite 8 long batch-1 requirements. At archive, reconcile the stale 259 totals via `accelint-qrspi-archive`.
- **Alternatives:** new capability `land-defense-icons-batch-2` (not a durable behavior boundary).

### Decision 4: Catalog placement
- **Choice:** `air-defense-artillery`, `troops`, `truck` in `'map dynamic'`; `military-installation`, `communication-site` in `'map static'`. Keep the catalog's loose alphabetical order.
- **Rationale:** Matches batch-1 mobile/static split and existing static entries (`building`, `radar-site`). No new group needed.
- **Alternatives:** a new "land defense" group (not used in batch 1; changes catalog structure).

### Decision 5: Release and doc counts
- **Choice:** One changeset, `@accelint/icons: minor`. No design-toolkit changeset. Update README "230+" lines and the docs-page "268" to the real count (264) or neutral wording; fix only the count, not the `.index.json` path mismatch.
- **Rationale:** Same as batch 1; counts are stale and hard-coded.
- **Alternatives:** patch bump (new exports are a minor under the repo's policy); leave counts stale.

### Decision 6: Verification
- **Choice:** Run the AGENTS.md gate in order (`build`, `tsc -p tsconfig.dist.json` in design-toolkit and map-toolkit, `test`, `lint`, `format`) plus `lint:package`, `lint:fs`, `lint:deps`. Count layers (264 each, `.d.ts` included) and grep generated files for `#C3C5C7`. Stories: `Foundation/Icons` demonstrates the change. No visual-regression baseline covers it.
- **Rationale:** `build` is not a type gate for design-toolkit; `publint` does not catch a missing `.d.ts`.

## Risks / Trade-offs

- [Unknown license/provenance of artwork in an Apache-2.0 open-source package] -> Obtain written confirmation from the supplier before merge (Open Question 1).
- [Visual mismatch: 16 to 22px Material-style glyphs next to 24px chunky silhouettes] -> Translation-only keeps the design; note in the PR; allow later rescale.
- [Path closure and `evenodd` in `air-defense-artillery` not verified] -> Check each path data and render at 12/16/20/24px before generation.
- [`pnpm`/SVGR output unobserved for these files] -> Run `pnpm generate:icons` and inspect diffs; confirm only additive changes.
- [Build/format rewrite tracked files] -> Review `git status` after each step; confirm no existing icon changes.

## Migration Plan

Additive. Rollback is reverting the PR; no consumer changes are needed. In-repo consumers use `workspace:*`, so the catalog resolves new icons in the same PR. Publication happens through the normal changesets release (not in beta mode; `.changeset/pre.json` is absent).

## Open Questions

1. Who supplied the zip, and does the artwork have a license compatible with Apache-2.0? Blocks merge, not implementation.
2. Humvee: is the ticket's humvee a duplicate of the shipped icon, a redesign (artwork still missing), or a variant? This design assumes no change. If a replacement is wanted, it needs a new decision and a deprecation or byte-change approval, which changes the spec.
3. Should the sources be translated (Decision 2) or rescaled to match the family's optical size? A rescale changes the artwork the designer supplied.
4. Are `anchor` and `general-station` wanted? Assumed no; adding them changes totals and names.
5. Final names: confirm `air-defense-artillery` over `ada`, and `communication-site` over `comms-site` (the zip's names are used).
