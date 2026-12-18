---
change: fix-dataset-type-schema-gaps
created_at: "2026-12-17T20:27:48Z"
started_at: "2026-12-17T20:38:42Z"
completed_at: "2026-12-17T20:49:15Z"
specs_touched: [dataset-field-schema, dataset-lens-accessors, core-peer-range]
decisions:
  - id: D1
    choice: "name: string | number | boolean via a z.union of primitives (annotation and expression edited together); label stays string"
    rationale: "Strict, non-coercing parse: NaN, Infinity, null, objects, arrays fail; -0 stays -0; '1' and 'true' stay strings, so a raw 10 compares === to name: 10"
    alternatives: ["z.coerce", "z.unknown() or z.json()", "a shape per field type", "a named option-type export"]
  - id: D2
    choice: "Pass a custom message 'expected a string, number, or boolean' to the name union"
    rationale: "The default invalid_union / Invalid input drops member detail; the custom message keeps the path, per the package rule to preserve path-aware validation"
    alternatives: ["the default message", "superRefine", "expose errors[][] in validateSchema"]
  - id: D3
    choice: "Add 'geometry' only to the union, LAYER_DATASET_FIELD_TYPES, the JSDoc remarks, and the test list (16 types)"
    rationale: "Existing geometry names equal lowercase GeoJSON kinds; nothing switches on the union; the schema reads the const array, so it is two list edits"
    alternatives: ["also geometrycollection (considered and dropped in review)", "derive the union from the const array", "XSD-style aliases"]
  - id: D4
    choice: "Enforce type/schema agreement with src/validation.test-d.ts and src/lenses.test-d.ts, checked by pnpm typecheck"
    rationale: "Catches one-sided union edits, one-sided name widening, and serviceVersion-style drift at the layer CI already gates"
    alternatives: ["satisfies or z.infer in shipped source", "vitest typecheck in the shared base config", "runtime fixtures only"]
  - id: D5
    choice: "Default type argument Record<string, unknown> on datasetIdProperty (returns keyof T | undefined) and datasetGeometryProperty (returns keyof T)"
    rationale: "keyof Record<string, unknown> is string, so no-argument calls are usable and <Feature> calls keep keyof Feature; id gains undefined because idProperty is optional end to end"
    alternatives: ["overloads", "Extract<keyof T, string>", "drop the generic and return string", "leave id as keyof T"]
  - id: D6
    choice: "metaDataIdProperty and metaDataGeometryProperty keep string | undefined and lensOptionalProp; docs are corrected to match"
    rationale: "Narrowing metaDataGeometryProperty needs lensProp (runtime change: throws on an undefined parent) or a cast (hides undefined)"
    alternatives: ["switch to lensProp", "cast"]
  - id: D7
    choice: "Set the @accelint/core peer to workspace:^ in six manifests; devDependencies and other @accelint/* entries stay workspace:*; add one unscoped .syncpackrc version group for the core peer entry"
    rationale: "The rule is about an entry kind, not a roster of package names; pnpm 12.21.0 packs workspace:^ as ^<version>, so a core patch no longer forces dependent releases"
    alternatives: ["keep workspace:*", "a roster of six package names", "workspace:~", "an explicit version range", "loosen every @accelint/* peer", "drop the pin for all peers"]
  - id: D8
    choice: "No cross-field validation of name against type or type against geometryProperty; document that name is compared to raw values with strict equality"
    rationale: "Nothing states a relation today, and a refine rule would reject configs that validate now"
    alternatives: ["superRefine mapping each type to a name kind"]
  - id: D9
    choice: "Extend tests to the spec scenarios and correct the docs: JSDoc example, type lists, lens signatures, README migration snippet, validateDatasetConfig return claim, core peer floor note"
    rationale: "The gaps are visible in the docs, so deferring them would leave the drift in place"
    alternatives: ["defer docs"]
  - id: D10
    choice: "Narrow the schema's serviceVersion output type to SemVerVersion with a type-only assertion on the existing regex expression"
    rationale: "Sound because the regex accepts a subset of the template literal; runtime behavior, messages, issue codes, and JSON Schema are unchanged"
    alternatives: ["type-guard refine", "transform", "widen SemVerVersion to string", "declare the return as AnyDataset or cast it"]
  - id: D11
    choice: "@accelint/dataset minor (0.4.1 to 0.5.0); one shared patch changeset for the other five packages"
    rationale: "A looser published peer spec is backward-compatible, but the repo has no guidance on manifest-only peer changes, so patch is a judgment call; confirmed for dataset in review"
    alternatives: ["no changeset for the five", "minor for the five", "one combined changeset"]
