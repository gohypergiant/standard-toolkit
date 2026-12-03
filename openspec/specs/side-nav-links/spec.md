---
related: []
last_touched_by: sidenav-items-native-links
last_touched_on: 2026-12-03
---

# side-nav-links Specification

## Purpose

Defines how `@accelint/design-toolkit` sidenav links render: when the external-link arrow shows, how the current page is marked, and how a `SidenavMenu` holds links.

## Requirements

### Requirement: Arrow marks external links only
`SidenavLink` SHALL show the `ArrowNortheast` icon, in the link and in its tooltip, only when the link is external. A link is external when `target="_blank"` or its `href` resolves to another origin. Internal links SHALL NOT show the arrow. A `hideArrow` prop SHALL hide the arrow on an external link.

#### Scenario: Internal link
- **WHEN** `SidenavLink` renders with `href="/internal"`
- **THEN** no arrow icon is rendered

#### Scenario: New-tab link
- **WHEN** `SidenavLink` renders with `target="_blank"`
- **THEN** the arrow icon is rendered

#### Scenario: Off-origin link
- **WHEN** `SidenavLink` renders with `href="https://example.com/page"`
- **THEN** the arrow icon is rendered

#### Scenario: Arrow hidden on request
- **WHEN** `SidenavLink` renders with an off-origin `href` and `hideArrow`
- **THEN** no arrow icon is rendered

### Requirement: Server and hydration renders agree
The server render and the client hydration render SHALL make the same arrow decision. Both SHALL treat only absolute `http(s)://` and protocol-relative `//` URLs as external. The origin comparison SHALL apply only after hydration.

#### Scenario: Same-origin absolute URL
- **WHEN** a `SidenavLink` with a same-origin absolute `href` is rendered on the server and hydrated
- **THEN** hydration reports no mismatch, and the arrow is removed after hydration

### Requirement: Link tooltips show only when the nav is collapsed
`SidenavLink` SHALL show its `textValue` tooltip on hover and focus only when the sidenav is collapsed, as `SidenavItem` and `SidenavMenu` do. `SidenavMenuLink` SHALL render no tooltip, as `SidenavMenuItem` does, because its label is always visible.

#### Scenario: Tooltip in the collapsed nav
- **WHEN** the sidenav is collapsed and the user hovers a `SidenavLink`
- **THEN** a tooltip with its `textValue` is shown

#### Scenario: No tooltip in the open nav
- **WHEN** the sidenav is open and the user hovers a `SidenavLink`
- **THEN** no tooltip is shown

### Requirement: Current page is styled
`SidenavLink` and `SidenavMenuLink` with `aria-current="page"` SHALL expose `data-current` and use the same highlight as a selected `SidenavItem` or `SidenavMenuItem`.

#### Scenario: Current link
- **WHEN** a `SidenavLink` renders with `aria-current="page"`
- **THEN** it has `aria-current="page"` and `data-current="true"`, and links without it do not

### Requirement: Menus can hold links
`SidenavMenuLink` SHALL render an anchor inside a `SidenavMenu`, in the open disclosure and in the collapsed popover. It SHALL use the `SidenavMenuItem` styles, render no arrow, and activate with Enter. `SidenavMenuItem` SHALL stay a toggle button with unchanged props.

#### Scenario: Link in the collapsed popover
- **WHEN** the sidenav is collapsed and the user opens a menu that contains a `SidenavMenuLink`
- **THEN** the popover shows a link with its `href`

#### Scenario: Enter activates
- **WHEN** a `SidenavMenuLink` has focus and the user presses Enter
- **THEN** its `onPress` handler runs once

## Related Specs
