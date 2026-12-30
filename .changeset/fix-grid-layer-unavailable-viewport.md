---
"@accelint/map-toolkit": patch
---

Prevent grid renderers from running when viewport bounds cannot be determined. `getViewportBounds` (from `@accelint/map-toolkit/deckgl/grid-layers/shared/viewport-utils`) now returns `Bounds | undefined` instead of always returning `Bounds`, so direct callers need to handle `undefined`.
