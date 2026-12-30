---
"@accelint/design-toolkit": patch
---

Fix `NoticeList` raising unhandled `InvalidStateError` and `AbortError` rejections when the browser skips a view transition, such as when notices arrive while the tab is hidden or in quick succession. Notices still animate when the document is visible.
