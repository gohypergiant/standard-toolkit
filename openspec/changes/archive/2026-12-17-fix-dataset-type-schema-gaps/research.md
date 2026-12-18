Snapshot: 2026-12-17T17:20:57Z @ 1a4ad504

# Research Findings

## Research findings: packages/dataset type/schema/lens/peer-range state

Method notes. Everything below was observed in the working tree at 1a4ad504 on main. Compiler and runtime claims come from scratch files under /tmp (since deleted), run against the real package sources. Tracked files were not modified (`git status` shows only the untracked change dir). `sem impact` exists (`~/.cargo/bin/sem`); its results are summarized at the end. Resolved versions: zod 4.6.7, typescript 5.9.3, vitest 5.1.2, tsdown 0.18.4, pnpm 12.21.0, @changesets/cli 3.1.0.

### Specs of record
`openspec/specs/INDEX.md` has no capability covering `@accelint/dataset`. Related specs and what they say that matters here:
- `api-doc-generation` (10 requirements). Docs are produced by the `accelint-api-docs` skill, not TypeDoc. Frontmatter must carry `title, description, source, source_sha, doc_sha, deprecated, updated`. `apps/docs/.index.json` must hold version, generated, and entries (source, doc, entities, source_sha, doc_sha, updated). "It MUST be possible to determine if documentation is out of sync with source by comparing source_sha values." Links must exclude the `.mdx` extension. Its path scenarios say `apps/docs/content/packages/<pkg>/...`, without the `docs/` segment that the files actually use.
- `barrel-generation` (19 requirements) and `indexer-cli` define the generated `src/index.ts` ("THIS IS A GENERATED FILE"). Both use `packages/dataset` only as a fixture, for the syntax-error and 16-package scenarios.
- Archived changes that touch dataset: `2026-12-14-configurable-indexer-cli` (the `index` script and barrel), `2026-12-08-typecheck-test-files-all-packages` (converted dataset to the solution-style tsconfig trio, plus a 2-error test-file fix in `lenses.test.ts`), and `2026-10-19-add-land-defense-icons` (design.md Decision 7 notes Changesets may bump a dependent through a peer `workspace:*`). None changes dataset behavior.

### Field option values (Q1-Q10)

**Q1.** `datasets.ts:222`: `availableValues?: { name: string; label: string }[];`. The property JSDoc says "Predefined options for select/dropdown components. Array of structured options with internal name and display label. Only populated for fields with finite, enumerable options." Its `@example` is an array of `{ name, label }`. The `@example` on the `LayerDatasetField` type itself (lines 165-176) shows a Record map: `availableValues: { 'active': 'Active', 'inactive': 'Inactive', 'pending': 'Pending Review' }`. That example does not compile (TS2353).

**Q2.** `validation.ts:98-126`.
- Annotation: `availableValues: z.ZodOptional<z.ZodArray<z.ZodObject<{ name: z.ZodString; label: z.ZodString }, z.core.$strip>>>`.
- Expression: `z.array(z.object({ name: z.string(), label: z.string() })).optional()`.
- Why annotated: `library-isolated.json` sets `isolatedDeclarations: true`. `tsconfig.dist.json` inherits it (and tsdown builds with it). `tsconfig.dev.json` overrides it to false, and `pnpm typecheck` uses the dev file. Under isolatedDeclarations every emitted variable needs an explicit annotation, including non-exported consts that an exported annotation references through `typeof` (here `layerDatasetFieldSchema`, `layerDatasetMetadataSchema`, and the enum schemas).
- Tested in a temp copy:
  - Annotation/expression mismatch (annotation says `name: z.ZodString`, expression uses `z.union([z.string(), z.number(), z.boolean()])`): `tsc` fails with TS2719 at the const (line 98) under both dev and dist configs. `tsdown` build exits 0 and emits `.d.ts` with the annotation (`name: z.ZodString`) and `.js` with the union. This matches AGENTS.md: build is not a type gate.
  - Annotation removed from an exported const (`anyDatasetSchema`) or from a `typeof`-referenced non-exported const: `tsc -p tsconfig.dist.json` gives TS9010. `tsdown` fails with exit 1 and the same TS9010. `tsc -p tsconfig.dev.json` (what `pnpm typecheck` runs) passes. So TS9010 surfaces at build, not at `pnpm typecheck`.

**Q3.**
- The only link between schema and hand-written types is the return annotation `validateDatasetConfig: (data: unknown) => z.output<typeof anyDatasetSchema>`. The package has no `z.infer`, `satisfies`, `expectTypeOf`, `*.test-d.ts`, or build step that compares Zod output to `AnyDataset`, `LayerDataset`, or `LayerDatasetField`.
- Compiler results (tsconfig.dist strictness):
  - `AnyDataset` is assignable to the schema output.
  - Schema output is not assignable to `AnyDataset`. The only blocker is `metadata.serviceVersion`: schema `string | undefined` versus `` `${string}.${string}.${string}` | undefined `` (TS2322). With metadata swapped for the hand-written type, the rest (serviceType x dataType union) is assignable.
  - `LayerDatasetField` and the schema field are mutually assignable. `LayerDatasetMetadata` is assignable to the schema metadata, but not the reverse (same serviceVersion reason).
