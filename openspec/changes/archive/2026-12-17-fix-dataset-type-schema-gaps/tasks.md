# Tasks

Scope and order follow `design.md` (D1-D11) and the three spec deltas. Package paths are relative to
`packages/dataset` unless a task says otherwise. Do not hand-edit `src/index.ts`; no export is added.

Slice dependencies: Slice 1 -> Slice 2 (both edit `types/datasets.ts`, `validation.ts`, `validation.test.ts`,
`validation.test-d.ts`, the README, and `types.mdx`/`validation.mdx`). Slice 3 is independent of slices 1-2 in code
(`lenses.ts`, `lenses.test.ts`, `lenses.test-d.ts`) but shares the README and `index.mdx` with them. Slice 4 is independent
in code (manifests, `.syncpackrc`) but needs explicit approval first and shares the dataset README. Slice 5 needs slices 1-4.

## 1. Option names accept string, number, or boolean

Spec: `dataset-field-schema` (option names, error path, name not tied to type, field-level agreement). Decisions D1, D2, D4, D8, D9.

**Deliverable:** a config with string, numeric, or boolean option names validates and keeps each value's kind; any other `name` fails with a path-aware message; a type test fails `pnpm typecheck` if the type and the schema drift apart.

- [x] 1.1 [PKG:dataset] Write the failing tests first. Create `src/validation.test-d.ts` with
  `expectTypeOf<z.output<typeof anyDatasetSchema>['fields'][number]>().toEqualTypeOf<LayerDatasetField>()`. Extend
  `src/validation.test.ts` "Field Validation" with `it.each` tables: valid names (`'active'`, `10`, `-0`, `true`, `false`)
  and invalid names (`null`, `{}`, `[]`, `NaN`, `Infinity`, `undefined`); invalid labels (`10`, missing); a numeric-name
  round trip using `Object.is` (`10` stays `10`, `-0` stays `-0`, `'10'` stays `'10'`); `type: 'str'` with `name: 1` still
  validates; the thrown message for a null `name` in `fields[0].availableValues[2]` starts with `Validation failed:` and contains
  `fields.0.availableValues.2.name:` plus the words string, number, and boolean; a missing `label` names `fields.0.availableValues.0.label`;
  `availableValues: []` validates.
  Test: `pnpm --filter @accelint/dataset test` fails only on the new numeric, boolean, and message cases (existing 117 tests still pass), and the
  string-only cases pass on main. The field-equality assertion in the new `*.test-d.ts` passes on main (it is the baseline that later edits must keep).
  Depends on: nothing.
- [x] 1.2 [PKG:dataset] Widen `name` to `string | number | boolean` in both layers together. In `src/types/datasets.ts`
  change `availableValues?: { name: string | number | boolean; label: string }[]` and its JSDoc. In `src/validation.ts` change the
  `layerDatasetFieldSchema` annotation to `z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>` for `name` and the
  expression to `z.union([z.string(), z.number(), z.boolean()], { error: 'expected a string, number, or boolean' })`. `label` stays
  `z.string()`. No coercion, no cross-field check, no new export.
  Test: `pnpm --filter @accelint/dataset typecheck` exits 0 (no TS2719) and `pnpm --filter @accelint/dataset test` passes every task 1.1 case.
  Then break each side once and confirm `pnpm --filter @accelint/dataset typecheck` fails with an error in `validation.test-d.ts` or at the
  `layerDatasetFieldSchema` annotation: (a) revert only the type to `name: string`, (b) revert only the schema to `z.string()`. Restore both and
  confirm `git diff` shows only the intended edit.
  Depends on: 1.1.
- [x] 1.3 [PKG:dataset] Correct the docs for option names, using the `accelint-api-docs` skill for `.mdx`. (a) Replace the map-shaped
  `availableValues` in the `LayerDatasetField` `@example` (`src/types/datasets.ts`, about lines 165-176) with the array-of-`{ name, label }` shape and
  show one numeric and one boolean option. (b) In `README.md` (field options section, about line 228) and
  `apps/docs/content/docs/packages/dataset/types.mdx`, state that `name` is compared to raw values with strict equality, so its kind must match the
  data, `-0` equals `0`, and validation does not check `name` against `type`. (c) Fix the README migration snippet (about lines 55-99): use
  `field.type` instead of `field.dataType`, define or rename `fieldTypeMap`/`fieldMap` consistently, and guard with
  `(field.availableValues?.length ?? 0) > 0`.
  Test: compile every edited `@example` and the README snippet in a scratch file under `/tmp` against the package sources with the package's strict
  options; each exits 0. `pnpm --filter @accelint/dataset format:check` and `lint` pass. `git status` shows no stray scratch files.
  Depends on: 1.2.

