# @accelint/vitest-config

## 0.2.0

### Minor Changes

- 089f7cb: Upgrade `@vitejs/plugin-react` to 6 and replace `vite-tsconfig-paths` with Vite 8's built-in `resolve.tsconfigPaths`. Consumers must use Vite 8.
- 669f68f: Upgrade to Vitest 5 and `@vitest/coverage-istanbul` 5. Consumers must use Node 22.12+ and Vite 6.4+.

## 0.1.6

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.

## 0.1.5

### Patch Changes

- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- f99f294: Updated syncpack and realigned all packages for dependency versions
- 935b8e5: Updated the package names in the Constellation configuration file.

## 0.1.4

### Patch Changes

- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling

## 0.1.3

### Patch Changes

- b9a2d0b: Disabled watch mode by default.

## 0.1.2

### Patch Changes

- 2c661d3: Standardized package.json "exports" field

## 0.1.1

### Patch Changes

- 017c16e: Fixed publishing artifacts.

## 0.1.0

### Minor Changes

- eba7ce9: Initial release.
