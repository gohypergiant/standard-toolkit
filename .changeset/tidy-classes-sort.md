---
'@accelint/design-foundation': patch
'@accelint/design-toolkit': patch
---

Reorder Tailwind classes inside `@apply` in the shipped CSS so custom design-foundation tokens such as `fg-*`, `bg-*` and spacing sort with the built-in utilities. This changes the order of the source text only; the compiled CSS output is unchanged.