## 2. Generic geometry field type and a validated dataset assignable to `AnyDataset`

Spec: `dataset-field-schema` (field type set, field and dataset agreement, service version unchanged). Decisions D3, D4, D10, D9.

**Deliverable:** `'geometry'` is a valid field type in both the type and the schema; `validateDatasetConfig(...)` is assignable to `AnyDataset` and back, proved by type tests; every doc lists the same 16 field types.

- [x] 2.1 [PKG:dataset] Write the failing tests first. In `src/validation.test.ts`: add `'geometry'` to the "should validate all field types" list
  (16 types); an `it.each` of unknown types (`'Point'`, `'str[]'`, `'geom'`) whose message contains `fields.0.type:`; a config with
  `geometryProperty: 'the_geom'` and a single `geometry` field with id `'shape'` validates; service version cases `'1.2'` and `'1.x.3'` throw a message containing
  `metadata.serviceVersion: Invalid version: must be x.y.z`, an omitted version validates, and `'2.0.0'` validates with the runtime value `'2.0.0'`; one assertion
  that `z.toJSONSchema(anyDatasetSchema, { io: 'input' })` still carries the regex `pattern` for `serviceVersion` (confirm the call form first; scope the assertion
  to that field if the whole-schema call throws). In `src/validation.test-d.ts` add `expectTypeOf<SchemaOut>().toExtend<AnyDataset>()`,
  `expectTypeOf<AnyDataset>().toExtend<SchemaOut>()`, and `const typed: AnyDataset = validateDatasetConfig(raw)`.
  Test: `pnpm --filter @accelint/dataset test` fails on the `geometry` cases only; `pnpm --filter @accelint/dataset typecheck` fails with TS2322 on
  `serviceVersion` for the new whole-dataset assertions (reproduces EM-198 and Q3); the version-rejection and JSON Schema cases pass on main.
  Depends on: 1.2 (shares `validation.test-d.ts` and `validation.test.ts`).
- [x] 2.2 [PKG:dataset] Add `'geometry'` to the `LayerDatasetFieldTypes` union (with its JSDoc remark: a column of any geometry kind,
  `gml:GeometryPropertyType` wrapping the abstract `gml:AbstractGeometry`) in `src/types/datasets.ts`, and to `LAYER_DATASET_FIELD_TYPES` in
  `src/validation.ts` (alphabetical, between `f64` and `i32`). No `geometrycollection`, no switch or classifier.
  Test: `pnpm --filter @accelint/dataset test` passes the `geometry` and unknown-type cases. Break each side once (add `'geometry'` to only the union, then only the const array) and confirm
  `pnpm --filter @accelint/dataset typecheck` fails with an error in `validation.test-d.ts`; restore.
  Depends on: 2.1.
- [x] 2.3 [PKG:dataset] Narrow the schema's `serviceVersion` output type (D10) in `src/validation.ts`: add `import type { SemVerVersion } from './types/datasets'`, keep the
  existing `z.string().regex(...)` expression, and assert it as `z.ZodString & z.ZodType<SemVerVersion, string>` before `.optional()`; make the `layerDatasetMetadataSchema` annotation use
  `z.ZodOptional<z.ZodString & z.ZodType<SemVerVersion, string>>` for `serviceVersion`. Leave `SemVerVersion` and the declared return of `validateDatasetConfig` unchanged.
  Test: `pnpm --filter @accelint/dataset typecheck` exits 0 including the whole-dataset assertions and the `AnyDataset` assignment; `pnpm --filter @accelint/dataset test` passes the
  version, issue-code, and JSON Schema cases unchanged. Confirm `pnpm --filter @accelint/dataset build` exits 0 and `dist/validation.d.ts` shows the narrowed annotation. Then change only
  `SemVerVersion` (or only the schema type) and confirm typecheck fails; restore.
  Depends on: 2.1, 2.2.
