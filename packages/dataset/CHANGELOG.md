# @accelint/dataset

## 0.5.0

### Minor Changes

- 406e1c6: Close gaps between the dataset types and the Zod schema, and widen option names. Breaking changes, with migration notes:
  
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

### Patch Changes

- @accelint/core@0.6.1

## 0.4.1

### Patch Changes

- aebc239: `anyDatasetSchema` and `validateDatasetConfig` now accept `serviceType: 'REST'`. `LayerServiceType` and the `*RESTDataset` types already allowed it, but validation rejected those datasets.
- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.
- Updated dependencies [a4f6724]
- Updated dependencies [aebc239]
  - @accelint/core@0.6.1

## 0.4.0

### Minor Changes

- 564238c: Add additional dataset union types

## 0.3.0

### Minor Changes

- c0dc87d: Add `REST` serive type to datasets

## 0.2.1

### Patch Changes

- Updated dependencies [162895c]
  - @accelint/core@0.6.0

## 0.2.0

### Minor Changes

- 2b8e02d: Add in `backend` and `vendorParam` props to the dataset metadata

## 0.1.2

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.
- Updated dependencies [bb73a1e]
  - @accelint/core@0.5.2

## 0.1.1

### Patch Changes

- cd5bf55: Fixed some validation issues. Made the available fields types more constrained. Added additional unit tests. Updated package readme.
- 34c42a0: Swap bundling to tsdown and auto generate exports entries in package.json.
- Updated dependencies [34c42a0]
  - @accelint/core@0.5.1

## 0.1.0

### Minor Changes

- 8d7e14d: Add the dataset spec, validation and lenses package to the repo
