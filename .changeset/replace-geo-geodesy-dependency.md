---
"@accelint/geo": patch
---

Remove the `geodesy` runtime dependency. Spherical math and UTM/MGRS conversion now use an internal implementation, so consumers no longer install `geodesy` and get the same 80°S–84°N grid-band behavior as this repository's tests.
