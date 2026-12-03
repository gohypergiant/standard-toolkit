---
change: sidenav-items-native-links
created_at: "2026-11-23T23:35:03Z"
started_at: "2026-12-01T18:46:43Z"
specs_touched: [side-nav-links]
decisions:
  - id: D1
    choice: Infer external links from target and href, with a hideArrow override
    rationale: SidenavLink is used widely; inference keeps existing usage working without a new required prop
    alternatives: [explicit isExternal or showArrow prop]
  - id: D2
    choice: Use useIsSSR so the server and hydration renders use the same syntactic check
    rationale: Reading window.location during render gives the server and client different answers and causes a hydration mismatch; useIsSSR is the pattern Tooltip already uses
    alternatives: [syntactic check only, compute in an effect]
  - id: D3
    choice: Separate SidenavMenuLink component instead of an href mode on SidenavMenuItem
    rationale: Matches the existing SidenavItem / SidenavLink split and keeps SidenavMenuItemProps a plain ToggleButtonProps type
    alternatives: [href-polymorphic SidenavMenuItem]
  - id: D4
    choice: Link tooltips show while the nav is open; SidenavItem and SidenavMenu tooltips are unchanged
    rationale: Links may navigate away or open a new page, so the tooltip is useful even when the label is visible
    alternatives: [keep tooltips disabled when open, change tooltips for all sidenav items]
  - id: D5
    choice: Style aria-current="page" with the same tokens as the selected state
    rationale: React Aria Link sets data-current, so the existing current variant applies without new props
    alternatives: [isSelected prop on links]
---
# Design

## Current State

- `SidenavItem` and `SidenavMenuItem` are `ToggleButton`s. `SidenavLink` is a React Aria `Link`.
- `SidenavLink` always renders a trailing `ArrowNortheast` icon, in the link and in its tooltip.
- `SidenavLink` has no current-page style. React Aria sets `data-current` from `aria-current`, but nothing styles it.
- `SidenavLink` disables its tooltip while the sidenav is open.
- `SidenavMenu` children have no link option.

## Desired End State

- Internal `SidenavLink`s render without the arrow. External links keep it unless `hideArrow` is set.
- `SidenavLink` and `SidenavMenuLink` highlight `aria-current="page"` like the selected state.
- `SidenavMenuLink` renders an anchor in the open disclosure and in the collapsed popover, styled like `SidenavMenuItem`.
- Server-rendered markup matches the hydration render.

## Resolved Decisions

### Decision 1: Infer external links
- Choice: `isExternal` returns true for `target="_blank"` or an `href` whose origin differs from `window.location.origin`. `hideArrow` hides the arrow on an external link.
- Rationale: `SidenavLink` is used widely, so the new behavior must work without changing existing call sites.
- Alternatives: an explicit `isExternal` or `showArrow` prop. Rejected because every existing call site would need a change to keep its arrow.

### Decision 2: Agree between server and hydration
- Choice: `SidenavLink` reads `useIsSSR()`. While it is true, only absolute `http(s)://` and protocol-relative `//` URLs count as external. After hydration, the origin comparison applies.
- Rationale: the server has no `window`. A render-time `window` check gives the client a different answer for same-origin absolute URLs and for `mailto:` links.
- Consequence: a same-origin absolute URL shows the arrow in server markup and loses it after hydration, with no mismatch.

### Decision 3: Separate SidenavMenuLink
- Choice: a new `menu-link.tsx` with `SidenavMenuLink` (Link + tooltip, `.item` styles). `SidenavMenuItem` stays a `ToggleButton`.
- Rationale: matches the `SidenavItem` / `SidenavLink` split. A union `SidenavMenuItemProps` would break consumers that extend or `Omit` the type.

### Decision 4: Link tooltips while open
- Choice: `SidenavLink` and `SidenavMenuLink` tooltips show when the sidenav is open or collapsed. `SidenavItem` and `SidenavMenu` keep showing tooltips only when collapsed.
- Consequence: existing `SidenavLink` consumers see tooltips while the sidenav is open. The changeset calls this out.

### Decision 5: Current-page styling
- Choice: add a `current` variant to `.link` and to the menu `.item` rules, using the same tokens as `selected`.