- [x] 2.4 [PKG:dataset] Correct the docs for the field type list and the validated result, using `accelint-api-docs` for `.mdx`. Update the 16-type lists in the `LayerDatasetFieldTypes` JSDoc remarks
  (`src/types/datasets.ts`), `README.md` "Field Types" (add `geometry`: 9 scalar types and 7 geometry kinds), `apps/docs/content/docs/packages/dataset/types.mdx`
  (about lines 171-183) and `validation.mdx` (about line 50). Correct the `validateDatasetConfig` claim in `README.md` (about line 342) and `validation.mdx` (about line 82): the result is
  assignable to `AnyDataset`, declared as the schema output type, with `serviceVersion` typed `SemVerVersion`.
  Test: every field type list in `src/types/datasets.ts`, `src/validation.ts`, `src/validation.test.ts`, `README.md`, `types.mdx`, and `validation.mdx` contains the same 16 names (compare them side by side and report the result); no edited
  doc says 15 types or declares `validateDatasetConfig` as returning a type it is not assignable to; every edited `@example` compiles in a `/tmp` scratch file; `format:check` and `lint` pass in `packages/dataset`.
  Depends on: 2.3.

## 3. Lens accessors usable without a type argument

Spec: `dataset-lens-accessors`. Decisions D5, D6, D9. Independent of slices 1-2 in code; coordinate README edits with them.

**Deliverable:** `datasetIdProperty(ds)` and `datasetGeometryProperty(ds)` compile without a type argument (`string | undefined` and `string`), `<Feature>` calls keep `keyof Feature`, and README, JSDoc, and `lenses.mdx` show the same signatures.

- [x] 3.1 [PKG:dataset] Write the failing tests first. Create `src/lenses.test-d.ts` with `expectTypeOf` checks: `datasetGeometryProperty(ds)` is `string`; `datasetIdProperty(ds)` is `string | undefined`;
  with `type Feature = { gid: string; location: string }`, `datasetGeometryProperty<Feature>(ds)` is `'gid' | 'location'` and `datasetIdProperty<Feature>(ds)` is `'gid' | 'location' | undefined`; assigning
  the `<Feature>` result to `'other'` has `// @ts-expect-error`; `datasetIdProperty(ds).toUpperCase()` has `// @ts-expect-error` (possibly undefined); `metaDataIdProperty(md)` and `metaDataGeometryProperty(md)`
  are `string | undefined`; `metaDataGeometryProperty(ds)` with an `AnyDataset` has `// @ts-expect-error`. Extend `src/lenses.test.ts`: `datasetGeometryProperty(dataset).toUpperCase()` returns `'LOCATION'`,
  `datasetIdProperty(dataset)?.toUpperCase()` returns `'STATION_ID'`, an id-less dataset gives `undefined` from both `datasetIdProperty` and `metaDataIdProperty`, `metaDataGeometryProperty(metadata)` returns `'geom'`, and an
  unvalidated object without `metadata` returns `undefined` from `datasetGeometryProperty` and `datasetIdProperty` without throwing (current behavior pinned, EM-203).
  Test: `pnpm --filter @accelint/dataset typecheck` fails on the no-argument assertions (result is `never`, TS2339); `pnpm --filter @accelint/dataset test` passes on main because runtime is unchanged.
  Depends on: nothing.
- [x] 3.2 [PKG:dataset] In `src/lenses.ts`, change `datasetIdProperty` to `<T = Record<string, unknown>>(dataset: AnyDataset): keyof T | undefined` and `datasetGeometryProperty` to
  `<T = Record<string, unknown>>(dataset: AnyDataset): keyof T`. Keep `composeLens`, `metadataLens`, `lensOptionalProp`, and the `as keyof T` cast; `metaDataIdProperty` and `metaDataGeometryProperty` keep
  `string | undefined` and `lensOptionalProp` (D6). Update JSDoc: `@template T` default, `@returns` ("as a key of T, or undefined when the dataset has no id property" for id), `metaDataGeometryProperty` `@returns` ("or undefined").
  Test: `pnpm --filter @accelint/dataset typecheck` exits 0 and `pnpm --filter @accelint/dataset test` passes all 3.1 cases plus the existing 86 lens tests. `pnpm --filter @accelint/dataset build` exits 0 and
  `dist/lenses.d.ts` shows the default type argument. Break each side once (drop the default; drop `| undefined` from the id return) and confirm typecheck fails; restore.
  Depends on: 3.1.