- So `const x: AnyDataset = validateDatasetConfig(...)` is a compile error today. The README declares the return as `AnyDataset`.

**Q4.** Zod 4.6.7 (peer `^4.1.12`, devDep `^4.1.12`). A `z.string()` at `fields[n].availableValues[m].name` yields one issue: `code: 'invalid_type'`, `expected: 'string'`, path `['fields', n, 'availableValues', m, 'name']`. Messages are `Invalid input: expected string, received <boolean|number|null|object|array>` (undefined and NaN follow the same pattern). `validateSchema` maps each issue to `path.join('.') + ': ' + message` and joins with newlines. Example thrown message: `Validation failed:\nfields.0.availableValues.0.name: Invalid input: expected string, received boolean`.

**Q5.** `z.union([z.string(), z.number(), z.boolean()])` with no match yields `code: 'invalid_union'`, message `Invalid input`, same path. The per-member issues sit in `errors[][]` (three `invalid_type` issues). `validateSchema` prints only `fields.0.availableValues.0.name: Invalid input`, so the member detail is lost. null, undefined, object, array, bigint, and Date all fail this way.
- `z.number()`: NaN, Infinity, and -Infinity fail with `invalid_type` (`received: 'NaN'` or `'Infinity'`); -0 passes and stays -0; `'1'` and `'true'` fail.
- `z.boolean()`: `'true'`, `'1'`, 1, 0, and NaN all fail; only real booleans pass.
- `z.string()`: `'1'` and `'true'` pass; 1, 0, and -0 fail.

**Q6.**
- `validation.test.ts` (31 tests) has one fixture, `genericDatasetConfig(t, s)`, with `fields: []`. The only `availableValues` test is "should validate fields with availableValues": one `str` field with `[{name:'active',label:'Active'},{name:'inactive',label:'Inactive'}]`, asserting `not.toThrow()`. "should validate all field types" runs the 15 types, each as a field with no `availableValues`.
- Invalid cases: "should reject invalid field types" (type `'invalid_type'`, bare `toThrow()`), invalid `positionFormat` and `filterDialect` (bare `toThrow()`), missing `geometryProperty` (bare `toThrow()`), and invalid versions (`toThrow('Invalid version: must be x.y.z')`, the only metadata message text asserted). `validateSchema` tests assert `'Validation failed:'`, `'name:'`, `'user.profile.name:'`, and rethrow of non-Zod errors.
- Nothing tests non-string `name`, a missing `label`, an empty array, or a map-shaped `availableValues`.
- Probed at runtime: `availableValues: []` is accepted. A map-shaped value fails with `fields.0.availableValues: Invalid input: expected array, received object`. Extra keys inside entries are stripped silently.
- `lenses.test.ts` (86 tests) has `genericDatasetConfig` (`fields: []`) and `fullDatasetConfig` (one field `{id:'temp',visible,nullable,type:'f32',label}` with no `availableValues`). `datasetFields` tests use `toStrictEqual([])` and that single field. No lenses test mentions `availableValues`.

**Q7.** Nothing states how `name` relates to the field `type`, how it is compared to raw values, how filtering uses it, or whether it is persisted.
- Source JSDoc: "internal name and display label".
- `types.mdx` says "Predefined options for select/dropdown components (optional)".
- README: "Categorical fields are now identified solely by the presence of the availableValues property" and "Fields with finite, enumerable options populate the `availableValues` property with an array of structured options".
- `index.mdx` only lists "availableValues" under validation.
- The only filter-related wording is `visible`: "Controls field visibility in filter UI components". The README migration guide's mapping swaps scalar operators for `['=', '!=', 'in', 'not in']` when `availableValues` is non-empty.

**Q8.**
- No workspace `package.json`, tsconfig, story, app, or test outside `packages/dataset` imports `@accelint/dataset`. Only `packages/dataset` lists it in `pnpm-lock.yaml` (`packages/dataset:` importer).
- Mentions outside the package:
  - `apps/docs/content/docs/packages/dataset/*.mdx` (code samples only), `apps/docs/.index.json`, `JARGON.md`, and `openspec/config.yaml` (stack facts).
  - Archived changes (see above).
  - `EPISTEMIC-MAP.md`: EM-197, 198, 200-206.
- Usage with and without type arguments:
  - `lenses.test.ts` uses `datasetIdProperty<TestFeature>(...)`, `datasetGeometryProperty<TestFeature>(...)`, `datasetGeometryProperty<MinimalFeature>(...)`, and also `datasetIdProperty(dataset)` with no argument in the Edge Cases block.
  - Docs use the type argument form.

**Q9.** README lines 55-99, checked with the compiler:
- `fieldMap[f.dataType]` (line 67, the "Before" block) and `field.dataType` (line 81, in the "If lookup table still uses the old `'x[]'` keys" branch): `dataType` does not exist on `LayerDatasetField` (TS2339). `fieldTypeMap` (line 83) is not defined; the snippet declares `fieldMap` (TS2552).
- `field.availableValues?.length > 0` (line 90): TS18048, "possibly undefined".
- `fieldMap[field.type]` (line 92/95) matches the current type, since `type` is `LayerDatasetFieldTypes`.
- Truthiness differs between branches: `availableValues ? '[]' : ''` is true for `[]`, while `length > 0` is false. The schema accepts `[]`.