---

# Design

See `proposal.md` and `specs/`. Q1-Q34 point to `research.md`; "scratch check" is a throwaway run under `/tmp` (no tracked file
touched) that research.md does not record. Changes land in `packages/dataset`, five other manifests (core peer entry only), and
`.syncpackrc`; no design-toolkit, map-toolkit, or Storybook surface changes, so accessibility, frame-budget, and story sections do
not apply.

## Context

### Current State

```
 types/datasets.ts (hand-written)          validation.ts (Zod, annotated)
 ------------------------------            ------------------------------
 LayerDatasetFieldTypes (15 members)       LAYER_DATASET_FIELD_TYPES (15, not exported)
 LayerDatasetField                         layerDatasetFieldSchema
   availableValues?: {name: string;          availableValues: z.array(z.object({
                      label: string}[]         name: z.string(), label: z.string() })).optional()
        +--- only link: validateDatasetConfig(): z.output<typeof anyDatasetSchema> ---+
             nothing compares the two (no satisfies, z.infer, expectTypeOf, *.test-d.ts)
```

- The field type list appears in the union, the const array, a test, and three docs; nothing switches on it (Q11, Q12). An unknown
  type fails at `fields.N.type` (Q13).
- `layerDatasetFieldSchema` is annotated because `tsconfig.dist.json` inherits `isolatedDeclarations`: a mismatched annotation
  gives TS2719 in `pnpm typecheck` while `tsdown` exits 0; a missing one gives TS9010 at build only (Q2).
- The field type and the schema's field output are mutually assignable (scratch check). The whole dataset is not: schema
  `serviceVersion` is `z.string().regex(/^\d+\.\d+\.\d+$/, ...)`, output `string`, while `SemVerVersion` is an `x.y.z`-shaped
  template literal (EM-198, Q3), so `const x: AnyDataset = validateDatasetConfig(raw)` fails.
- `datasetIdProperty` and `datasetGeometryProperty` are `<T>(ds: AnyDataset): keyof T` via `as keyof T`; with no type argument `T`
  is `unknown` and the result is `never`. `idProperty` is optional in type, schema, and `lensOptionalProp`; the runtime returns
  `undefined` when absent (Q16-Q19).
- Six packages (dataset, bus, hotkey-manager, predicates, design-toolkit, map-toolkit) peer on core as `workspace:*` (Q23), packed
  as the exact version, which Changesets treats as out of range on any core bump. `.syncpackrc` pins every `@accelint/**` entry,
  peers included, to `workspace:*` (Q27).

### Desired End State

- Type and schema agree on `name: string | number | boolean`, 16 field types, and the whole dataset (mutually assignable with
  `AnyDataset`); type tests fail `pnpm typecheck` on drift.
- Lens accessors compile without a type argument and `datasetIdProperty` admits `undefined`; the six packages publish
  `^<core version>` as their core peer, so a core patch releases nothing else.
- Docs match the code. Unchanged: exports and barrel, all runtime validation and lens behavior, `devDependencies` linkage, every
  `@accelint/*` spec except the core peer entry.

## Goals / Non-Goals

- **Goals:** land each gap in the compile-time and runtime layers together (package `AGENTS.md`); make drift fail at typecheck,
  not in a consumer.
