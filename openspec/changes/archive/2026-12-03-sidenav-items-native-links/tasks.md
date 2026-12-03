# Tasks

## 1. SidenavLink

- [x] 1.1 [@accelint/design-toolkit] In `link.tsx` and `types.ts`, show the arrow only for external links and add `hideArrow`. Test: `sidenav.test.tsx` covers an internal link, `target="_blank"`, an off-origin `href` and `hideArrow`.
- [x] 1.2 [@accelint/design-toolkit] Make the arrow decision with `useIsSSR` so the server and hydration renders agree. Test: a same-origin absolute URL rendered with `renderToString` and hydrated reports no recoverable error.
- [x] 1.3 [@accelint/design-toolkit] Keep the `SidenavLink` tooltip disabled while the sidenav is open, as before. Test: hovering a link shows the tooltip when the nav is collapsed and not when it is open.
- [x] 1.4 [@accelint/design-toolkit] In `styles.module.css`, add a `current` variant to `.link`. Test: a link with `aria-current="page"` has `data-current="true"`.

## 2. SidenavMenuLink

- [x] 2.1 [@accelint/design-toolkit] Add `menu-link.tsx` with `SidenavMenuLink` and `SidenavMenuLinkProps` (plain `LinkProps`, no tooltip), using the `.item` styles. Add a `current` variant to the menu and popover `.item` rules. Regenerate the barrel with `pnpm index`. Test: `sidenav.test.tsx` covers the anchor and `href`, Enter activation, `aria-current` and the collapsed popover.

## 3. Docs and release notes

- [x] 3.1 [@accelint/design-toolkit] Update `sidenav.docs.mdx`, the JSDoc and the Default story for `hideArrow`, `aria-current` and `SidenavMenuLink`.
- [x] 3.2 Add a minor changeset that lists each visible behavior change.
- [ ] 3.3 Developer checks in Storybook that `SidenavMenuLink` matches `SidenavMenuItem` in the open menu and in the collapsed popover, and that the current-page highlight matches the selected state.
