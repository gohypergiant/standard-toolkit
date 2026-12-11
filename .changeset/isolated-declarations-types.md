---
"@accelint/bus": patch
"@accelint/constants": patch
"@accelint/converters": patch
"@accelint/core": patch
"@accelint/dataset": patch
"@accelint/design-foundation": patch
"@accelint/geo": patch
"@accelint/hotkey-manager": patch
"@accelint/icons": patch
"@accelint/logger": patch
"@accelint/math": patch
"@accelint/ntds": patch
"@accelint/postcss-tailwind-css-modules": patch
"@accelint/predicates": patch
"@accelint/smeegl": patch
"@accelint/stream": patch
---

Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.

Most emitted `.d.ts` types are unchanged. These changed:

- `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
- `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
- `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
- `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
- `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.
