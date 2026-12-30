# Proposal

## Why

`@accelint/geo` relies on a workspace-only patch to `geodesy@2.4.0` for MGRS/UTM conversion and parsing at supported grid boundaries. Packed consumers resolve unpatched `geodesy`, so valid MGRS/UTM inputs can fail or render differently outside this repository.

## What Changes

- Make the published `@accelint/geo` MGRS and UTM parts, formatter, and parser paths use a package-private port of the required `geodesy` implementation so they produce their documented results without the workspace-only patch.
- Preserve the inclusive `-80°` through `84°` grid band, including boundary and extended-zone cases, and preserve the typed `{ ok: false, reason: 'out-of-range' }` result for non-projectable numeric input.
- Ensure valid boundary MGRS/UTM strings can produce valid `Coordinate` results when parsed in a clean consumer installation.
- Remove the now-unneeded workspace patch registration and patch material only after the replacement behavior is regression-tested in the package and in a packed-consumer environment.
- Add focused regression coverage for MGRS/UTM conversion and parsing boundaries and package-runtime resolution.

## Scope Boundaries

**In scope:** MGRS/UTM behavior supplied by `@accelint/geo`, the package-private implementation path that owns the required dependency behavior, and verification that downstream consumers retain their current output and sentinels.

**Out of scope:** changing public TypeScript signatures or exports, tuple ordering, longitude normalization, grid-band limits, map-toolkit or design-toolkit UI behavior, upgrading `geodesy`, extensionless Node ESM resolution outside this path, and unrelated coordinate-format changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `coordinate-formatting`: Grid-parts conversion, legacy grid rendering, and MGRS/UTM parsing must preserve the documented inclusive grid-boundary behavior in the published package without a repository-local dependency patch.
- `coordinate-validity`: Valid MGRS and UTM strings at supported grid boundaries must continue to yield finite, in-range valid `Coordinate` values in the published runtime.

## Impact

- **Affected implementation:** `packages/geo` private geodesy port plus MGRS/UTM parts, parsers, and coordinate formatter flow; `pnpm-workspace.yaml`, lockfile, and the current `patches/geodesy@2.4.0.patch`.
- **Workspace packages touched:** `@accelint/geo`; workspace patch configuration (not a package). Known downstream dependents `@accelint/map-toolkit` and `@accelint/design-toolkit` retain their existing parts-result and fallback contracts and need compatibility verification.
- **Public API / semver:** No TypeScript signature or export-surface change. This is a published runtime correctness fix, so `@accelint/geo` requires a patch changeset; it is not breaking.
- **Verification:** Add package-level boundary/parsing regressions and an independent packed-consumer smoke test that runs through Vitest or a bundler without a workspace patch.
