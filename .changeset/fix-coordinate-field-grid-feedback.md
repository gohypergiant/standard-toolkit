---
"@accelint/design-toolkit": patch
---

Change the CoordinateField message shown when MGRS and UTM are unavailable for a coordinate. It now reads "MGRS and UTM unavailable for this coordinate", because the same message also covers a longitude of exactly +180°, not only latitudes near the poles. The value of the exported `COORDINATE_ERROR_MESSAGES.NOT_AVAILABLE_AT_POLES` constant changes to match (it was "Not available at poles"); the key name is unchanged.
