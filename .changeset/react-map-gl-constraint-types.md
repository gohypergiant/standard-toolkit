---
"@accelint/map-toolkit": patch
---

Fixes a `BaseMap` type error when building against react-map-gl 8.1.3 or later, which types `minZoom`, `maxZoom`, `minPitch`, `maxPitch`, and `maxBounds` more narrowly than MapLibre's `MapOptions`. `mapLibreOptions` accepts the same values as before.
