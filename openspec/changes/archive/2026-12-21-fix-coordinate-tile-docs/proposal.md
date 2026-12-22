# Proposal

## Why

Coordinate and tile behavior is implemented more consistently than its public documentation, tests, and consumer feedback indicate. Conflicting tile tuple documentation, misleading grid-availability feedback, and incorrect handling of unavailable viewport bounds can cause consumers and operators to receive incorrect guidance despite established coordinate contracts.

## What Changes

- Align `zxyToBbox` source comments, package README, and API documentation with the implemented `[x, y, z]` XYZ tile order, top-origin addressing, and concrete bounding-box output.
- Add regression coverage for the documented tile convention and exact zoom-10 bounds.
- Make MGRS/UTM unavailability feedback describe grid-range and eastern-antimeridian failures accurately, while preserving disabled copy actions for invalid grid output.
- Reuse geo's exported inclusive grid-latitude constants when clamping map grid viewport bounds.
- Treat indeterminate viewport bounds as unavailable so grid layers return no rendered layers rather than rendering from a zero-area fallback.
- Correct stale coordinate-validation documentation and comments to match the existing inclusive longitude validation and `+180°` grid-projection behavior.

## Scope Boundaries

Out of scope:

- Changing `zxyToBbox` runtime calculations, adding tile-coordinate validation, or supporting TMS row addressing.
- Changing published function signatures, tuple shapes, exports, or coordinate normalization behavior.
- Changing the inclusive `-80°` to `84°` grid band, UTM/MGRS projection algorithms, or the existing `+180°` typed out-of-range result.
- Altering GARS antimeridian behavior, grid rendering styles, zoom ranges, or broader map-layer architecture.
- Adding dependencies or modifying shared tooling.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change corrects implementation defects and documentation to satisfy existing coordinate-formatting, coordinate-grid-layers, and API-documentation requirements; it does not change their requirements.

## Impact

- **Workspace packages:** `@accelint/converters`, `@accelint/geo`, `@accelint/design-toolkit`, and `@accelint/map-toolkit`; `apps/docs` updates the corresponding converters API page and index metadata.
- **Known monorepo dependents:** `@accelint/design-toolkit` and `@accelint/map-toolkit` consume `@accelint/geo`; grid-layer consumers use map-toolkit's existing layer API. No in-repository production consumer imports `zxyToBbox`.
- **Public API / semver:** No signatures, exports, or tuple shapes change. Correcting public documentation from `[z, x, y]` to the already implemented `[x, y, z]` convention is a compatibility clarification, not a breaking API change.
- **Changeset:** Patch changesets are expected for `@accelint/converters`, `@accelint/design-toolkit`, and `@accelint/map-toolkit` because observable documentation/feedback or rendering behavior is corrected. The geo comment-only correction does not independently require a changeset.