- **Non-Goals:** a `DescribeFeatureType` converter; `geometrycollection`; cross-field validation; lens behavior on unvalidated
  input; loosening `@accelint/*` peers other than the core peer (design-toolkit's peers on bus, geo, math, and so on stay as they
  are); repairing `.index.json`.

## Patterns to Follow

- `layerConfigTypeSchema` (`validation.ts:87-93`): `z.ZodUnion<readonly [...]>` annotation beside a `z.union([...])` expression.
- `packages/core/src/object/lens/index.test-d.ts`: colocated `expectTypeOf` test, checked by `tsc` only.

## Patterns to Avoid

- An annotation that differs from its expression: `pnpm build` passes while `pnpm typecheck` fails (Q2).
- `z.coerce.*` for option names (turns `'true'` into `true`); hand-editing `src/index.ts` (no export is added).

## Resolved Decisions

### Decision 1: Option name is a primitive union, validated strictly

- **Choice:** `name: string | number | boolean`; schema `z.union([z.string(), z.number(), z.boolean()], { error: '...' })`,
  annotation `z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>` edited with the expression. `label` stays `string`;
  no new exported type.
- **Rationale:** Zod 4.6.7 (Q4, Q5; scratch check): `NaN`, `Infinity`, `null`, objects, arrays fail; `-0` passes and stays `-0`;
  `'1'`, `'true'` stay strings. No coercion, so a raw `10` compares `===` to `name: 10`.
- **Alternatives:** `z.coerce` (loses the kind); `z.unknown()` or `z.json()` (admits `null`, objects); a shape per field `type`
  (Decision 8); a named option-type export (new public symbol, no gain).

### Decision 2: Custom message on the name union

- **Choice:** pass `{ error: 'expected a string, number, or boolean' }` to the union; `validateSchema` still prints
  `fields.0.availableValues.0.name: expected a string, number, or boolean`.
- **Rationale:** the default is `invalid_union` / `Invalid input`, dropping member detail (Q5); the custom message keeps the path
  (scratch check), per the package rule to preserve path-aware validation.
- **Alternatives:** the default (opaque); `superRefine` (more code); expose `errors[][]` in `validateSchema` (shared helper).

### Decision 3: Add `geometry` only

- **Choice:** add `'geometry'` to the union, `LAYER_DATASET_FIELD_TYPES`, the JSDoc remarks, and the test list. It stands for a
  column of any geometry kind (`gml:GeometryPropertyType`, wrapping the abstract `gml:AbstractGeometry`). Review answer to Open
  Question 1.
- **Rationale:** existing geometry names equal lowercase GeoJSON kinds; scalar names are a separate vocabulary from XSD (Q15), so
  no `xsd:*` mapping is needed to describe a field. Nothing switches on the union (Q12) and the schema reads the const array: two
  list edits. A geometry field stays untied to `geometryProperty` (Q14).
- **Alternatives:** also `geometrycollection` (GeoJSON `GeometryCollection`): considered and dropped in review; derive the union
  from the const array (import cycle, loses per-member JSDoc); XSD-style aliases (a second vocabulary).

### Decision 4: Type/schema agreement is enforced by `*.test-d.ts`

- **Choice:** add `src/validation.test-d.ts` (below) and `src/lenses.test-d.ts` (Decision 5), checked by `pnpm typecheck` because
  `tsconfig.dev.json` includes `./src`, excluded from dist by `tsconfig.dist.json`, not run by vitest (typecheck is off in
  `@accelint/vitest-config/no-dom`, as in core; Q21).
- **Rationale:** it catches one-sided union edits, one-sided `name` widening, and `serviceVersion`-style drift at the layer CI
  already gates on. Scratch copy: the field check passes on main; the whole-dataset checks fail on main and pass after Decision
  10. `toEqualTypeOf` does not hold for the whole dataset (union shapes differ), so mutual `toExtend` is used.
