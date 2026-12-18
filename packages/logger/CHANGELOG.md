# @accelint/logger

## 1.1.1

### Patch Changes

- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.

## 1.1.0

### Minor Changes

- 9a25205: Change transports behavior to no longer be additive, it now replaces default / implicit stdout transports. By default, the logger writes to a single console transport (pretty-printed in development, structured
  JSON when pretty: false). Now, passing a non-empty transports array replaces the default - only the
  transports you provide are used.

## 1.0.1

### Patch Changes

- 5567348: Update logger implementation to prevent singleton pollution.

## 1.0.0

### Major Changes

- ed09ea6: 1. Added in https://loglayer.dev/log-level-managers/one-way.html to facilitate unique child logger levels 2. Updated tests to verify a few assertions we had with regards to getLogger() singleton pattern (and more) 3. Updated documentation to showcase some additional patterns 4. Updated all dependencies to latest 5. Added support for Groups feature https://loglayer.dev/logging-api/groups.html 6. Swap to structured logger when in production mode 7. Remove type export `LOG_LEVEL` (breaking change), this was just a re-export from `loglayer` and was technically a TS enum which we try and avoid. Since we already export each individual log level as a const this felt a little redundant.

## 0.1.5

### Patch Changes

- d328b71: Moved definitions from JERIC2O to here for additional usability and added additional exports.
  Updated related packages as well.

## 0.1.4

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.

## 0.1.3

### Patch Changes

- 34c42a0: Swap bundling to tsdown and auto generate exports entries in package.json.

## 0.1.2

### Patch Changes

- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- f99f294: Updated syncpack and realigned all packages for dependency versions
- 935b8e5: Updated the package names in the Constellation configuration file.

## 0.1.1

### Patch Changes

- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling

## 0.1.0

### Minor Changes

- af51513: Package release.
