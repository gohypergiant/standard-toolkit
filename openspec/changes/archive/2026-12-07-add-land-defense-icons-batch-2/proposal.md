# Proposal

## Why

A ticket asks for six additional land and defense icons in `@accelint/icons`: humvee, troops, air defense artillery, military installation, communication site, and truck. The artwork arrives as a zip supplied outside the repo. Consumers need these as named exports consistent with the existing icons, and the Storybook icon catalog needs to show them.

The supplied zip does not match the ticket. It holds 7 SVGs: `air-defense-artillery`, `communication-site`, `military-installation`, `troops`, `truck`, plus `anchor` and `general-station`. It has no humvee, and `humvee` already ships (added in 285fdb6e). The artwork also breaks the package contract (see Impact). This proposal covers what can be decided now and flags the rest as open questions in design.md.

## What Changes

- Add seven new icons to `@accelint/icons`: `air-defense-artillery`, `anchor`, `communication-site`, `general-station`, `military-installation`, `troops`, `truck`. Each gets `src/svg/<name>.svg`, a generated `src/icons/<name>.tsx`, a root named export, and a `./<name>` subpath export.
- Normalize the supplied SVGs to the package contract before generation: `viewBox="0 0 24 24"`, `currentColor` fill (sources use `#C3C5C7`, which SVGR does not replace), artwork inside the 24px frame, single closed path, no stroke or transform.
- Add the seven icons to `packages/design-toolkit/src/icons/catalog.tsx` (Storybook only, excluded from the design-toolkit build).
- Refresh stale hard-coded counts in package docs (README "230+", docs page "268").
- Add a changeset for `@accelint/icons`.
- `humvee`: no new artwork was supplied and an icon with that name exists. Not changed unless a human decides replace or variant (open question).
- `anchor` and `general-station`: not requested by the ticket. Excluded unless a human confirms them (open question).
- No **BREAKING** change. Additive exports only; existing icons stay byte-identical.

## Capabilities

### New Capabilities
<!-- None. The new icons extend the existing land-defense-icons capability. -->

### Modified Capabilities
- `land-defense-icons`: the spec was closed to "exactly these 18" icons and a 259 total. It is edited in place (no delta) so its inventory, totals, catalog placement and additive-only rules cover all 25 icons. Naming, rendering contract, accessibility and release rules apply to the new icons unchanged. The new icons enter through a normalization step, because the supplied sources are not byte copies of a review artifact.

## Impact

- **Packages touched**: `@accelint/icons` (new files, `src/icons/index.ts` entries, `package.json` `exports` keys, README). `@accelint/design-toolkit` (`src/icons/catalog.tsx` only, Storybook-only and excluded from its build). `apps/docs` (icons page description count; `.index.json` doc path mismatch noted, not in scope unless trivial).
- **Downstream dependents**: `packages/design-toolkit` (77 files) and `apps/next` (22 files) import `@accelint/icons` through `workspace:*`. No in-repo consumer is pinned to a published version. No consumer is bumped.
- **Public API / semver**: new published export surface, so approval and a stated semver implication are needed. Expected changeset: `@accelint/icons` **minor**, matching `.changeset/land-defense-icons.md` and the spec rule for additive icons. No design-toolkit changeset (catalog excluded from build, as in the prior change).
- **Risks**: the artwork is owned by the project, so there is no provenance or license risk. Source optical size does not match the existing 24px family (16 to 22px wide, non-square boxes). The icons package has no tests, so completeness is checked by one-off counts.
- **Verification**: `pnpm run build`, `pnpm tsc --noEmit -p tsconfig.dist.json` in design-toolkit and map-toolkit, `pnpm run test`, `pnpm run lint`, `pnpm run format`, plus `lint:package`, `lint:fs`, `lint:deps`. No visual-regression baseline references the catalog.

## Out of Scope

- Variants (`-fill`, outline, 32px or COP colors), renaming or deprecating existing icons, and any change to `radar`, `radar-site`, `radar-anomaly`.
- Bumping or changing consuming apps, release workflow changes, and new tests infrastructure for the icons package.
