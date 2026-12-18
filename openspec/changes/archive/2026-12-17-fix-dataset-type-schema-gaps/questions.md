Snapshot: 2026-12-17T17:04:06Z @ 1a4ad504

# Research Questions

### Field option values: types, schema, tests, docs

1. In `packages/dataset/src/types/datasets.ts`, how is `LayerDatasetField.availableValues` typed, what does the JSDoc on that property say about its shape, and what shape does the `@example` on the `LayerDatasetField` type itself show for it?

2. In `packages/dataset/src/validation.ts`, how is the per-entry `availableValues` schema declared, both in the explicit `z.ZodObject<...>` type annotation on `layerDatasetFieldSchema` and in the `z.object(...)` expression below it? Why do these schema constants carry explicit annotations (look at `isolatedDeclarations` in `tsconfig.dist.json`, inherited from `@accelint/typescript-config/tsc/dom/library-isolated`)? What does a mismatch between an annotation and its expression produce at typecheck and build time?

3. What is the relationship between `z.output<typeof anyDatasetSchema>` (the return type of `validateDatasetConfig`) and the hand-written `AnyDataset` / `LayerDataset` / `LayerDatasetField` types? Is each assignable to the other today? Does any test, type assertion, or build step in `packages/dataset` check that the hand-written types and the Zod schemas agree?

4. In the Zod version resolved for `packages/dataset` (peer range `^4.1.12`; confirm the resolved version), what issue code, message, and path result when a boolean, a number, `null`, an object, and an array are each parsed by a `z.string()` nested at `fields[n].availableValues[m].name`? How does `validateSchema` turn those issues into the thrown `Error` message?

5. In that same Zod version, what are the issue code, message, and path when an input matches none of the members of a `z.union` of primitive schemas (`z.string()`, `z.number()`, `z.boolean()`)? How do `z.number()` and `z.boolean()` treat `NaN`, `Infinity`, `-0`, and string inputs such as `'1'` and `'true'`?

6. What do `packages/dataset/src/validation.test.ts` and `packages/dataset/src/lenses.test.ts` currently assert about `availableValues` and `fields`? Cover the fixtures (`genericDatasetConfig`, `fullDatasetConfig`, and any others), the valid cases, the invalid cases, and any error-message text asserted.

7. What do the README, the JSDoc in `packages/dataset/src`, and `apps/docs/content/docs/packages/dataset/*.mdx` each say about the meaning of `availableValues[].name` versus `.label`? Include any statement about how `name` relates to the field's `type`, how it is compared against raw field values, how it is used in filtering, or whether it is persisted.

8. Which workspace members (packages, apps, stories, tests, docs, archived OpenSpec changes) depend on or import `@accelint/dataset`? What do they use from it (lenses, validators, types, `availableValues`, field types, `datasetIdProperty`, `datasetGeometryProperty`), and with or without type arguments?

9. The README migration guide (about lines 55-99) has an example that reads `field.availableValues` and looks up a field map by `field.type`. What does that example do with each, and does it match the current `LayerDatasetField` type?

10. Do the `@example` blocks and `@remarks` in `packages/dataset/src/types/datasets.ts` and `packages/dataset/src/lenses.ts` compile against the types and signatures they document? List each one that does not.

### Field type enumeration

11. Where in the repo is the set of field type strings enumerated or described (the `LayerDatasetFieldTypes` union, `LAYER_DATASET_FIELD_TYPES`, JSDoc remarks, README, `apps/docs/content/docs/packages/dataset/*.mdx`, tests, OpenSpec specs, `EPISTEMIC-MAP.md`)? What list does each location show, and do any disagree with each other?

12. Does any code in `packages/dataset` or elsewhere in the monorepo (packages, apps, stories) switch on, map over, key a record by, or classify `LayerDatasetFieldTypes` values, for example through type guards, lookup tables, or exhaustive `switch` statements?

13. How does `anyDatasetSchema` respond today to a field `type` string outside the allowed set? What message and path does it produce, and which tests cover this (such as "should reject invalid field types" and "should validate all field types" in `validation.test.ts`)?