- **Alternatives:** `satisfies` or `z.infer` in shipped source (couples production code to the check); vitest `typecheck` in the
  shared base config (shared tooling); runtime fixtures only (blind to type drift).

```ts
type SchemaOut = z.output<typeof anyDatasetSchema>;
expectTypeOf<SchemaOut['fields'][number]>().toEqualTypeOf<LayerDatasetField>();
expectTypeOf<SchemaOut>().toExtend<AnyDataset>();
expectTypeOf<AnyDataset>().toExtend<SchemaOut>();
const typed: AnyDataset = validateDatasetConfig(raw);
```

### Decision 5: Default type argument on the dataset-level accessors

- **Choice:** `datasetIdProperty = <T = Record<string, unknown>>(dataset: AnyDataset): keyof T | undefined` and
  `datasetGeometryProperty = <T = Record<string, unknown>>(dataset: AnyDataset): keyof T`. The lens composition and the cast stay.
- **Rationale:** `keyof Record<string, unknown>` is `string` (scratch check), so the no-argument call yields `string` (geometry)
  or `string | undefined` (id); `<Feature>` calls keep `keyof Feature`. The id result gains `undefined` because `idProperty` is
  optional end to end. Geometry stays non-optional: type and schema require it, and unvalidated input is a documented precondition
  (EM-203) with unchanged runtime.
- **Alternatives:** overloads (more surface, same inference); `Extract<keyof T, string>` (unneeded); drop the generic and return
  `string` (every `<Feature>` call errors); leave id as `keyof T` (a known lie).

### Decision 6: Metadata-level accessors keep their types; docs change

- **Choice:** `metaDataIdProperty` and `metaDataGeometryProperty` keep `string | undefined` and `lensOptionalProp`. README line
  139 passes `dataset.metadata`; README lines 412-415 and 452-453 and the JSDoc `@returns` are corrected to the code.
- **Rationale:** narrowing `metaDataGeometryProperty` to `string` needs `lensProp` (throws on an undefined parent, a runtime
  change) or a cast (hides `undefined`). Both are outside this change (Q19).
- **Alternatives:** switch to `lensProp`; cast.

### Decision 7: Core peer `workspace:^` in six manifests, one unscoped syncpack group

- **Choice:** set `peerDependencies["@accelint/core"]` to `workspace:^` in dataset, bus, hotkey-manager, predicates,
  design-toolkit, and map-toolkit; each `devDependencies` entry and every other `@accelint/*` entry stays `workspace:*`. In
  `.syncpackrc`, before the `@accelint/**` group, add one version group: `dependencies: ["@accelint/core"]`,
  `dependencyTypes: ["peer"]`, `packages: ["**"]`, `pinVersion: "workspace:^"`.
- **Rationale:** the rule is about an entry kind, not a roster; a package list needs an edit whenever another package peers on
  core. Scratch syncpack 14.3.1 (relative `--source` glob; `--config` panics in this version): the six-package good case is clean;
  a core peer at `workspace:*`, a bus peer at `workspace:^`, and core in `dependencies` or `devDependencies` at `workspace:^` each
  give `DiffersToPin`. pnpm 12.21.0 packs `workspace:^` as `^<version>` (Q24). Changesets plan on the real manifests (scratch,
  below).
- **Alternatives:** keep `workspace:*`; a roster of six names (upkeep); `workspace:~` (same range while core is 0.x); explicit
  `workspace:>=0.6.0 <0.7.0` (never updated by Changesets); loosen every `@accelint/*` peer (Non-Goal); drop the pin for all peers
  (loosens a repo rule; a `!peer` carve-out was added and reverted in Oct 2025, Q22).

```
 changeset on core     core peer workspace:*                       core peer workspace:^
 patch 0.6.1 -> 0.6.2  core + the six + converters, design-found.  core only
 minor 0.6.1 -> 0.7.0  same nine packages, patch                   same nine packages, patch
```

