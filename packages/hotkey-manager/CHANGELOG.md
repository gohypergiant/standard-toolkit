# @accelint/hotkey-manager

## 1.0.4

### Patch Changes

- 406e1c6: The published `@accelint/core` peer is now a caret range, so a core patch no longer causes an unmet-peer warning.
- @accelint/core@0.6.1

## 1.0.3

### Patch Changes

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

## 1.0.2

### Patch Changes

- Updated dependencies [162895c]
  - @accelint/core@0.6.0

## 1.0.1

### Patch Changes

- a4b56b7: Updates `unregister-hotkey` to use the renamed `HotkeyManager` type (previously `HotkeyHook`)

## 1.0.0

### Major Changes

- 878bfa6: Refactored the hotkey-manager package to decouple react.

## 0.1.3

### Patch Changes

- 62da9ee: Export additional helper functions

## 0.1.2

### Patch Changes

- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.
- Updated dependencies [bb73a1e]
  - @accelint/core@0.5.2

## 0.1.1

### Patch Changes

- 34c42a0: Swap bundling to tsdown and auto generate exports entries in package.json.

## 0.1.0

### Minor Changes

- c1377a6: Open source the hotkey-manager package as @accelint/hotkey-manager.
