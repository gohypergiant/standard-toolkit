# Proposal

## Why

`@accelint/dataset` publishes a contract (hand-written types, a Zod schema, lens accessors, a peer
range) that disagrees with itself and with its docs in five verified places, and the same exact-pin
peer problem sits in five more packages (see `research.md`):

1. `availableValues[].name` is typed and validated as `string` only, and nothing says how `name`
   relates to the field `type`, so numeric and boolean fields cannot declare option values that
   compare equal to their raw values.
2. `LayerDatasetFieldTypes` has no generic geometry member. WFS `DescribeFeatureType` can report
   `gml:GeometryPropertyType` (wrapping the abstract `gml:AbstractGeometry`), so such a field cannot
   be described and `anyDatasetSchema` rejects it at `fields.N.type`.
3. `datasetIdProperty(ds)` and `datasetGeometryProperty(ds)` return `never` when called without a
   type argument (TS2339 on `.toUpperCase()`). `datasetIdProperty` is typed `keyof T` although
   `idProperty` is optional and the runtime result is `undefined` when absent.
4. The result of `validateDatasetConfig` is not assignable to `AnyDataset`: schema
   `metadata.serviceVersion` is `string`, the type is `${string}.${string}.${string}` (EM-198). The
   README declares the return as `AnyDataset`.
5. `peerDependencies["@accelint/core"]` is `workspace:*` in dataset, bus, hotkey-manager,
   predicates, design-toolkit, and map-toolkit. `pnpm pack` writes the exact version (`0.6.1`), so a
   core patch forces patch releases of nine packages and consumers on another core patch get an
   unmet-peer warning.

Nothing in `packages/dataset` checks that types and schema agree, which is how gaps 1, 2, and 4
arise. Evidence: `research.md` Q1-Q5, Q11-Q17, Q22-Q27; release-plan numbers: `design.md` Decision
7.

## What Changes

- Widen `availableValues[].name` to `string | number | boolean` in `LayerDatasetField` and
  `layerDatasetFieldSchema` (annotation and expression together, because of `isolatedDeclarations`).
  `label` stays `string`. **BREAKING** for consumers that read `name` as `string`.
- Add `'geometry'` (only) to `LayerDatasetFieldTypes` and `LAYER_DATASET_FIELD_TYPES`, making 16
  types. No switch or classifier over the union exists in the repo. **BREAKING** only for external
  exhaustive switches.
- Give `datasetIdProperty` and `datasetGeometryProperty` a default type argument so the no-argument
  call returns `string`, and let `datasetIdProperty` return `undefined` (`keyof T | undefined`).
  **BREAKING** for typed callers that index with the id result without a guard.
- Narrow the schema's declared output type of `metadata.serviceVersion` to `SemVerVersion` with a
  type-only assertion, so the validated result and `AnyDataset` are mutually assignable. Runtime,
  messages, issue codes, and JSON Schema are unchanged. **BREAKING** only for code that assigns an
  arbitrary `string` to the schema output type.
- Set `peerDependencies["@accelint/core"]` to `workspace:^` in the six manifests and add one
  `.syncpackrc` version group for peers on `@accelint/core`. Every other `@accelint/*` spec stays
  `workspace:*`.
- Add type-level tests (`expectTypeOf`, run by `pnpm typecheck`): field equality, whole-dataset
  assignability in both directions, and lens return types.
- Add runtime tests for option names, error path and message text, the new type, and version
  rejection.
- Correct the docs for these symbols: the `LayerDatasetField` JSDoc example (map-shaped
  `availableValues`), field-type lists, lens signatures, the README migration snippet, and the
  `validateDatasetConfig` return-type claim.
- Add changesets: `@accelint/dataset` minor with migration notes; one shared patch changeset for
  bus, hotkey-manager, predicates, design-toolkit, and map-toolkit.

Out of scope: converting a WFS `DescribeFeatureType` response into dataset fields; a
`geometrycollection` field type (considered, dropped in review); cross-checking `name` against
`type`, or `geometryProperty` against `fields`; peer specs other than the `@accelint/core` peer
entry; tightening `SemVerVersion` to the regex (not expressible in TypeScript); lens runtime
behavior on unvalidated input (EM-203); other stale docs (`validate` vs `validateSchema` examples,
`WFSBackend`, REST type list, `.index.json` paths); regenerating `src/index.ts` (no new exports).

## Capabilities

### New Capabilities

- `dataset-field-schema`: field type set, `availableValues` option shape, service version, runtime
  validation of each, and compile-time agreement between the hand-written dataset types and the Zod
  schema.
- `dataset-lens-accessors`: return types and defaults of the id and geometry property accessors, and
  their behavior when a property is absent.
- `core-peer-range`: the published `@accelint/core` peer range of the six packages, its release
  behavior, and the repo rule that permits it.

### Modified Capabilities

None. `openspec/specs/INDEX.md` has no capability covering `@accelint/dataset` or peer ranges.

## Impact

- `packages/dataset`: `src/types/datasets.ts`, `src/validation.ts`, `src/lenses.ts`, their tests,
  new `*.test-d.ts` files, `package.json`, `README.md`, `ARCHITECTURE.md` if it lists field types.
- Peer entry only:
  `packages/{bus,hotkey-manager,predicates,design-toolkit,map-toolkit}/package.json`.
- Docs: `apps/docs/content/docs/packages/dataset/{index,lenses,types,validation}.mdx`.
- Root config: `.syncpackrc` (shared tooling).
- Downstream dependents in the monorepo: none import `@accelint/dataset` (Q8). `apps/next` uses the
  other five via `workspace:*` and is unaffected. `converters` and `design-foundation` depend on
  `predicates`, so Changesets adds patch releases for them. External consumers are unknown.
- Approval needed before implementation (AGENTS.md): the `.syncpackrc` edit, the five other
  manifests, and the public API changes.
- Semver and changeset: `@accelint/dataset` **minor** (0.4.1 to 0.5.0), settled in review, with one
  migration note per **BREAKING** item. The other five get **patch**, a judgment call (design
  Decision 11).
- Dependencies: no package added or upgraded.
- Verification gate: `build`, `typecheck`, `test`, `lint`, `format`, `lint:deps`, `lint:package`,
  and `pnpm pack` of all six packages.