### Decision 8: No cross-field validation; document the comparison rule

- **Choice:** do not check `name` kind against `type`, or `type` against `geometryProperty`. README and `types.mdx` state that
  `name` is compared to raw values with strict equality, so its kind must match the data, and `-0` equals `0`.
- **Rationale:** nothing states a relation today (Q7); a refine rule would reject configs that validate now. The spec scenario
  "Name kind differs from the field type" pins this.
- **Alternatives:** `superRefine` mapping `str`/`i*`/`f*`/`bool` to a kind (new failure mode for existing data).

### Decision 9: Test and documentation scope

- **Choice:** extend `validation.test.ts` and `lenses.test.ts` to the spec scenarios (it.each tables for names and labels,
  `Object.is` round-trip, `geometry`, versions `'1.2'` and `'1.x.3'` rejected, missing metadata returns `undefined`). Docs: the
  `LayerDatasetField` `@example`; type lists (`datasets.ts`, README, `types.mdx`, `validation.mdx`); lens signatures (README,
  `lenses.mdx`, new `metaDataIdProperty` and `metaDataGeometryProperty` sections); the README migration snippet (`field.dataType`
  and `fieldTypeMap` do not exist; guard `availableValues?.length`); the `validateDatasetConfig` return claim (README line 342,
  `validation.mdx` line 82: assignable to `AnyDataset`, declared as the schema output); a dataset README note that the core peer
  floor tracks the core version at release. Use `accelint-api-docs` for `.mdx`.
- **Alternatives:** defer docs (the gaps are doc-visible, so drift would persist).

### Decision 10: Narrow the schema's `serviceVersion` output type with a type-only assertion

- **Choice:** in `validation.ts`, `import type { SemVerVersion } from './types/datasets'` (no cycle: `datasets.ts` has no
  imports). Keep the existing `z.string().regex(...)` expression and assert its type:
  `(<expression> as z.ZodString & z.ZodType<SemVerVersion, string>).optional()`, with the same type in the `z.ZodOptional<...>`
  annotation.
  `SemVerVersion` and `validateDatasetConfig`'s declared return stay. Review answer to Open Question 4.
- **Rationale:** sound, because the regex accepts only `\d+.\d+.\d+`, a subset of the template literal (the type stays looser than
  the regex, EM-198). Scratch copy: both type configs exit 0, the 117 existing tests pass, the Decision 4 assertions compile, and
  a test shows the same issue code (`invalid_format`), message, path, `pattern` in `z.toJSONSchema(anyDatasetSchema)`, and value.
- **Alternatives:** swap `.regex` for a type-guard `.refine` (code becomes `custom`, `toJSONSchema` loses `pattern`); append
  `.transform` (codes kept, `toJSONSchema` throws in output mode); widen `SemVerVersion` to `string` (public type change); declare
  `validateDatasetConfig` as `AnyDataset` or cast its result (changes the published signature or hides drift; a possible
  follow-up).
- **Semver and migration:** inside the dataset minor. `validateDatasetConfig(...).metadata.serviceVersion` becomes the
  `SemVerVersion` shape instead of `string`, source-compatible for reads. Only code that assigns an arbitrary `string` to the
  schema output type breaks; validate first or type it `SemVerVersion`. `z.input` is unchanged. The changeset carries a
  Before/After for that case.

### Decision 11: Changeset bump levels

- **Choice:** `@accelint/dataset` **minor** (0.4.1 to 0.5.0), including `datasetIdProperty` gaining `| undefined`; settled in
  review (Open Question 3). The other five: one shared changeset at **patch**. Changesets then adds patch releases for
  `converters` and `design-foundation` (they use `predicates` via `workspace:*`) and nothing else (scratch simulation).