- [x] 3.3 [PKG:dataset] Correct the lens docs, using `accelint-api-docs` for `.mdx`. `README.md`: line 139 passes `dataset.metadata` (not `dataset`) to `metaDataGeometryProperty`; lines 412-415 become
  `datasetIdProperty<T = Record<string, unknown>>(dataset: AnyDataset): keyof T | undefined` and `datasetGeometryProperty<T = Record<string, unknown>>(dataset: AnyDataset): keyof T`; lines 452-453 give
  `metaDataGeometryProperty(...): string | undefined`. `apps/docs/content/docs/packages/dataset/lenses.mdx`: update the `datasetIdProperty<T>` and `datasetGeometryProperty<T>` sections (about lines 353-380 and 552-568)
  for the default type argument and the id `undefined`, add sections for `metaDataIdProperty` and `metaDataGeometryProperty` (signature, `string | undefined`, takes metadata not a dataset), and fix the closing note. Review
  `index.mdx` lens bullets and edit only statements that now contradict the code.
  Test: compile every edited lens example and the README line-139 fix in a `/tmp` scratch file against the package sources under strict options; the example that passes a whole dataset to `metaDataGeometryProperty` is gone.
  `pnpm --filter @accelint/dataset format:check` and `lint` pass; `git status` shows no stray files.
  Depends on: 3.2.

## 4. Core peer range `workspace:^` in six manifests

Spec: `core-peer-range`. Decisions D7, D11. Needs explicit approval first (AGENTS.md: shared root config, five other manifests, published peer spec). Independent of slices 1-3 in code; shares the dataset README.

**Deliverable:** all six packages pack a `^0.6.1` core peer, `pnpm run lint:deps` enforces the rule, and the release plan shows a core patch releasing no dependent.

- [x] 4.1 [PKG:root] Obtain and record explicit approval to edit `.syncpackrc` and the `peerDependencies["@accelint/core"]` entry in `packages/{bus,hotkey-manager,predicates,design-toolkit,map-toolkit}/package.json`, stating the
  affected packages and the semver implication (patch changesets, ripple to `converters` and `design-foundation`).
  Test: the approval is quoted in the apply session before any of these files is edited; `git status` shows none of them modified until then.
  Depends on: nothing; blocks 4.2 onward.
- [x] 4.2 [PKG:root] Add the version group to `.syncpackrc` before the `@accelint/**` group: `dependencies: ["@accelint/core"]`, `dependencyTypes: ["peer"]`, `packages: ["**"]`,
  `pinVersion: "workspace:^"`, with a label. Set `peerDependencies["@accelint/core"]` to `workspace:^` in the six manifests (dataset, bus, hotkey-manager, predicates, design-toolkit, map-toolkit). Leave every
  `devDependencies` entry and every other `@accelint/*` entry as `workspace:*`.
  Test: `pnpm run lint:deps` at the repo root exits 0 with "No issues found". Negative checks, each reverted and confirmed with `git diff`: bus core peer back to `workspace:*` reports `workspace:* -> workspace:^`; a
  design-toolkit peer on `@accelint/bus` set to `workspace:^` reports it as differing from `workspace:*`; a `workspace:^` core entry under `devDependencies` is reported.
  Depends on: 4.1.
- [x] 4.3 [PKG:root] Run `pnpm install` and review `git diff pnpm-lock.yaml`. Expect no new package and no version change.
  Test: `pnpm install --frozen-lockfile` exits 0 afterward; the lockfile diff, if any, contains only specifier lines for these six importers; `@accelint/core` still resolves to `packages/core` (`pnpm --filter @accelint/dataset build`
  and `pnpm --filter @accelint/dataset test` pass).
  Depends on: 4.2.
