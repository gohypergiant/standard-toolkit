---
"@accelint/typescript-config": minor
---

Add `tsc/dom/library-isolated` and `tsc/no-dom/library-isolated` presets. They extend the matching `library` preset with `isolatedDeclarations: true` and `allowJs: false`; `isolatedDeclarations` does not support `allowJs`.
