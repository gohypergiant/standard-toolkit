---
"@accelint/design-toolkit": minor
---

Sidenav link updates:

- `SidenavLink` shows its arrow icon only for external links: links with `target="_blank"` or an `href` on another origin. Internal links no longer show the arrow. Use the new `hideArrow` prop to hide it on an external link.
- `SidenavLink` styles `aria-current="page"` the same as a selected `SidenavItem`.
- New `SidenavMenuLink` component: a link for use inside `SidenavMenu`, styled like `SidenavMenuItem`. It also styles `aria-current="page"`.
