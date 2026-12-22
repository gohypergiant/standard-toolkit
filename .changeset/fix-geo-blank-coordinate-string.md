---
"@accelint/geo": patch
---

Fix latitude and longitude normalization so blank or whitespace-only strings throw a `TypeError` instead of silently becoming coordinate `0`, matching the non-throwing parsers, which return `NaN` for them.