**Q10.** Compiled all 81 fenced JSDoc examples in `lenses.ts`, `datasets.ts`, and `validation.ts`. Those that do not compile or cannot as written:
- `datasets.ts` `LayerDatasetField`: map-shaped `availableValues` (TS2353).
- `validation.ts`: three examples call `validate(anyDatasetSchema)` or `validate(configSchema)`. `validate` does not exist; the function is `validateSchema` (TS2304). The `validateDatasetConfig` example uses an undeclared `rawDataset`.
- `lenses.ts`: examples for 27 non-exported lens constants (`idLens`, `levelLens`, ..., `metadataLens`, `vendorParamsLens`) reference identifiers a consumer cannot import (TS2304). Other examples use undeclared placeholders: `Point` (in the `datasetIdProperty` and `datasetGeometryProperty` examples), `arrowParser`, `geojsonParser`, `baseUrl`, `xyzAccessors`, `xyAccessors`, `refetchData`, `endpoint`, `formatGML`, `formatCQL`, `conditions`, `getAdapter`.
- Remark and `@see` claims that do not match the code:
  - `LayerConfigType` remarks list four types and omit `raster`.
  - `@see {@link ImplementationConfig}` and the `ImplementationConfig.extension` text refer to a symbol that does not exist.
  - `@template ServiceType ... (from GeoserverServiceType)` refers to a symbol that does not exist.
  - The `datasetServiceType` `@returns` omits `'REST'`.
  - The `presentationTypes` fragment uses `'heatmap'` and `'choropleth'`, which are not `LayerConfigType` values; this is not compiler-verified and follows from the types.
- Examples that do compile: `LayerDataType`, `LayerDatasetFieldTypes`, both `LayerDatasetMetadata` examples, the `LayerDataset` WFS example, and the `datasetIdProperty<Feature>` and `datasetGeometryProperty<Feature>` calls.

### Field type enumeration (Q11-Q15)

**Q11.** Every list has the same 15 members: bool, date, datetime, f32, f64, i32, i64, linestring, multilinestring, multipoint, multipolygon, point, polygon, str, time. Locations:
- `datasets.ts:134-149` (union plus JSDoc remarks grouped primitive/temporal/geometry).
- `validation.ts:33-49` (`LAYER_DATASET_FIELD_TYPES`, not exported).
- `validation.test.ts:245-262` (inline list).
- README "Field Types" (9 scalar + 6 geometry).
- `types.mdx:171-183` and `validation.mdx:50`.
- `index.mdx` only says "Primitives, temporal types, geometry types".
- No openspec spec or `EPISTEMIC-MAP.md` entry enumerates them.
- The only disagreement is README migration text describing removed `'bool[]'`, `'str[]'`, and `(f32, f32)`, which is historical.

**Q12.** No. The only uses of `LayerDatasetFieldTypes` are the `LayerDatasetField.type` property and the barrel re-export. A repo-wide grep for the literals (`'f32'`, `'multipoint'`, `'multipolygon'`, `multilinestring`) finds only dataset source, tests, README, and docs. No switch, lookup table, record key, or type guard exists.

**Q13.** A type outside the enum (also `'Point'`, `'geometry'`, `'str[]'`, undefined) gives path `fields.0.type` and message `Invalid option: expected one of "bool"|"date"|"datetime"|"f32"|"f64"|"i32"|"i64"|"linestring"|"multilinestring"|"multipoint"|"multipolygon"|"point"|"polygon"|"str"|"time"`. README line 334 shows `fields.0.type: Invalid enum value`, which is stale for Zod 4. Tests: "should reject invalid field types" (bare `toThrow()`) and "should validate all field types".

**Q14.** No. `geometryProperty` is `z.string()` in the schema and nothing cross-checks it against `fields`. A dataset with `fields: []`, or with a `point` field whose id differs from `geometryProperty`, validates. No lens reads a field's `type`; `datasetFields` just returns the array. A geometry-kind field is treated like any scalar field. `datasets.ts` has a "Future enhancement" note about multiple geometries. EM-205 covers it.

**Q15.** External sources.
- GeoServer "WFS schema mapping" page (docs-archive.geoserver.org): shows `xsd:int`, `xsd:double`, `xsd:string`, `gml:PointPropertyType`, `gml:GeometryPropertyType`, base `gml:AbstractFeatureType`, and GML 3.1.1 schema location. It says "The type of each attribute of the dataset maps to the appropriate XML schema type (`xsd:int`, `xsd:double`, and so on)". It states `gml:GeometryPropertyType` can be narrowed to `gml:PointPropertyType`. It does not call it abstract.
- Geometry property types in the OGC schemas (fetched from schemas.opengis.net):

| GML version | Property types |
|---|---|
| 2.1.2 (`feature.xsd`) | `GeometryPropertyType`, `PointPropertyType`, `LineStringPropertyType`, `PolygonPropertyType`, `MultiGeometryPropertyType`, `MultiPointPropertyType`, `MultiLineStringPropertyType`, `MultiPolygonPropertyType` |
| 3.1.1 | the same set, plus `CurvePropertyType`, `SurfacePropertyType`, `MultiCurvePropertyType`, `MultiSurfacePropertyType`, `MultiSolidPropertyType`, `GeometricPrimitivePropertyType` |
| 3.2.1 | `PointPropertyType`, `CurvePropertyType`, `SurfacePropertyType`, `GeometryPropertyType`, `MultiPointPropertyType`, `MultiCurvePropertyType`, `MultiSurfacePropertyType`, `MultiGeometryPropertyType`, `MultiSolidPropertyType`; no `LineString`/`Polygon`/`MultiLineString`/`MultiPolygon` property types |