14. Does the schema, or any lens in `packages/dataset`, relate `metadata.geometryProperty` to an entry in `fields` or to a field's `type`? Is a field with a geometry-kind `type` treated differently from a scalar field anywhere in the package?

15. In the OGC WFS and GeoServer documentation for `DescribeFeatureType` responses, which XML schema type names can a property have, covering both the geometry types (concrete and abstract) and the scalar types such as boolean, int, long, and string? How do those names relate to the names in `LayerDatasetFieldTypes` and to GeoJSON geometry kinds? Does anything in this repo (docs, specs, code) describe converting a WFS schema into dataset field types?

### Lens accessors

16. What are the exact declared types of `datasetIdProperty`, `datasetGeometryProperty`, `metaDataIdProperty`, and `metaDataGeometryProperty` in `packages/dataset/src/lenses.ts`, and in the emitted `packages/dataset/dist/lenses.d.ts` (confirm the dist is current)? How are they built from `composeLens`, `get`, `lensProp`, `lensOptionalProp`, and the internal `metadataLens`? What are the signatures and generic constraints of those helpers in `packages/core/src/object/lens/index.ts`?

17. Under the package's strict TypeScript configuration, what type does the compiler infer for `datasetIdProperty(ds)` and `datasetGeometryProperty(ds)` with no type argument, and for `datasetIdProperty<Feature>(ds)` and `datasetGeometryProperty<Feature>(ds)` with an explicit one? What diagnostic results from calling a string method on each of the no-argument results? Verify by running the compiler, not by reasoning.

18. What do the README (about lines 139, 412-416, 452-453), `apps/docs/content/docs/packages/dataset/lenses.mdx`, `apps/docs/content/docs/packages/dataset/index.mdx`, and the JSDoc in `lenses.ts` each state for the signatures, return types, generic parameters, and example usage of the four lenses in question 16? List each disagreement, including the README example that passes a dataset to `metaDataGeometryProperty`.

19. How is `geometryProperty` declared in `LayerDatasetMetadata`, in `layerDatasetMetadataSchema` (required or optional), and in the lens (`lensOptionalProp`)? How are `idProperty` and `metaDataGeometryProperty`'s declared return type declared in the same three places? At runtime, what do `metaDataGeometryProperty`, `datasetGeometryProperty`, `metaDataIdProperty`, and `datasetIdProperty` return when `metadata` or the property is missing from an unvalidated object? How do `lensProp` and `lensOptionalProp` differ when the parent object is `undefined`?

20. What do the id-property and geometry-property tests in `packages/dataset/src/lenses.test.ts` assert, including the case that expects `undefined` from a result typed as `keyof T`? Does `packages/dataset` have any type-level test (`expectTypeOf`, `*.test-d.ts`) today?

21. How are type-level tests set up and run elsewhere in the repo (`packages/core` `*.test-d.ts` files, `packages/design-toolkit/vitest.config.ts` `typecheck` block)? Does the `@accelint/vitest-config/no-dom` base used by `packages/dataset` enable vitest typecheck? Which files does `tsconfig.dev.json` (the program `pnpm typecheck` runs in `packages/dataset`) include?

### Peer dependency range on `@accelint/core`

22. In `packages/dataset/package.json`, what spec does `@accelint/core` have under `devDependencies` and under `peerDependencies`? According to git history, commit messages, and changesets (including the one behind the 0.1.2 changelog line "Ensure dependencies all follow the same semver range"), when and why did the peer spec take its present form?

23. How do the other workspace members that list `@accelint/core` (bus, hotkey-manager, predicates, design-toolkit, map-toolkit, apps/next) specify it in each dependency section? Are there any workspace specs in the repo other than `workspace:*`, such as `workspace:^` or `workspace:~`, and do any packages peer on other `@accelint/*` packages?

