# @accelint/temporal

## 0.1.7

### Patch Changes

- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.

## 0.1.6

### Patch Changes

- ab93ee0: Rebuilt with the Node 24 toolchain and Biome 2.5. No functional changes. Supported Node range unchanged.

## 0.1.5

### Patch Changes

- 8f1842a: Fix clock-aligned timer cleanup behavior in `@accelint/temporal`.
  - prevent `setClockInterval` from scheduling another tick when cleanup is called during the callback
  - prevent `setClockTimeout` from firing after cleanup when cancelled before the next-second alignment
  - update `callNextSecond` documentation to reflect its cancel function return value
  - add regression tests covering early cancellation and idempotent cancellation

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

- 6d10669: Initial release of @accelint/temporal package.