- `GeometryPropertyType` wraps `gml:AbstractGeometry`, which is declared `abstract="true"`.
- The GeoServer pages I could fetch do not list the scalar names beyond `xsd:int`, `xsd:double`, `xsd:string`. The page search result also mentions `xsd:long` and `xsd:dateTime`. I did not confirm `xsd:boolean` on a fetched page.
- Relation to `LayerDatasetFieldTypes`: the six geometry names match GeoJSON kinds in lowercase (RFC 7946 also has GeometryCollection). The type has no generic "geometry" or collection member. The scalar names (bool, i32, i64, f32, f64, str, date, datetime, time) are a different vocabulary from XSD names.
- Nothing in the repo (docs, specs, code) mentions `DescribeFeatureType`, `xsd:`, or converting a WFS schema to dataset field types.

### Lens accessors (Q16-Q21)

**Q16.** `lenses.ts` declarations, confirmed identical in `dist/lenses.d.ts` (dist rebuilt from current source during this research):
- `metaDataIdProperty: Getter<LayerDatasetMetadata, LayerDatasetMetadata['idProperty']> = get(idPropertyLens)`, where `idPropertyLens = lensOptionalProp<LayerDatasetMetadata>()('idProperty')`.
- `metaDataGeometryProperty: Getter<LayerDatasetMetadata, LayerDatasetMetadata['geometryProperty'] | undefined> = get(geometryPropertyLens)`, where `geometryPropertyLens = lensOptionalProp<LayerDatasetMetadata>()('geometryProperty')`.
- `datasetIdProperty = <T>(dataset: AnyDataset): keyof T => get(composeLens(metadataLens, idPropertyLens))(dataset) as keyof T`.
- `datasetGeometryProperty = <T>(dataset: AnyDataset): keyof T => get(composeLens(metadataLens, geometryPropertyLens))(dataset) as keyof T`.
- `metadataLens = lensProp<AnyDataset>()('metadata')` (private).
- Helpers in `packages/core/src/object/lens/index.ts`:
  - `lens = <T, V>(getter: (s: T) => V, setter: (s: T) => (v: V) => T): Lens<T, V>`.
  - `composeLens = <A, B, C>(ab: Lens<A, B>, bc: Lens<B, C>): Lens<A, C>`.
  - `get = <T, V>(l: Lens<T, V>) => (obj: T): V`.
  - `lensProp = <T extends object>() => <K extends keyof T>(prop: K): Lens<T, T[K]>`, built on `property(obj)(prop)` (`obj[prop]`, plus an array-index special case).
  - `lensOptionalProp = <T extends object>() => <K extends keyof T>(prop: K): Lens<T, T[K] | undefined>`, built on `optionalProperty(obj?)(prop)` (`obj?.[prop]`).

**Q17.** Compiler with the package's strict settings (strict, noUncheckedIndexedAccess, verbatimModuleSyntax; ts 5.9.3):
- `datasetIdProperty(ds)` and `datasetGeometryProperty(ds)` with no type argument infer `never` (`T` falls to `unknown`, and `keyof unknown` is `never`). `.toUpperCase()` on either gives TS2339: "Property 'toUpperCase' does not exist on type 'never'".
- With `<Feature>` they return `keyof Feature`. A string method on that compiles, because the keys are string literals.
- `metaDataIdProperty(md)` and `metaDataGeometryProperty(md)` return `string | undefined`. A string method on either gives TS18048 ("possibly undefined").
- `metaDataGeometryProperty(ds)` with an `AnyDataset` gives TS2345: "not assignable to parameter of type 'LayerDatasetMetadata'".

**Q18.**
- README line 139: `metaDataGeometryProperty(dataset)` passes a dataset. This is TS2345.
- README lines 412 and 415 state `datasetIdProperty(dataset: AnyDataset): string | undefined` and `datasetGeometryProperty(dataset: AnyDataset): string`. Actual: generic `<T>(dataset): keyof T`, no type argument gives `never`.
- README line 452 `metaDataIdProperty(...): string | undefined` matches. README line 453 `metaDataGeometryProperty(...): string` disagrees; actual is `string | undefined`.
- `lenses.mdx` (lines 353-380, 552-568) documents `datasetIdProperty<T>` and `datasetGeometryProperty<T>` returning `keyof T` correctly. It has no sections for `metaDataIdProperty` or `metaDataGeometryProperty`; its direct-access section stops at `metaDataVendorParams`. Its closing note says the generics give compile-time safety and optional properties return `undefined`; it says nothing about `never`.
- `index.mdx` lists the generic lenses and shows `datasetGeometryProperty<Feature>`. It has a "Metadata Properties: table, geometryProperty, ..." bullet. The `./types/datasets.mdx` link points at a non-existent file (the page is `types.mdx`).
- JSDoc: the `datasetIdProperty` and `datasetGeometryProperty` `@returns` say "as a key of T" and never mention undefined. `metaDataGeometryProperty`'s `@returns` says "The geometry property name", while its type includes `| undefined`. `metaDataIdProperty` says "or undefined".

