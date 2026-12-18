---
"@accelint/design-foundation": minor
---

Move `vite` (`^7.0.0 || ^8.0.0`) and `webpack` (`^5.103.0`) from `optionalDependencies` to optional peer dependencies. They are only needed for the type imports in `@accelint/design-foundation/lib/vite` and `@accelint/design-foundation/lib/webpack`. Consumers of those entry points must now install the bundler themselves.
