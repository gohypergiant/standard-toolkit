# Follow-ups

A running list of work that was found during review and left out of the branch it was found on. Add to it as reviews turn things up. When an item becomes a real OpenSpec change or gets done, delete it from here.

Each item says where it came from and why it was deferred. Items are grouped by the branch whose review raised them.

## `refactor/mgrs-utm-conversion` (geodesy port)

Review dates: 2026-12-21 and 2026-12-23.

### Trim the port

- **Trim the MGRS/UTM side of the port to what `packages/geo/src/coordinates/` uses.** The datum conversions, `Vector3d`, Cartesian, and DMS-locale code and their tests are not reachable from the package's public API. They live in `packages/geo/src/geodesy/` (`dms.ts`, `vector3d.ts`, `latlon-ellipsoidal-datum.ts`, and parts of `latlon-ellipsoidal.ts`, `utm.ts`, `mgrs.ts`). Deferred so the full port could land first with upstream's tests proving behaviour.
- **Decide the `LatLonSpherical` contract before trimming it.** `toSphericalPoints` is a public export and returns `LatLonSpherical` instances, and the README tells consumers they can call other methods on them. About 370 of the 1,358 lines in `latlon-spherical.ts` are used by `bearing`, `distance`, `midpoint`, and `greatCirclePoints`; the rest is reachable only through those returned instances. Removing methods is a public API change and needs a semver decision.
- **Remove the re-export blocks** at the bottom of `mgrs.ts`, `utm.ts`, `latlon-ellipsoidal.ts`, and `latlon-ellipsoidal-datum.ts` (`export { … } from './utm'`, `export { LatLonUtmMgrs as LatLon }`). Most of what they re-export goes away with the trim, so it was not worth doing separately.

### Performance

- **Take the MGRS band letter from the input latitude.** `UtmMgrs.toMgrs` runs a full inverse projection only to find the band. A prototype that passed the input latitude through `LatLonUtmMgrs.toUtm` made `toMgrsParts` about 1.75× faster (roughly 2.7 µs to 1.55 µs per call, 370k to 650k ops/s) with all geo tests passing. Deferred because the absolute saving is about 1 µs per call and the change adds a field upstream does not have; the trim can do it without a fallback path. Bench command: `pnpm vitest bench --run --dir src --reporter=verbose -t "MGRS/UTM"` in `packages/geo`.
- **Fix the bench file** (`packages/geo/src/coordinates/coordinate.bench.ts`). It mixes unrelated operations in one comparison group, and the parse cases mostly time the lat/lon re-parse, not the port. The comparison table only prints with `--reporter=verbose` in a non-interactive shell.
- **Stop re-parsing the converted point.** `parseMGRS` and `parseUTM` turn the converted lat/lon into a string and parse it again, which is about two thirds of parse time (rough timing: 1.4 µs for the port, 4.3 µs for the whole call).

### Parsing

- **Reject odd digit counts in compact MGRS.** `31UDQ123` parses and silently drops the middle digit, giving `31U DQ 10000 30000`. `geodesy@2.4.0` does the same, so this is not a regression, but the package rule is to prefer errors over permissive parsing.

### Docs and licence

- **Update the `apps/docs` pages that still say results come from the `geodesy` library.** `geodesy/index.mdx`, `geodesy/midpoint.mdx`, `geodesy/distance.mdx`, `geodesy/to-spherical-points.mdx` (two places), `coordinates/mgrs/parser.mdx`, and `coordinates/utm/parser.mdx`, all under `apps/docs/content/docs/packages/geo/`. Their hashes in `apps/docs/.index.json` need updating in the same change. The package README was fixed on the review branch.
- **Settle the licence header on files ported from MIT code.** The ported files carry the Apache-2.0 header above a one-line Chris Veness banner. The build strips the banner, so `dist/geodesy.LICENSE` is the only upstream notice that ships. This needs a team or legal answer, not a code review one.

## `docs/zxy-conversion`

Review dates: 2026-12-21 and 2026-12-23.

- **Return no bounds when the viewport is entirely outside the MGRS band.** `getViewportBounds` in `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts` clamps each latitude separately, so a viewport wholly above 84°N or below 80°S produces `minLat > maxLat`. This predates the branch, and the runtime effect has not been observed.
- **Move the MGRS latitude clamp out of the shared helper.** GARS uses the same `getViewportBounds` and covers ±90°, so the clamp probably clips GARS cells near the poles. Not confirmed at runtime. Do this together with the item above; fixing the first alone would blank GARS for polar viewports.
- **Rename `ZxyTuple`.** The type in `packages/converters/src/zxy-to-bbox/index.ts` is documented as `[x, y, z]`, which contradicts its name. Add an `XyzTuple` alias and deprecate the old name. This is a public API addition (minor bump).

## `fix/unify-tile-basis`

Review date: 2026-12-23.

- **Viewport size is inaccurate at low zoom and on wide viewports.** `getViewportSize` uses the latitude at the centre of the bounds for the whole viewport, so it can report a width wider than the visible world (for example about 19,500 NM for a 1920 px view at zoom 2). This predates the branch and was out of scope in its design.

## `test/axis-order`

Review date: 2026-12-23.

No deferred work.