**Q19.**
- `geometryProperty`: `LayerDatasetMetadata.geometryProperty: string` (required, `datasets.ts:370`); schema `geometryProperty: z.string()` (required, `validation.ts:162`); lens `lensOptionalProp`.
- `idProperty`: type `idProperty?: string`; schema `z.string().optional()`; lens `lensOptionalProp`.
- Declared return of `metaDataGeometryProperty` is `string | undefined`; of `metaDataIdProperty`, `string | undefined`; of both dataset-level ones, `keyof T`.
- Unvalidated input at runtime:
  - `metaDataIdProperty` and `metaDataGeometryProperty` return undefined for `{}` and for `undefined` input (`obj?.[prop]`).
  - `datasetIdProperty` and `datasetGeometryProperty` return undefined when `metadata` is missing (`lensProp` returns undefined, then the optional lens tolerates it) and when the property is missing. They throw TypeError only when the dataset itself is `undefined` or `null`.
  - By contrast `datasetTable(noMetadata)` and `metaDataTable(undefined)` throw `TypeError: Cannot read properties of undefined (reading 'table')`. `metaDataDefaultFields(undefined)` throws too, but `metaDataDefaultFields({})` returns undefined.
- `lensProp` uses `property()` (`obj[prop]`, throws on undefined parent); `lensOptionalProp` uses `optionalProperty()` (`obj?.[prop]`, returns undefined).

**Q20.** `lenses.test.ts`:
- `metaDataIdProperty`: extracts `'station_id'`; minimal metadata gives `toBeUndefined()`.
- `metaDataGeometryProperty`: one test, `'geom'`.
- `datasetIdProperty<TestFeature>`: `'feature_id'`; the "should return undefined when not present" case calls `datasetIdProperty<TestFeature>(minimalDataset)` (typed `keyof TestFeature`) and asserts `toBeUndefined()`. It compiles because `expect()` takes any.
- `datasetGeometryProperty<TestFeature>`: `'location'`; the minimal dataset gives `'geometry'`.
- Edge Cases: `datasetIdProperty(minimalDataset)` is undefined and `datasetIdProperty(dataset)` is defined, both with no type argument.
- No test covers missing metadata. `packages/dataset` has no `expectTypeOf` and no `*.test-d.ts`.

**Q21.**
- `*.test-d.ts` files exist in `packages/core` (7: safe-enum x3, array/every, array/filter, object/lens, logical/xor) and `packages/design-toolkit` (`src/lib/types.test-d.ts`). They use `expectTypeOf` from vitest.
- `design-toolkit/vitest.config.ts` has `typecheck: { tsconfig: './tsconfig.dev.json' }` with no `enabled`. Vitest 5.1.2 defaults `typecheck.enabled` to false.
- `@accelint/vitest-config/no-dom` (used by dataset and core) has no typecheck block, so vitest does not execute type tests anywhere. They are checked only by `tsc` via `tsconfig.dev.json` (core's dev config includes `./src`; design-toolkit's explicitly includes `**/*.test-d.ts`). Core's dist config excludes `**/*.test-d.ts`.
- `packages/dataset/tsconfig.dev.json` extends dist with `include: ["./src"]`, `isolatedDeclarations: false`, `noEmit: true`. `tsc --listFilesOnly` shows these dataset files: `types/datasets.ts`, `lenses.ts`, `validation.ts`, `index.ts`, `lenses.test.ts`, `validation.test.ts`. A `*.test-d.ts` under `src` would be included automatically.

### Peer dependency range on @accelint/core (Q22-Q28)

**Q22.** `packages/dataset/package.json`: `devDependencies["@accelint/core"] = "workspace:*"`, `peerDependencies["@accelint/core"] = "workspace:*"`.
- The peer spec has been `workspace:*` since the package was created: commit 8d7e14d1 "feat: dataset package (#649)", 2025-12-03 (`git log -S` finds no later change).
- The 0.1.2 changeset (`sharp-animals-like.md` in bb73a1eb "feat: dep audit (#673)", 2025-12-15) lists 25 packages as patch with "Ensure dependencies all follow the same semver range across devtk, maptk, and designtk." For dataset it reformatted `package.json` and left the core spec unchanged. That commit also introduced the `.syncpackrc` `pinVersion: workspace:*` rule for `@accelint/**`.
- Earlier repo history (Oct 2025, commits d9bb3f33, b99e82cd, b5fe292d, 5e186cd9) switched `packages/bus` peer on core between `workspace:*`, `0.4.2`, `^0.4.2`, and back to `workspace:*`. The syncpack `!peer` carve-out was added and then reverted.

**Q23.** Every `@accelint/*` spec in all `package.json` files is `workspace:*`; no `workspace:^`, `workspace:~`, or range exists.

| Package | @accelint/core spec |
|---|---|
| bus, hotkey-manager, predicates, design-toolkit, map-toolkit, dataset | devDependencies and peerDependencies `workspace:*` |
| apps/next | dependencies `workspace:*` |

Peers on other `@accelint/*` packages: converters (constants), design-toolkit (bus, converters, core, design-foundation, geo, icons, logger, math, predicates, temporal), map-toolkit (bus, constants, core, formatters, geo, hotkey-manager, logger, math), stream-devtools (stream). `pnpm-workspace.yaml` sets `linkWorkspacePackages: false`.

