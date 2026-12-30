# Tasks

## 1. Make published-runtime boundary failures observable

**Deliverable:** A repeatable stock-runtime failure record and performance baseline that demonstrate the consumer-facing defect before implementation.

- [x] 1.1 [PKG:geo] Add a clean-consumer smoke harness that packs `@accelint/geo`, installs the tarball into a new non-workspace project with only declared production dependencies, and exercises normal, `[-72, -179]`, `[-80, 0]`, `[84, 39]`, parser, and `createCoordinate` paths; use it to reproduce the current unpatched-runtime failure before redirecting production code. Depends on: none.
  Test: Run the isolated consumer smoke against the pre-redirection package and confirm the documented edge conversion failure is observable without workspace linking or `patchedDependencies`.
- [x] 1.2 [PKG:geo] Extend the existing table-driven geo regression matrix for direct parts, legacy MGRS/UTM rendering, parsing, and `Coordinate` validity at normal coordinates, both inclusive latitude edges, just-outside-band values, `+180`/`-180`, `[-72, -179]`, and Svalbard extended zones; add representative MGRS/UTM benchmark cases and record the pre-change measurements. Depends on: 1.1.
  Test: Run the focused geo Vitest suite and `pnpm --filter @accelint/geo bench`, retaining the edge regressions as failing proof until the implementation slice completes.

## 2. Route the public grid path through the private port

**Deliverable:** `@accelint/geo` itself delivers the documented MGRS/UTM conversion, rendering, and parse behavior without changing its public contract.

- [x] 2.1 [PKG:geo] Complete the package-private MGRS/UTM port with upstream license attribution, stable MGRS latitude-band selection, and validated UTM northing limits that cover the documented `-80°` through `84°` grid band; remove any staged public barrel exports for port internals. Depends on: 1.2.
  Test: Run `pnpm --filter @accelint/geo typecheck` and confirm generated public declarations expose no ported MGRS/UTM implementation helpers.
- [x] 2.2 [PKG:geo] Redirect the MGRS/UTM parts and parser conversion paths to the private port while preserving the single `isGridProjectable` gate, parts-result union, parser error tuples, formatter output, tuple order, and legacy `RangeError` behavior. Depends on: 2.1.
  Test: Run the focused geo regressions from 1.2 and verify direct parts, legacy formatters, `parseMGRS`, `parseUTM`, and `createCoordinate` pass at `-80°`, `84°`, Svalbard, and `[-72, -179]` while out-of-range and `+180°` cases retain their established failures.

## 3. Prove consumer compatibility without the workspace patch

**Deliverable:** A packed consumer and the existing downstream consumers observe the same documented behavior and retain their established fallbacks.

- [x] 3.1 [PKG:geo] Update the clean-consumer smoke harness for the completed port and prove the packed tarball resolves and executes its MGRS/UTM production path without workspace patch material, including direct parts, parser, and `Coordinate` assertions at normal, southern-edge, northern-edge, Svalbard, and `[-72, -179]` inputs. Depends on: 2.2.
  Test: Pack `@accelint/geo`, install it into a fresh temporary project, and run the Vitest or supported-bundler smoke suite with all required edge cases passing.
- [x] 3.2 [PKG:map-toolkit] [PKG:design-toolkit] Verify downstream consumers retain their existing map cursor MGRS/UTM strings and `--- -- ---- ----` fallback, plus CoordinateField segment arrays and `Not available at poles` behavior, without adding a second grid-validity gate. Depends on: 2.2.
  Test: Run the focused cursor-coordinate and coordinate-utils tests, including their existing boundary and unavailable-grid assertions.

## 4. Remove the patch after replacement proof

**Deliverable:** A release-ready, unpatched workspace with recorded performance evidence, a patch changeset, and full verification.

- [x] 4.1 [PKG:geo] [PKG:workspace] After receiving explicit approval for the root configuration change and tracked patch-file deletion, remove `patchedDependencies` for `geodesy@2.4.0`, delete the patch material, and refresh `pnpm-lock.yaml` through pnpm so no patch identity remains. Update the affected geo comments, `coordinate-formatting` specification text, and root architecture text so no source or documentation describes the supported grid band as depending on the patch. Depends on: 3.1, 3.2.
  Test: Reinstall through pnpm, inspect the refreshed lockfile for the absence of the geodesy patch hash, search the affected source and documentation for stale patch-dependency claims, and rerun the focused geo and packed-consumer smoke suites successfully.
- [x] 4.2 [PKG:geo] Compare post-port MGRS/UTM benchmark results for normal, `-80°`, `84°`, and Svalbard cases with the baseline recorded in 1.2; obtain approval before accepting any measurable hot-path regression. Depends on: 4.1.
  Test: Run `pnpm --filter @accelint/geo bench` and record the before/after results and any approval decision.
- [x] 4.3 [PKG:geo] Add an `@accelint/geo` patch changeset with an explicit published-runtime MGRS/UTM behavior note, then run the required repository verification gate. Depends on: 4.1, 4.2.
  Test: Run `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and `pnpm run format` in that order; then run `pnpm run lint:deps`, `pnpm run lint:package`, and `pnpm run format:check`. Confirm the changeset is present and report any intentionally regenerated files or remaining verification gaps.

## Parallelization Strategy

### Dependencies (Must Complete First)

**Slice 2:** Waits for Slice 1's failing stock-runtime evidence and performance baseline so the correction and any hot-path cost are measurable.

**Slice 4:** Waits for both Slice 3 paths because the patch must remain until the packed consumer and downstream consumers prove the replacement.

**Independent tasks (can run in parallel):** **3.1** packed-consumer verification and **3.2** downstream compatibility verification can run in parallel after 2.2 because they exercise independent consumers of the completed geo path.

**Sequential dependencies:** **2.1** must complete before **2.2** because the MGRS/UTM port must be correct before public paths use it. **4.1 → 4.2 → 4.3** stays sequential: remove the patch and refresh the lockfile, compare and approve benchmark results, then record the changeset and run the final gate.

**Critical path:** Slice 1 → Slice 2 → Slice 3.1 and 3.2 → Slice 4.

**Recommended implementation order:** Complete Slice 1, then Slice 2; run 3.1 and 3.2 in parallel; then complete Slice 4 in order after receiving the approvals recorded in 4.1 and 4.2.
