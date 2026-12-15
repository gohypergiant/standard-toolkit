# @accelint/core

## 0.6.1

### Patch Changes

- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.

## 0.6.0

### Minor Changes

- 162895c: Enabled the creation of stable uuids with the existing `uuid` function.

  The `uuid` function now accepts optional parameters to establish a namespace and path for the creation of stable ids across runtime calls.

  ```typescript
  import { uuid } from "@accelint/core";

  // To create a new uuid, use:
  const dynamicId = uuid();

  // To create a stable static uuid, use:
  const stableId = uuid({ path: ["foo", "bar"] });

  // To create a stable dynamic uuid, use:
  const stableDynamicId = uuid({ path: ["foo", entity.id] }); // Will always result in the same id, if the input is the same

  // To establish a namespace, create a static const or use the `stableId` example to create a uuid
  const namespace = "550e8400-e29b-41d4-a716-446655440000"; // Completely static
  // OR
  const namespace = uuid({ path: ["my", "app"] }); // Created at runtime, but stable

  // These will be equal because all inputs match
  uuid({ path: ["foo", "bar"] }) === uuid({ path: ["foo", "bar"] });

  uuid({ namespace, path: ["foo", "bar"] }) ===
    uuid({ namespace, path: ["foo", "bar"] });

  // These will not be equal, even though their path's match
  uuid({
    namespace: "550e8400-e29b-41d4-a716-446655440000",
    path: ["foo", "bar"],
  });

  uuid({
    namespace: uuid({ path: ["my", "app"] }),
    path: ["foo", "bar"],
  });
  ```

## 0.5.2

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.

## 0.5.1

### Patch Changes

- 34c42a0: Swap bundling to tsdown and auto generate exports entries in package.json.

## 0.5.0

### Minor Changes

- 525a5a6: Open-source the safe-enum package, making it available to consumers as part of the @accelint/core package.

### Patch Changes

- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- f99f294: Updated syncpack and realigned all packages for dependency versions
- 935b8e5: Updated the package names in the Constellation configuration file.

## 0.4.2

### Patch Changes

- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling

## 0.4.1

### Patch Changes

- 5206880: Linting fixes only.

## 0.4.0

### Minor Changes

- cdd91b3: Change `compose` and `pipe` to accept a n-ary function in the last/first position, respectively

## 0.3.0

### Minor Changes

- 83104ea: Added UUID utilities and type for Tagged/Branded string type enforcement

## 0.2.2

### Patch Changes

- ca3922a: added subpath exports for packages

## 0.2.1

### Patch Changes

- f1073bf: Fix a copy paste typo in the reduce call

## 0.2.0

### Minor Changes

- d2ed24c: Clean up some of the functions and flesh out code documentation.
- 50ed3fd: Added a function to create an iterable and added a `range` iterable.

## 0.1.3

### Patch Changes

- f117ea6: Converted build step to use `tsup`.
- d39c5d8: Added explicit file extensions to relative path imports via esbuild plugin for tsup.

## 0.1.2

### Patch Changes

- 2c661d3: Standardized package.json "exports" field

## 0.1.1

### Patch Changes

- 017c16e: Fixed publishing artifacts.

## 0.1.0

### Minor Changes

- eba7ce9: Initial release.