**Q24.** pnpm docs (pnpm.io/workspaces): at pack/publish, `workspace:*` becomes the exact version (`1.5.0`), `workspace:~` becomes `~1.5.0`, `workspace:^` becomes `^1.5.0`, `workspace:^1.5.0` becomes `^1.5.0`, and a bare `workspace:` is treated like `workspace:*`. The excerpt does not say which dependency fields are covered.
- `pnpm pack` of `packages/dataset` (pnpm 12.21.0) into an empty temp dir gave a packed `package.json` with `peerDependencies["@accelint/core"]: "0.6.1"` (exact, not a range) and `devDependencies` rewritten to `0.6.1`, `typescript-config 0.2.0`, `vitest-config 0.1.6`.
- A throwaway two-package workspace with core at 0.6.1 gave, for both `dependencies` and `peerDependencies`:

| Source spec | Packed spec |
|---|---|
| `workspace:*` | `0.6.1` |
| `workspace:0.6.1` | `0.6.1` |
| `workspace:^` | `^0.6.1` |
| `workspace:~` | `~0.6.1` |
| `workspace:^0.6.0` | `^0.6.0` |
| `workspace:~0.6.0` | `~0.6.0` |
| `workspace:>=0.5.0 <1.0.0` | `>=0.5.0 <1.0.0` |

**Q25.**
- `changeset:release` is `pnpm run build && pnpm changeset publish`. In @changesets/cli 3.1.0 the publish tool is detected from the workspace; for pnpm it runs `pnpm publish --access <a> --tag <t> --no-git-checks` in each package directory (or `pnpm pack --out ... --json` then `pnpm publish <tarball>` when an artifact dir is used). Changesets does no `workspace:` rewrite; pnpm does it at pack.
- `changeset version` (assemble-release-plan 7.1.0, apply-release-plan 8.2.0):
  - `workspace:*` is read as the dependency's old exact version. If the new version does not satisfy it (any bump), dependents in `dependencies`, `optionalDependencies`, or `peerDependencies` get a patch release; `devDependencies` dependents get type "none".
  - `workspace:^` and `workspace:~` are read as `^old` or `~old`, so only out-of-range bumps (minor, major in 0.x) trigger a patch.
  - `apply-release-plan` never edits `package.json` for `workspace:*`, `^`, or `~` (it only rewrites explicit ranges); the changelog gets "Updated dependencies [...]".
  - Config: `updateInternalDependencies: "patch"`, `fixed: []`, `linked: []`, `ignore: []`, `privatePackages: {version:false, tag:false}`. No `___experimentalUnsafeOptions` are set, so defaults apply (`onlyUpdatePeerDependentsWhenOutOfRange: false`, `updateInternalDependents: "out-of-range"`, `bumpVersionsWithWorkspaceProtocolOnly: false`).
  - Simulated with assemble-release-plan on mock packages (core 0.6.1, dataset and bus each with core as peer and dev dep):

| Core bump | Peer `workspace:*` | Peer `workspace:^`, `~`, or `>=0.6.0 <0.7.0` |
|---|---|---|
| patch (0.6.2) | dataset patch, bus patch | no dependent release |
| minor (0.7.0) | dataset patch, bus patch | dataset patch, bus patch |
| major (1.0.0) | dataset patch, bus patch | dataset patch, bus patch |

  - This matches the CHANGELOG pattern (dataset 0.2.1 and 0.4.1 are patch releases with only "Updated dependencies").

**Q26.** npm registry (queried today):
- Latest releases: dataset 0.4.1, bus 4.0.1, hotkey-manager 1.0.3, predicates 0.5.4, design-toolkit 12.2.0, map-toolkit 6.1.1. Every one has peer `@accelint/core: "0.6.1"` (exact). design-toolkit's other `@accelint/*` peers are exact too (bus 4.0.1, geo 0.8.1, math 0.2.1, ...). core latest is 0.6.1.
- dataset peer on core by release:

| dataset | 0.1.0 | 0.1.1 | 0.1.2 | 0.2.0 | 0.2.1 | 0.3.0 | 0.4.0 | 0.4.1 |
|---|---|---|---|---|---|---|---|---|
| peer core | 0.5.0 | 0.5.1 | 0.5.2 | 0.5.2 | 0.6.0 | 0.6.0 | 0.6.0 | 0.6.1 |

- core releases and publish dates: 0.5.0 (2025-10-30), 0.5.1 (2025-12-12), 0.5.2 (2025-12-18), 0.6.0 (2026-03-05), 0.6.1 (2026-12-16). dataset 0.4.1 followed on 2026-12-16.
- Older bus releases peered `^0.4.1`/`^0.4.2` (1.3.0, 1.4.0), then exact from 2.0.0 (core 0.5.0) on.

