---
"@accelint/dataset": minor
---

Close gaps between the dataset types and the Zod schema, and widen option names. Breaking changes, with migration notes:

- **`availableValues[].name` is now `string | number | boolean`** (type and schema together).
  - Before: `name` had to be a string, so numeric or boolean options failed validation. Code that read `name` as a `string` compiled.
  - After: numbers and booleans validate and keep their value (`10` stays `10`, `-0` stays `-0`). Code that assumes `name` is a string needs a narrowing check. `name` is compared to raw values with strict equality, so its kind must match the data. Validation does not check `name` against `type`.
- **`'geometry'` is added to `LayerDatasetFieldTypes`** (now 16 types) and to the schema.
  - Before: `'geometry'` was rejected by `anyDatasetSchema`.
  - After: it validates. An external exhaustive `switch` over `LayerDatasetFieldTypes` must add a `'geometry'` case or it will fail to compile.
- **`datasetIdProperty` returns `keyof T | undefined`**, and `datasetIdProperty` and `datasetGeometryProperty` take a default type argument (`T = Record<string, unknown>`).
  - Before: `datasetIdProperty<T>(dataset)` returned `keyof T` and `T` had no default.
  - After: the result can be `undefined` when the dataset has no id property, so check it before indexing. Calls without a type argument now return `string` keys (before, `T` inferred as `unknown`, so `keyof T` was `never`).
- **The schema output type of `metadata.serviceVersion` is `SemVerVersion`.**
  - Before: it was `string`.
  - After: assigning an arbitrary `string` to the schema output type no longer compiles. Validate the value first, or type it as `SemVerVersion`. Runtime validation (`x.y.z`) is unchanged.
- **The `@accelint/core` peer dependency is now a caret range (`^0.6.1`).**
  - Before: the published peer was pinned to an exact version.
  - After: any compatible `0.6.x` core release satisfies the peer, so a core patch no longer causes an unmet-peer warning.
