# @accelint/icons

## 3.3.0

### Minor Changes

- 98e0015: Add the Submarine icon for subsurface tracks.

## 3.2.1

### Patch Changes

- b6995a3: Runs generated-source tasks through Turbo before package indexing and builds. NTDS and icons now publish normalized generated output. This updates declaration metadata and source maps but does not change export keys.
- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.

## 3.2.0

### Minor Changes

- e232d94: Add seven land defense icons: `AirDefenseArtillery`, `Anchor`, `CommunicationSite`, `GeneralStation`, `MilitaryInstallation`, `Troops` and `Truck`.

## 3.1.0

### Minor Changes

- 285fdb6: Adds land and defense platform icons: aegis-ashore, artillery, comms, convoy, humvee, jltv, m198, m777, mobile-radar, mrap, patriot, sam-launcher, shorad, sm2, sm3, sm6, tbm-launcher, thaad.

### Patch Changes

- ab93ee0: Rebuilt with the Node 24 toolchain and Biome 2.5. No functional changes. Supported Node range unchanged.

## 3.0.0

### Major Changes

- 8070d19: Add new icons: Stop, JumpToStart, JumpToEnd, MercatorProjection, Wheel, EllipseTool. Rename TrackHistory > AirTrackHistory and add new TrackHistory icon to match CORE design system Figma.

## 2.2.0

### Minor Changes

- 77b277d: Add audio and media controls components implemented using media-chrome

## 2.1.2

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.

## 2.1.1

### Patch Changes

- 34c42a0: Swap bundling to tsdown and auto generate exports entries in package.json.

## 2.1.0

### Minor Changes

- 5ce2a0c: Adds new map-related icons to the icon library set

### Patch Changes

- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- f99f294: Updated syncpack and realigned all packages for dependency versions
- 935b8e5: Updated the package names in the Constellation configuration file.

## 2.0.4

### Patch Changes

- 66ac503: Fixes incorrect link to the Github repository
- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling

## 2.0.3

### Patch Changes

- 83104ea: Refactored ViewStack to be event driven, allowing for triggers anywhere in the app

## 2.0.2

### Patch Changes

- ca3922a: added subpath exports for packages

## 2.0.1

### Patch Changes

- ad067b2: - Update DesignTK Checkbox to follow styling standards
  - Remove Checkbox and Radio icons due to not being implementable as-is

## 2.0.0

### Major Changes

- 6d07b28: Update icons to 24x24.

## 1.1.0

### Minor Changes

- 4974392: Add individual export for icons

## 1.0.0

### Major Changes

- 0278535: Adds new baseline icons package with initial icon set