**Q27.**
- `.syncpackrc` `versionGroups[0]`: dependencies `@accelint/**`, all packages, `pinVersion: "workspace:*"`, no `dependencyTypes` filter. So it applies to `peerDependencies` too. `semverGroups` default range is `^` for non-workspace deps and is irrelevant to `@accelint/*` because of the pin.
- Tested in a temp workspace using the repo's `.syncpackrc`: a peer `workspace:^` on `@accelint/core` is reported as `DiffersToPin` ("workspace:^ -> workspace:*"). `pnpm run lint:deps` on the real repo: "No issues found".
- `lint:package` (publint 0.3.25, runs `pnpm pack`): passes for dataset. Only suggestion: `pkg.repository.url` could be a full git URL.
- `lint:rac` (`scripts/rac-deps.ts`) only scans `pnpm-lock.yaml` for duplicate versions of react-aria/react-spectrum/@internationalized packages. It reports "No version conflicts found" and checks nothing about `@accelint` specs.

**Q28.** No document describes how internal peer ranges are chosen. `documentation/workflows.md` (generic semver and a changeset flow), `STABLE_RELEASE.md` (path from changeset to npm, `changeset:version` and `changeset:release`), `DEPLOYMENT.md`, `CONTRIBUTING.md` (major/minor/patch table, "Public API changes"), and `documentation/adrs/` (only `001-documentation-tool.md`) contain no peer-range guidance. Root `ARCHITECTURE.md` describes the "Package layering (runtime/peer dependencies only)". `packages/dataset/ARCHITECTURE.md` lists `@accelint/core` and `zod` as "Peer dependency". The dataset README has no note on core version compatibility.

### Docs, release, and repo process (Q29-Q34)

**Q29.** `.index.json` (version 1.0, generated 2026-12-10, 146 entries) has 4 dataset entries:

| source | doc path recorded | updated | entities |
|---|---|---|---|
| `src/index.ts` | `apps/docs/content/packages/dataset/index.mdx` | 2026-07-13T00:00:00.000Z | 77 |
| `src/lenses.ts` | `.../dataset/lenses.mdx` | same | 43 |
| `src/types/datasets.ts` | `.../dataset/types/datasets.mdx` | same | 37 |
| `src/validation.ts` | `.../dataset/validation.mdx` | same | 3 |

- The real files are `apps/docs/content/docs/packages/dataset/{index,lenses,types,validation}.mdx` plus `meta.json`. All four indexed doc paths are missing: no `docs/` segment, and `types/datasets.mdx` vs `types.mdx`. `scripts/validate-docs-index.js` reports 4 "Doc missing" errors and 4 "Orphaned doc" warnings for dataset (overall 37 errors, 126 warnings). The script only checks doc existence, source existence, and orphans; nothing compares SHAs, and nothing in `package.json` scripts or `.github/workflows` runs it.
- Front matter has `source`, `source_sha`, `doc_sha`, `deprecated: false`, `updated: 2026-07-13`, matching the index rows. The skill defines `source_sha` as `git hash-object` of the source at generation time and `doc_sha` as a hash of the doc body.
- Current blob hashes versus recorded `source_sha`: `types/datasets.ts` matches (01475fb2...). `index.ts` (recorded 0072aa..., now 6bd567...), `lenses.ts` (10b1ea..., now 328c00...), and `validation.ts` (34400f..., now c2c33a...) do not. `doc_sha` could not be reproduced from the file or its body with `git hash-object`.
- `validation.ts` was last changed 2026-12-10 (aebc2393, b44fcb77, isolated declarations); the docs were last changed 2026-09-14.

**Q30.** `typedoc.mjs` only sets `name`; no package lists `typedoc` as a dependency and nothing runs it. Docs are written by the `accelint-api-docs` skill under `.agents/skills` (an LLM-driven drafting workflow; "Engineers maintain the documentation. You assist."). All four dataset pages (`index`, `lenses`, `types`, `validation`) are `.mdx` files tracked in git with skill-style frontmatter, hand-editable, with no generation step in CI. CI (`ci.yml`) runs pre-build, build, typecheck, format:check, lint, lint:fs, lint:deps, lint:rac, lint:package, typecheck:scripts, and test. It has no docs-freshness check. ADR 001 chose TypeDoc plus Docusaurus (EM-102 notes the drift).

**Q31.** For 0.x packages, source-incompatible changes were mostly recorded as minor bumps with a short summary:
- core 0.4.0 "Change `compose` and `pipe` to accept a n-ary function ...", predicates 0.3.0 "Change the predicate params to be data last", geo 0.4.0 "UTM format will no longer return MGRS format", constants and predicates 0.2.0/0.5.0 color-converter refactor.
- Counter-example: dataset 0.1.1 shipped as patch "Made the available fields types more constrained".
- dataset 0.4.1 (patch, `aebc239`) documented emitted `.d.ts` changes across packages as a bullet list ("These changed: ...") under the `isolatedDeclarations` patch.
- Explicit "BREAKING CHANGES:" with a "Migration Guide:" and Before/After code blocks appear in major releases (constants, converters, design-foundation, design-toolkit, bus). The dataset README carries its own "Migration Guide: Pre-Release -> v0.1.0".
- `pnpm changeset` produces `.changeset/<random-name>.md` with YAML frontmatter `"@accelint/<pkg>": major|minor|patch` and a free-text summary (see `.changeset/cozy-badgers-relax.md`). `CONTRIBUTING.md` says "Write the summary for the person who will read the changelog" and gives a major/minor/patch table. `documentation/workflows.md` has generic semver and no guidance for 0.x.

**Q32.** Run on current main without touching tracked files:

| Command | Result |
|---|---|
| `@accelint/dataset` build (`pnpm tsdown`) | exit 0; regenerated gitignored `dist/` (10 files) |
| `typecheck` (`tsc --noEmit -p tsconfig.dev.json`) | exit 0 |
| `test` (`vitest --dir=src`) | 117 tests pass in 2 files (lenses 86, validation 31); istanbul coverage 100% statements, 75% branches (3/4, validation.ts line 256), 100% functions and lines; no coverage thresholds in `no-dom.js` |
| `lint` (biome, 12 files) | exit 0 |
| `format:check` | exit 0 |
| `lint:package` (publint) | exit 0, one repository.url suggestion |
| root `lint:deps` (syncpack) | exit 0 |
| root `lint:rac` | exit 0 |
| root `typecheck:scripts` | exit 0 |
| root `lint:fs` | exit 0 |

- `lint:fs` initially failed (`packages/dataset/.vitest failed for .dir rules`) only because my `--reporter=json` test run created a gitignored `packages/dataset/.vitest/` directory. I removed it and `lint:fs` passes. No pre-existing failures were found.
- Not run: repo-wide `pnpm run test`, `lint`, `format`, `format:check`, `typecheck`, or `build`; only the dataset package scripts and the listed root scripts.

**Q33.**
- `src/index.ts` is generated (`pnpm index`, banner "THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY."). It re-exports all 43 `lenses.ts` exports, the 3 `validation.ts` exports (`anyDatasetSchema`, `validateDatasetConfig`, `validateSchema`), and all 37 type exports of `types/datasets.ts`.
- `package.json` `exports` (written by tsdown `exports: true`): `.` -> `./dist/index.js`, `./lenses`, `./types/datasets`, `./validation`, `./package.json`.
- README names `WFSBackend` ("Known WFS backend implementations"), which exists nowhere in the repo. The README type list omits `GeoJsonRESTDataset`, `ArrowRESTDataset`, `UnknownRESTDataset`, and `AnyRESTDataset`, which the barrel exports. The README service types list omits REST. `index.mdx` imports a `LayerType` that does not exist in the package.

**Q34.**
- No `openspec/specs/` capability and no archived change targets dataset behavior (see "Specs of record").
- EPISTEMIC-MAP entries (last updated 2026-12-15):
  - EM-197 (REST accepted by types, rejected by schema): the schema now includes 'REST' (`LAYER_SERVICE_TYPES`, fixed in 0.4.1, `aebc239`), so the entry's cited line numbers (`validation.ts:22`) are stale.
  - EM-198 (SemVerVersion looser than the regex).
  - EM-200 (any string accepted as a layer type).
  - EM-201: validation strips unknown keys and returns a re-parsed copy; the README example keeps reading the unvalidated config.
  - EM-202: `validateSchema` flattens failures to a plain Error message and checks `instanceof z.ZodError` against its own zod copy.
  - EM-203: lens getters assume pre-validated input; `datasetTable` and `datasetDefaultFields` throw when metadata is missing, optional lenses return undefined; `datasetIdProperty` and `datasetGeometryProperty` cast to `keyof T`, so `idProperty` returns undefined at runtime despite the type; `geometryProperty` is required in the schema but read through `lensOptionalProp`.
  - EM-204: documented defaults (positionFormat 'XY', maxRequests 6, batchSize 10000, filterDialect 'cql') are not applied by schema or lenses.
  - EM-205: `serviceLayer` and `mutatable` are marked unused or future.
  - EM-206: README says FS is "Feature Service" while the JSDoc says File System.
  - EM-086 and EM-087 on the docs index.
  - Related: EM-140-series rows referencing dataset appear under dataset-specific evidence at lines 1136-1203, 2940, and 5540-5620.
- None of these entries describes `availableValues` semantics, the field type list, or the peer range.

### sem impact summary
`sem impact` needs `--file` to disambiguate. Its dependents graph treats the generated barrel's grouped `export { ... }` statements as one unit, so results for `datasetIdProperty`, `datasetGeometryProperty`, `metaDataIdProperty`, and `metaDataGeometryProperty` list every lens export as a dependent. Their dependencies are the private lens consts, `metadataLens`, the `Getter` type, `LayerDatasetMetadata`/`AnyDataset`, and core's `composeLens`/`get` (docs headings). `LayerDatasetField` and `LayerDatasetFieldTypes`: definitions at `datasets.ts:179-223` and `:134-149`, 37 entities transitively affected at depth 2 (all barrel type exports). `anyDatasetSchema` (`validation.ts:185-218`): 4 direct dependents (barrel exports and `validateDatasetConfig`) and 24 `validation.test.ts` tests at depth 2. `validateDatasetConfig` (`validation.ts:281-283`): 27 affected, depends on `validateSchema` and `anyDatasetSchema`. `layerDatasetFieldSchema` (`validation.ts:98-126`): reported as having no dependents, because `sem` does not see its `typeof` use in `anyDatasetSchema`'s annotation.

### Working tree notes
`ticket.md` was listed as untracked at session start but was no longer in the tree when I finished; I did not touch or read it. I created and removed `packages/dataset/.vitest/` and temp dirs under `/tmp`. `dist/` and `coverage/` (gitignored) were regenerated.

<!-- qrspi:complete -->
