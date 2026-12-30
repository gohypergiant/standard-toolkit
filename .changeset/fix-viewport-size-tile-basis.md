---
"@accelint/map-toolkit": patch
---

Correct viewport-size dimensions to use the map's 512-pixel Web Mercator tile basis. `ViewportSize` and `getViewportSize` previously assumed 256-pixel tiles, so every reported width and height was double the real value; reported dimensions are now half what they were.
