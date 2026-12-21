# Tasks

## 1. Reject ambiguous hemisphere input end to end

- [x] 1.1 [PKG:geo] Add the failing DD/DDM/DMS regression matrix for exactly one hemisphere letter on either coordinate half in both `LATLON` and `LONLAT` order, with complete-bearing and signed-no-bearing controls. Add the co-located Vitest parser benchmark for representative valid and rejected inputs, then capture the pre-change result on the implementation machine before production parsing code changes. Dependencies: none.
  Test: Before the production fix, `pnpm --filter @accelint/geo test -- --run src/index.test.ts` fails only for the new one-sided-bearing expectations, and `pnpm --filter @accelint/geo run bench` completes with named DD/DDM/DMS results including `hz` and relative margin of error.
- [x] 1.2 [PKG:geo] Change bearing normalization so DD, DDM, and DMS reject an input with a hemisphere on exactly one side rather than inferring a cross-half sign; preserve two-bearing and bearing-free signed normalization in both configured orders. Return the existing parser-to-Coordinate invalid shape: non-empty errors, empty `raw`, and empty formatter output. Dependencies: 1.1.
  Test: `pnpm --filter @accelint/geo test -- --run src/index.test.ts` passes the left-only and right-only cases such as `45 N / -122` and `-122 15 / 45 N`, plus complete and signed-only control cases.

## 2. Make valid string Coordinates numerically trustworthy

- [x] 2.1 [PKG:geo] Add failing Coordinate regression coverage for degrees-only DDM in both orders, DDM/DMS aggregate overflow after conversion, finite inclusive `±90`/`±180` boundaries, signed decimal input, valid MGRS/UTM strings, and invalid-result formatter/raw behavior. Dependencies: none.
  Test: Before the numeric fix, `pnpm --filter @accelint/geo test -- --run src/index.test.ts` fails for degrees-only DDM and aggregate-overflow expectations while the boundary, signed, and grid control cases still pass.
- [x] 2.2 [PKG:geo] Default omitted or empty DDM minutes to zero and apply the existing shared finite signed-axis validation after every successful string conversion is mapped to latitude/longitude, before creating formatter caches or exposing `raw`. Preserve standalone parser signatures, accepted coordinate order, valid formatter output, and tuple/object behavior. Dependencies: 2.1.
  Test: `pnpm --filter @accelint/geo test -- --run src/index.test.ts` passes `45 N / 122 W`, `122 W / 45 N`, rejects `90 30 N / 122 15 W` and `180 0 1 W / 45 0 0 N`, and keeps exact `-90 / 180`, `+27.5916 , -099.4523`, MGRS, and UTM inputs valid.
- [x] 2.3 [PKG:geo] Update `packages/geo/README.md` to state that `Coordinate.valid` guarantees finite, in-range `raw.LAT`/`raw.LON`, document that one-sided hemisphere strings are invalid, and retain degrees-only DDM as zero minutes; include representative valid and invalid input examples without changing public parser signatures. Dependencies: 2.2.
  Test: `pnpm --filter @accelint/geo test -- --run src/index.test.ts` passes for every coordinate example added or changed in the README, and the documented input/result pairs match the assertions.

## 3. Confirm downstream handling and hot-path evidence

- [x] 3.1 [PKG:design-toolkit] [PKG:geo] Add or adjust CoordinateField utility/component regression coverage proving a newly invalid geo string continues to yield the established null conversion or generic validation-error path and does not consume `raw`; preserve React Aria error semantics and public component APIs. Dependencies: 1.2, 2.2.
  Test: `pnpm --filter @accelint/design-toolkit test -- --run src/components/coordinate-field` passes with invalid pasted and segmented-coordinate cases producing the existing user-visible error behavior.
- [x] 3.2 [PKG:geo] Run the parser benchmark after implementation on the same machine and settings as task 1.1; record the command, environment, `hz`, relative comparison, and relative margin of error in the implementation PR or handoff. Do not invent a regression threshold or accept a degradation without the required owner approval. Dependencies: 1.1, 1.2, 2.2.
  Test: `pnpm --filter @accelint/geo run bench` completes for the same named DD/DDM/DMS cases as the baseline and produces comparable `hz` and error-margin evidence.

## 4. Release-ready integration verification

- [x] 4.1 [PKG:geo] [PKG:root] Create the approved patch changeset for `@accelint/geo`, noting that one-sided hemisphere, aggregate out-of-range DDM/DMS, and degrees-only DDM `NaN` cases now return invalid results as applicable. Run the repository verification gate in order, record whether formatting regenerated tracked files, and do not hand-edit generated root barrels. Dependencies: 1.2, 2.2, 2.3, 3.1, 3.2.
  Test: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, and `pnpm run format` all pass in that order after the changeset is present.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 3** must wait for Slices 1 and 2 because it verifies the updated geo invalid-result contract in CoordinateField.
- **Slice 4** must wait for Slices 1–3 because release evidence and the changeset describe the completed behavior.

**Independent tasks (can run in parallel):**

- Slice 1 and Slice 2 can begin simultaneously: bearing normalization and the DDM/final-validation path are separate implementation areas with separate failing-test matrices.

**Sequential dependencies:**

- Each slice's production change follows its own failing-test task.
- Slice 3 follows the completed geo behavior so its consumer assertions describe the final invalid result.

**Critical path:**

Slice 1 or Slice 2 → Slice 3 → Slice 4.

**Recommended implementation order:**

1. Implement Slices 1 and 2 in parallel, coordinating distinct test-file sections.
2. Implement Slice 3 after both geo slices pass their focused tests.
3. Implement Slice 4 for post-change benchmark evidence, the patch changeset, and the repository verification gate.