- **Rationale:** for the five, the change is a looser published peer spec: no export, type, or runtime change, and accepting more
  versions is backward-compatible. Without a changeset (simulation: dataset minor alone releases only dataset) the looser peers
  publish only when each package next releases. A judgment call: the repo has no guidance on manifest-only peer changes (Q28), and
  Q31 precedent covers source changes.
- **Alternatives:** no changeset for the five (consumers keep unmet-peer warnings meanwhile); minor for the five (simulation:
  design-toolkit 12.3.0, map-toolkit 6.2.0 for no feature); one combined changeset (migration notes mix with a manifest note).

## Risks / Trade-offs

- [Widening `name`, the new union member, `| undefined` on the id result, and the narrowed `serviceVersion` break some external
  typed callers] -> one **minor** bump with a Before/After note per item; no workspace member consumes the package (Q8).
- [`.syncpackrc` and five other manifests change published peer specs] -> explicit approval before implementation; the group
  touches only the core peer entry and flags every other spec. Patch changesets also ripple to `converters` and
  `design-foundation`: expected, patch-only, visible in the Version Packages PR.
- [Peer floor `^0.6.1` excludes consumers on core 0.6.0] -> the floor is the core version released with each package; stated in
  the dataset README.
- [The `serviceVersion` assertion holds only while the regex stays x.y.z] -> tests keep `'1.2'` and `'1.x.3'` rejected.
- [Type tests run only under `tsc`] -> CI runs `typecheck` per package; during implementation break each side once and confirm it
  fails.
- [`-0`, and `1` vs `'1'`, can surprise consumers] -> documented; scenarios cover both. `.index.json` shas stay stale (Q29), not
  repaired.

## Migration Plan

1. Types, schema (names, `geometry`, `serviceVersion`), and validation tests together (Decisions 1-4, 8, 10); then
   `pnpm --filter @accelint/dataset typecheck` and `test`.
2. Lens signatures and tests (Decisions 5, 6).
3. After approval: the six peer specs and the `.syncpackrc` group (Decision 7); `pnpm install` (review any `pnpm-lock.yaml`
   change), `pnpm run lint:deps`, and `pnpm pack` in each of the six packages into an empty temp directory; every packed core peer
   should be `^0.6.1`.
4. Docs and JSDoc (Decision 9); re-compile every edited `@example`.
5. Two changesets (Decision 11): dataset minor with migration notes; the five-package patch.
6. Gate: `build`, `typecheck`, `test`, `lint`, `format`, `lint:deps`, `lint:package`, `lint:fs`, `format:check`; no tracked file
   regenerated; `pnpm changeset status` lists the expected releases.

Rollback: revert before the Changesets release PR merges; nothing is published by this change alone.

## Open Questions

1. **Exact new field type names.** The design adds `geometry` and `geometrycollection`. Confirm both, or trim to `geometry`.
**Answer:** Only `geometry`. `geometrycollection` is dropped (Decision 3); the spec lists 16 types.
2. **Peer range scope and approval.** Dataset only, or all five other packages that peer on `@accelint/core` (bus, hotkey-manager,
   predicates, design-toolkit, map-toolkit)? Editing `.syncpackrc` needs explicit approval either way.
**Answer:** All five other packages, for the `@accelint/core` peer entry only (Decisions 7 and 11). Other `@accelint/*` peers stay
`workspace:*` (Non-Goal). Approval for the `.syncpackrc` and manifest edits is still required before implementation.
3. **Semver level.** Minor (0.4.1 to 0.5.0). Confirm `datasetIdProperty` gaining `| undefined` is acceptable inside one minor, or
   split it.
**Answer:** Confirmed. One minor for `@accelint/dataset`, including `| undefined`. Settled.
4. **`validateDatasetConfig` vs `AnyDataset`.** `serviceVersion` (EM-198) keeps the schema output from being assignable to
   `AnyDataset`. Fix here, or track separately?
**Answer:** Fix here (Decision 10). Decision 4 adds the whole-dataset test; the README return-type claim is corrected (Decision
9).
