---
"@accelint/geo": patch
---

Remove the `geodesy` runtime dependency. Spherical math and UTM/MGRS conversion now use an internal implementation ported from it, so consumers no longer install `geodesy`.

`toSphericalPoints` now returns this package's own `LatLonSpherical` class. It has the same methods, but it is not an instance of the `geodesy` class, and its `lat`/`lon` setters throw a `TypeError` for blank, non-numeric, or non-finite values.
