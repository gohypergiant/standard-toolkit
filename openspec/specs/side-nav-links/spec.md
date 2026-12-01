---
related: []
last_touched_by: sidenav-items-native-links
last_touched_on: 2026-12-01
---

# side-nav-links Specification

## Purpose

Defines how side-nav destinations behave as native links so operators can open any destination in a separate tab without disturbing the current one, while a plain click keeps in-app navigation.

## Requirements

### Requirement: Destinations are real links
Each side-nav destination in scope (Custom Dashboards, Alerts, Threat Assessments, Sensor Health, Data Explorer, Settings and every child of The Watch, Cortex, Mission Management and Hawkeye) SHALL render as an anchor with an `href` equal to its configured path, in both the open and the collapsed side nav, including children inside a collapsed group popover.

#### Scenario: Leaf item exposes its URL
- **WHEN** the side nav renders Custom Dashboards
- **THEN** it is exposed with role `link` and `href="/dashboard/custom-dashboards"`

#### Scenario: Grouped child in a collapsed side nav
- **WHEN** the user opens a group popover in the collapsed nav
- **THEN** each child is a link with its own `href`

#### Scenario: Group header is not a link
- **WHEN** the side nav renders The Watch or Cortex
- **THEN** the disclosure trigger remains a button with no `href`

### Requirement: Plain left-click keeps current navigation
A primary-button click without modifier keys SHALL prevent the anchor default and run the existing `navigate(path, target)` behaviour, including closing the nav through the trigger when found.

#### Scenario: Left-click from a dashboard view
- **WHEN** the user left-clicks an item with target `_dashboard` while on a dashboard, settings or missions page
- **THEN** the current tab navigates in place with no new tab

#### Scenario: Left-click from COP
- **WHEN** the user left-clicks Settings from COP
- **THEN** the named `_dashboard` window opens or is reused, as today

### Requirement: Modified and middle clicks use the browser
Ctrl, cmd, shift or alt clicks and middle-clicks SHALL NOT call `navigate`, `router.push` or `window.open`; the browser handles them. The context menu SHALL offer the native link entries.

#### Scenario: Middle-click opens a new tab
- **WHEN** the user middle-clicks Alerts
- **THEN** a new tab loads `/dashboard/alerts` and the origin tab URL and state are unchanged

#### Scenario: Right-click offers link actions
- **WHEN** the user right-clicks Data Explorer
- **THEN** the browser context menu offers "Open link in new tab" and "Copy link address"

### Requirement: Link tooltips show while the nav is open
Side-nav links, including grouped children, SHALL show a tooltip with the destination label on hover and keyboard focus in both the open and the collapsed nav.

#### Scenario: Tooltip in the open nav
- **WHEN** the side nav is open and the user hovers or focuses Alerts
- **THEN** a tooltip with the label "Alerts" is shown

#### Scenario: Tooltip on a grouped child
- **WHEN** the user hovers or focuses a child link inside an open group
- **THEN** a tooltip with the child's label is shown

### Requirement: Selected state is exposed
The link matching the current route SHALL expose `aria-current="page"` and show the same visual highlight as today's `isSelected` styling, using the existing `isActive` rule.

#### Scenario: Active route highlighted
- **WHEN** the pathname is `/dashboard/alerts`
- **THEN** the Alerts link has `aria-current="page"` and the highlight style

### Requirement: Keyboard and accessible-name parity
Links SHALL be reachable by keyboard and activate with Enter, keep the same accessible name as today, and SHALL NOT show the external-link arrow icon, which is reserved for external links. Space activation is not required, matching native links.

#### Scenario: Enter activates
- **WHEN** a nav link has focus and the user presses Enter
- **THEN** it navigates as a plain left-click does

### Requirement: Destinations and gating unchanged
Paths, targets, item order and visibility SHALL be unchanged, and existing test ids (for example `nav.link.settings`) SHALL be preserved.

#### Scenario: Settings test id preserved
- **WHEN** a test queries `nav.link.settings`
- **THEN** it finds the Settings nav link

### Requirement: Custom Dashboards opens its default dashboard in a new tab
Opening Custom Dashboards from the nav in a new tab SHALL load `/dashboard/custom-dashboards` without a `?tab=` value, and the page SHALL select the first visible dashboard as it does for a direct URL load. This is existing behavior and is not changed.

#### Scenario: New tab lands on the default dashboard
- **WHEN** the user middle-clicks Custom Dashboards while viewing a non-default dashboard
- **THEN** the new tab shows the first visible dashboard and the origin tab keeps its dashboard

### Requirement: Links add no cross-tab coupling
Adding `href`s SHALL NOT add storage, channel or state sharing between tabs.

#### Scenario: Independent tabs
- **WHEN** two nav destinations are opened in separate tabs and the user interacts in one
- **THEN** the other tab's view state changes only through the app's existing shared-state mechanisms
