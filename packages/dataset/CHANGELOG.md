# @accelint/dataset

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
