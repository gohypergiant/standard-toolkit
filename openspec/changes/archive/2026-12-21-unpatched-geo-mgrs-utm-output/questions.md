Snapshot: 2026-12-21T17:30:57Z @ d46b109a

# Research Questions

- In `packages/geo/src/coordinates/mgrs/parts.ts`, how does `toMgrsParts` validate a `[latitude, longitude]` tuple, obtain MGRS fields from `geodesy`, and map exceptions to its discriminated result?
- In `packages/geo/src/coordinates/utm/parts.ts`, how do `isWithinGridBand`, `isOnEasternAntimeridian`, `isGridProjectable`, and `toUtmParts` define and enforce grid-coordinate validity?
- In `packages/geo/src/coordinates/mgrs/system.ts` and `packages/geo/src/coordinates/utm/system.ts`, how do the legacy coordinate-system formatters consume the grid-parts functions, and what exceptions do they expose?
- In `packages/geo/src/coordinates/mgrs/parser.ts`, how does `parseMGRS` validate input, invoke `geodesy`, and turn conversion errors into parse results?
- In `packages/geo/src/coordinates/utm/parser.ts`, how does `parseUTM` normalize and validate input, invoke `geodesy`, and turn conversion errors into parse results?
- In `packages/geo/src/coordinates/coordinate.ts` and its formatter flow, how are MGRS and UTM strings produced from numeric coordinates and how are parser results converted into `Coordinate` validity, raw values, and errors?
- In `packages/geo/src/index.ts` and `packages/geo/package.json`, which MGRS, UTM, parsing, and structured-parts APIs are publicly exported, and which source files are reachable through published subpath exports?
- In `packages/geo/package.json` and `packages/geo/tsdown.config.ts`, how is `geodesy` declared, resolved, bundled or left external, and included in the published package?
- In `packages/geo/src/index.test.ts` and focused MGRS/UTM test files, which exact latitude limits, antimeridian values, extended-zone cases, strings, parse paths, and structured results are currently covered?
- In the geo test suite and fixtures, what existing parameterized, property-based, or generated-coordinate testing patterns exercise latitude-band boundaries, longitude sweeps, and conversion invariants?
- Across `packages/geo/src`, which current tests distinguish an empty formatted grid string, a thrown `RangeError`, an invalid parsed coordinate, and `{ ok: false, reason: 'out-of-range' }`?
- In stock `geodesy` version `2.4.0`, how do `utm.js` and `mgrs.js` construct, validate, parse, convert, and render UTM and MGRS coordinates at the UTM/MGRS latitude limits?
- In stock `geodesy` version `2.4.0`, how are MGRS latitude-band letters calculated from a UTM coordinate, including at exact 8-degree boundaries and immediately adjacent floating-point inputs?
- In stock `geodesy` version `2.4.0`, how do the Norway and Svalbard zone exceptions interact with UTM northing, MGRS construction, and MGRS rendering near the northern grid limit?
- In `patches/geodesy@2.4.0.patch`, what source changes are applied to `geodesy`, and which runtime, parse, conversion, and rendering paths execute each changed statement?
- In the current `geodesy` repository, npm registry metadata, issue tracker, and release history, what versions, commits, published packages, maintenance status, and relevant upstream fixes exist for the UTM and MGRS behaviors used by `@accelint/geo`?
- In `pnpm-workspace.yaml` and `pnpm-lock.yaml`, how is the `geodesy@2.4.0` patch registered, recorded, selected, and applied during an install?
- In `pnpm-lock.yaml` and `packages/geo/package.json`, which resolved `geodesy` versions are used by the workspace, and how does the `^2.4.0` dependency range interact with the patch key?
- In a clean consumer project that installs a packed `@accelint/geo` package, which `geodesy` files, versions, module specifiers, and package metadata are present at runtime?
- In built `@accelint/geo` output, how are `geodesy/mgrs` and `geodesy/utm` imported, and how do Node ESM, Vitest, and supported bundlers resolve those imports?
- In this repository, what existing package-consumer smoke-test, `pnpm pack`, scratch-project, Vitest, or bundler-test patterns validate a published package independently of workspace linking and patches?
- In `packages/map-toolkit/src/cursor-coordinates/format-coordinate.ts`, how do map cursor coordinates flow into `@accelint/geo`, including coordinate order, longitude normalization, MGRS/UTM fallback behavior, and output rendering?
- In `packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts` and related cursor-coordinate tests, which grid-coordinate strings, boundary values, fallback strings, and normalized longitudes are asserted?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts`, how do coordinate-field segment values pass through `@accelint/geo` parsing and structured-parts conversion, including MGRS/UTM fallback and error states?
- In `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.test.ts` and related CoordinateField tests, which MGRS/UTM segment arrays, full strings, edge values, and parsed-coordinate behaviors are pinned?
- Across the workspace, which modules import `toMgrsParts`, `toUtmParts`, MGRS parsers, UTM parsers, or `geodesy` directly, and what input/output contracts do those callers rely on?
- In `openspec/specs/coordinate-formatting/spec.md`, what requirements and scenarios define grid-part validity, inclusive latitude limits, longitude handling, formatting, parsing, and consumer-facing behavior?
- In archived coordinate-formatting OpenSpec changes, what design decisions, constraints, and regression guarantees govern the current MGRS/UTM parts APIs and their map-toolkit and design-toolkit consumers?
- In `packages/geo/README.md`, `packages/geo/ARCHITECTURE.md`, root `ARCHITECTURE.md`, package changelogs, JSDoc comments, and documentation pages, what statements describe MGRS/UTM validity limits, `geodesy`, patches, package publication, or consumer behavior?
- In `EPISTEMIC-MAP.md`, what evidence, measurements, open questions, and closure criteria are recorded for EM-016, EM-128, EM-423, and EM-496?
- In `tickets/`, `documentation/adrs/`, active OpenSpec changes, and archived OpenSpec changes, what owner decisions, prerequisites, evidence locations, or scope boundaries are recorded for PROJECT-001, Q5, and Q6?
- In `AGENTS.md`, `packages/geo/AGENTS.md`, `openspec/config.yaml`, `documentation/workflows.md`, `.github/PULL_REQUEST_TEMPLATE.md`, and CI workflow files, what approval, release, changeset, test-order, benchmark, generated-file, and verification requirements apply to a change in `packages/geo` and `pnpm-workspace.yaml`?
- In `packages/geo/package.json`, root `package.json`, `turbo.json`, and CI workflows, what commands run package-local and repository-wide builds, type checks, tests, formatting, dependency checks, package checks, and patch-aware installs?
- In `packages/geo`, what benchmark commands, benchmark fixtures, or prior timing records exist for coordinate parsing and formatting paths, and what measurements do they collect?
- In existing `.changeset` entries and geo release history, how are runtime behavior corrections without TypeScript signature changes categorized and described for `@accelint/geo`?

<!-- qrspi:complete -->
