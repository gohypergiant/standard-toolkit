---
"@accelint/design-toolkit": patch
---

Tooltip no longer creates a detached overlay container element when no `parentRef` is provided or its element is not mounted, and keeps the same container when the `parentRef` object changes
