---
"@accelint/bus": patch
"@accelint/constants": patch
"@accelint/converters": patch
"@accelint/core": patch
"@accelint/dataset": patch
"@accelint/formatters": patch
"@accelint/geo": patch
"@accelint/hotkey-manager": patch
"@accelint/icons": patch
"@accelint/logger": patch
"@accelint/map-toolkit": patch
"@accelint/math": patch
"@accelint/ntds": patch
"@accelint/postcss-tailwind-css-modules": patch
"@accelint/predicates": patch
"@accelint/stream-devtools": patch
"@accelint/stream": patch
"@accelint/temporal": patch
"@accelint/worker": patch
"@accelint/websocket": patch
"@accelint/constellation-tracker": patch
---

Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
