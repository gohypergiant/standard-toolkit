---
"@accelint/geo": patch
---

Fix coordinate validity so strings with a hemisphere letter on only one coordinate, DDM/DMS values that exceed an axis range after conversion, and degrees-only DDM values that would yield `NaN` return invalid results.
