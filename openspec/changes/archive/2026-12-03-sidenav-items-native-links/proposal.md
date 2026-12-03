# Proposal

## Why

Apps that use the sidenav for in-app navigation cannot use it well with real links:

- `SidenavLink` always shows the external-link arrow, even for internal links.
- `SidenavLink` has no style for the current page.
- `SidenavMenu` children can only be `SidenavMenuItem` toggle buttons. Users cannot open them in a new tab, middle-click them, or copy their address.

## What Changes

- `SidenavLink` shows the arrow only for external links (`target="_blank"` or an off-origin `href`). A new `hideArrow` prop hides it on an external link.
- The arrow decision is the same on the server and during hydration, so server-rendered apps get no hydration mismatch.
- `SidenavLink` shows its tooltip when the sidenav is open, not only when it is collapsed.
- `SidenavLink` styles `aria-current="page"` like a selected `SidenavItem`.
- New `SidenavMenuLink` component: a link for use inside `SidenavMenu`, styled like `SidenavMenuItem`, with a required `textValue` tooltip and `aria-current="page"` styling.
- No breaking changes. `SidenavMenuItem` and its props are unchanged.

## Capabilities

### New Capabilities
- `side-nav-links`: arrow rules, current-page styling, link tooltips and menu links for the sidenav.

### Modified Capabilities
<!-- None: no existing spec covers the sidenav. -->

## Impact

- Code: `packages/design-toolkit/src/components/sidenav/` (`link.tsx`, new `menu-link.tsx`, `types.ts`, `styles.module.css`), with tests, stories and `sidenav.docs.mdx`.
- Public API: adds `SidenavMenuLink`, `SidenavMenuLinkProps` and the `hideArrow` prop. Minor version bump.
- Visible changes for existing consumers: internal `SidenavLink`s lose the arrow, and `SidenavLink` tooltips show while the sidenav is open.
- Performance: negligible.