- [x] 4.4 [PKG:dataset] Verify the packed manifests and the release plan. For each of the six packages, run `pnpm pack --pack-destination <new empty dir under /tmp>` and read the packed `package.json`; run `pnpm --filter
  <pkg> lint:package` where defined. Then, with temporary changesets that you delete afterward and before any task 5.x changeset exists, run `pnpm changeset status --output <json under /tmp>` for `@accelint/core` patch and for `@accelint/core` minor (fall back to the
  design's `@changesets/assemble-release-plan` scratch simulation if `status` needs committed files).
  Test: every packed `peerDependencies["@accelint/core"]` is `^0.6.1`; design-toolkit's packed `@accelint/bus` (and other non-core `@accelint/*`) peers are exact versions; the core-patch plan lists `@accelint/core` only; the core-minor plan lists
  patch releases for the six packages (plus `converters` and `design-foundation` through `predicates`). `git status` shows no leftover tarballs or temporary changesets.
  Depends on: 4.3.
- [x] 4.5 [PKG:dataset] Add a core-compatibility note to `README.md`: the `@accelint/core` peer is a caret range whose floor is the core version released with each `@accelint/dataset` version (for example `^0.6.1`),
  and consumers on an earlier core must upgrade. `ARCHITECTURE.md` lists core only as a "Peer dependency", so leave it unless it states a spec.
  Test: `pnpm --filter @accelint/dataset format:check` and `lint` pass; the note states the same range that task 4.4 packed.
  Depends on: 4.4.

## 5. Changesets and verification gate

Integration checks only; each earlier slice already landed its own tests and docs. Depends on: slices 1-4.

**Deliverable:** both changesets exist, `pnpm changeset status` shows exactly the expected releases, and the full verification gate passes.

- [x] 5.1 [PKG:dataset] Create `.changeset/<name>.md` with `"@accelint/dataset": minor` (0.4.1 to 0.5.0). Write the summary for the changelog reader with a Before/After note per breaking item: `availableValues[].name` widened;
  `'geometry'` added to `LayerDatasetFieldTypes` (external exhaustive switches); `datasetIdProperty` returns `keyof T | undefined` and both dataset-level accessors take a default type argument; the schema's `metadata.serviceVersion`
  output type is `SemVerVersion` (assigning an arbitrary `string` to the schema output type breaks; validate first or type it `SemVerVersion`); the `@accelint/core` peer is now `^<core version>`.
  Test: `pnpm changeset status` lists `@accelint/dataset` as minor and the file passes `pnpm run format:check`.
  Depends on: slices 1-4.
- [x] 5.2 [PKG:bus] [PKG:hotkey-manager] [PKG:predicates] [PKG:design-toolkit] [PKG:map-toolkit] Create one shared patch changeset listing `@accelint/bus`, `@accelint/hotkey-manager`, `@accelint/predicates`,
  `@accelint/design-toolkit`, and `@accelint/map-toolkit` with a one-sentence note that the published `@accelint/core` peer is now a caret range, so a core patch no longer causes an unmet-peer warning.
  Test: `pnpm changeset status` lists exactly: `@accelint/dataset` minor; the five packages patch; `converters` and `design-foundation` patch via `predicates`; no other package and no `@accelint/core` entry.
  Depends on: 5.1.
- [x] 5.3 [PKG:root] Run the verification gate in order and record each result: `pnpm run build`, `pnpm run typecheck`, `pnpm run test`, `pnpm run lint`, `pnpm run format`; then `pnpm run lint:deps`,
  `pnpm run lint:package`, `pnpm run lint:fs`, and `pnpm run format:check`. Confirm the six packed manifests from task 4.4 still show `^0.6.1` after the final build.
  Test: every command exits 0; `git status` lists only the intended files (`packages/dataset` source, tests, `*.test-d.ts`, README and ARCHITECTURE, the dataset `.mdx` pages, the six manifests, `.syncpackrc`, possibly
  `pnpm-lock.yaml`, two changesets, this change directory) and `src/index.ts` is unchanged; if `pnpm run format` regenerated any other tracked file, report it.
  Depends on: 5.2.

## Workflow follow-up

- Review the change and its approvals, then archive it with `accelint-qrspi-archive`.
- Do not commit, push, or publish; releases run through the Changesets Version Packages PR.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Slice 2** must wait until Slice 1 completes (both edit `types/datasets.ts`, `validation.ts`, `validation.test.ts`, `validation.test-d.ts`, and the same docs).
- **Tasks 4.2-4.5** must wait for the approval in task 4.1 (shared `.syncpackrc` and five other packages' manifests).
- **Slice 5** must wait until Slices 1-4 complete (changesets and the gate cover everything).
- **Task 4.4** (release-plan simulation) must finish before any real changeset from Slice 5 exists, or the plan will include it.

**Independent tasks (can run in parallel):**
- Slice 3 and Slices 1-2 are independent in code (`lenses.*` against `validation.*`) → can implement simultaneously
- Slice 4 and Slices 1-3 are independent in code (manifests and `.syncpackrc` against `src/`) → can implement simultaneously

**Sequential dependencies:**
- Slice 1 → Slice 2: shared files
- Task 4.1 → 4.2 → 4.3 → 4.4 → 4.5: approval, then edit, install, pack, then the README note
- Slice 5: 5.1 → 5.2 → 5.3

**Shared files:** the dataset `README.md` is edited by 1.3, 2.4, 3.3, and 4.5. When tracks run in parallel, each edits only its own sections and the results are merged before 5.3.

**Critical path:**
Slice 1 → Slice 2 → Slice 5 (the longest chain). Task 4.1 can stall Slice 5 if approval comes late, so ask for it at the start.

**Recommended implementation order:**
1. Ask for the task 4.1 approval first, then start three tracks: Slices 1 → 2, Slice 3, and Slice 4 (once approved)
2. Merge the README edits from all tracks and re-run `pnpm --filter @accelint/dataset typecheck` and `test`
3. Implement Slice 5 (changesets, then the full gate)
