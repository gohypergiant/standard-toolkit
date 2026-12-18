# @accelint/smeegl

## 0.3.7

### Patch Changes

- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.

## 0.3.6

### Patch Changes

- ab93ee0: Rebuilt with the Node 24 toolchain and Biome 2.5. No functional changes. Supported Node range unchanged.

## 0.3.5

### Patch Changes

- 9996294: Swapped lodash for radashi for performance and build size optimization. Resolves security vulnerability: https://github.com/gohypergiant/standard-toolkit/security/dependabot/130

## 0.3.4

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.

## 0.3.3

### Patch Changes

- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- f99f294: Updated syncpack and realigned all packages for dependency versions
- 935b8e5: Updated the package names in the Constellation configuration file.

## 0.3.2

### Patch Changes

- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling

## 0.3.1

### Patch Changes

- db83f28: added newline to react template

## 0.3.0

### Minor Changes

- 8bc2d53: - Deprecated positional arguments (non-breaking changes)
  - Added support to use a base input folder to search for .svg files (rather than a glob pattern)
  - Added support to export a set of React Components in the output folder

## 0.2.0

### Minor Changes

- Updated tool for creating spritesheets
- Deduplicating file names when folders are used
- Added unit tests for gathering common root path, for handling folder prefixes
- Added option to use CRC32 for index file for spritesheet/sprite names, either as HEX or DEC

## 0.1.0

### Minor Changes

- 0fafa9f: Add new CLI tool for creating spritesheets
