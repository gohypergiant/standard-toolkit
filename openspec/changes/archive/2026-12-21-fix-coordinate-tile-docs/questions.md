Snapshot: 2026-12-21T19:17:11Z @ da0922b1

# Research Questions

- In `packages/converters/src/zxy-to-bbox/index.ts`, how are `ZxyTuple`, `BoundingBoxTuple`, and `zxyToBbox` declared, documented, and used to interpret each tuple position?
- In `packages/converters/src/zxy-to-bbox/index.test.ts`, which tile inputs and bounding-box values are asserted today, including the precision and assertion style used for zoom-8 and zoom-10 cases?
- In `packages/converters/README.md`, what tuple-order descriptions and executable `zxyToBbox` examples exist, and what output values do those examples show?
- In `apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx`, what signatures, tuple-order descriptions, examples, and coordinate assumptions are documented for `zxyToBbox`?
- How does `apps/docs/.index.json` register the converters `zxy-to-bbox` page, and what consistency checks or documentation conventions apply to indexed MDX pages?
- Which repository files import or invoke `zxyToBbox`, `ZxyTuple`, or `BoundingBoxTuple`, including documentation snippets, tests, and public entrypoints?
- What tile addressing convention and bounds calculations does `zxyToBbox` currently implement for valid and out-of-range tile coordinates?
- In `packages/geo/src/coordinates/utm/parts.ts`, what validation sequence does `toUtmParts` apply to latitude and longitude before projecting a coordinate?
- How are longitude values at `-180`, `+180`, and outside the inclusive `-180` to `+180` range handled by the coordinate validity helpers used by the UTM conversion path?
- In the UTM and MGRS conversion paths of `@accelint/geo`, including the patched and unpatched `geodesy` behavior, what occurs at latitude `84` degrees north?
- What comments, JSDoc, tests, changelog entries, and OpenSpec specifications describe longitude validation and the UTM/MGRS boundary behavior in `@accelint/geo`?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts`, how are coordinate validity states calculated for MGRS and UTM output, and how are user-visible error messages selected?
- What are the declarations, package exports, and consumers of `COORDINATE_ERROR_MESSAGES` and its existing message keys across `@accelint/design-toolkit`?
- In the CoordinateField tests, what input coordinates cover latitude grid-band boundaries, the eastern antimeridian, simultaneous invalid conditions, row validity, and copy-action availability?
- What CoordinateField documentation, stories, and OpenSpec requirements describe MGRS/UTM availability, grid-band limits, antimeridian handling, and displayed validation feedback?
- How do the publicly exported `@accelint/geo` helpers and constants for grid-band and antimeridian checks relate to the CoordinateField validity logic?
- In `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts`, how does `getViewportBounds` derive and clamp viewport latitude limits?
- Which base, MGRS, and GARS grid-layer implementations consume viewport bounds, and what tests establish their behavior for world-wide and polar-corner viewports?
- How are `GRID_LATITUDE_MIN` and `GRID_LATITUDE_MAX` declared and exported by `@accelint/geo`, and which packages currently consume them?
- What package-level guidance in the touched packages governs documentation, testing, public exports, formatting, validation commands, and changesets?
- What changeset and release-note conventions apply to source, observable-copy, comment-only, and documentation-only changes in the converters, geo, design-toolkit, and map-toolkit packages?
- Which active OpenSpec changes, archived decisions, and current specifications overlap with coordinate formatting, UTM/MGRS conversion, converter documentation, or map grid viewport bounds?

<!-- qrspi:complete -->