24. How does the pnpm version pinned by the root `packageManager` field rewrite `workspace:*`, `workspace:^`, `workspace:~`, and `workspace:<range>` in `peerDependencies` and in `dependencies` at pack and publish time, according to pnpm's docs? Is that confirmed by running `pnpm pack` for `packages/dataset` into an empty temporary directory and reading the packed `package.json`?

25. When the root `changeset:release` script runs `pnpm changeset publish`, which command packs and publishes each package (pnpm or npm), and does that command or Changesets perform the `workspace:` rewrite? How does `pnpm changeset version` treat `workspace:*` entries in `peerDependencies` (version-bump propagation, `updateInternalDependencies`, and any peer-specific bumping behavior), and which `.changeset/config.json` settings bear on this?

26. What are the `peerDependencies` on `@accelint/core` in the latest npm releases of `@accelint/dataset`, `@accelint/bus`, `@accelint/hotkey-manager`, `@accelint/predicates`, `@accelint/design-toolkit`, and `@accelint/map-toolkit`? How did that range change across recent releases of `@accelint/dataset` (for example 0.2.1 through 0.4.1) and across the `@accelint/core` 0.5.x to 0.6.x releases?

27. How do `.syncpackrc` (the `versionGroups` entry pinning `@accelint/**` to `workspace:*`, and the `semverGroups`) and `pnpm run lint:deps` treat `@accelint/*` entries in `peerDependencies`? What do `pnpm run lint:package` (publint) and `pnpm run lint:rac` (`scripts/rac-deps.ts`) check about dependency specs and ranges?

28. What do the README files, `documentation/` guides (`STABLE_RELEASE.md`, `DEPLOYMENT.md`, `workflows.md`), the ADRs, `CONTRIBUTING.md`, `ARCHITECTURE.md`, and `packages/dataset/ARCHITECTURE.md` and README say about how internal peer ranges of published packages are chosen? Is there any consumer-facing note about `@accelint/core` version compatibility for `@accelint/dataset`?

### Docs, release, and repo process

29. What does `apps/docs/.index.json` record for the dataset package (entries, `source` and `doc` paths, entity lists, shas, `updated`)? How do those `doc` paths relate to the files that exist under `apps/docs/content/docs/packages/dataset/`? What do the `source_sha`, `doc_sha`, and `updated` front-matter fields in those `.mdx` files mean, and what verifies them?

30. How is the API documentation for `packages/dataset` produced and kept current: `typedoc.mjs`, the `accelint-api-docs` skill under `.agents/skills`, `openspec/specs/api-doc-generation/spec.md`, hand-edited `.mdx`, and CI checks? Which of the dataset doc pages (index, lenses, types, validation) are hand-written, and which are generated?

31. How did earlier changes to `@accelint/dataset` and to other 0.x packages in this repo record source-incompatible type changes in changesets? Which bump level was used (patch or minor), how were migration notes written (examples in `CHANGELOG.md` files and `.changeset/`), and what format does `pnpm changeset` produce? Does `documentation/workflows.md` or any other doc give guidance on semver for 0.x packages?

32. What does each of these scripts run, and what is its pass or fail state on current `main` without modifying tracked files: `pnpm --filter @accelint/dataset` build, typecheck, test, lint, `format:check`, `lint:package`, and the repo-level `lint:deps`, `lint:fs`, `lint:rac`, and `typecheck:scripts`? Include the number of tests, any coverage thresholds in the vitest config, and any pre-existing failures.

33. Which entrypoints expose each public symbol of `@accelint/dataset` (the `src/index.ts` barrel and the `package.json` `exports` subpaths `./lenses`, `./types/datasets`, `./validation`)? Which of those files and entries are generated (`pnpm index`, tsdown `exports: true`)? What do the README and docs say is exported that the barrel does not export (for example `WFSBackend`)?

34. Does `openspec/specs/` (including `INDEX.md`) or the OpenSpec archive contain any capability or earlier change that touches `packages/dataset`? Which `EPISTEMIC-MAP.md` entries (for example EM-201 to EM-204) reference `packages/dataset`, and what do they say about validation behavior, lens casts, and documentation drift?

<!-- qrspi:complete -->
