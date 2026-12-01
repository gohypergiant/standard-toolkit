---
change: sidenav-items-native-links
created_at: "2026-11-23T23:35:03Z"
started_at: "2026-12-01T18:46:43Z"
specs_touched: [side-nav-links]
decisions:
  - id: D1
    choice: Change the toolkit (standard-toolkit) first, then adopt it in jeric2o
    rationale: Arrow, missing selected style and button-only menu items are toolkit gaps; avoids hand-copied styles
    alternatives: [app-local NavLink copying toolkit styles, ship app-local then migrate]
  - id: D2
    choice: Reuse existing navigate() on plain left-click
    rationale: Preserves nav-close, router.push vs window.open rules and _dashboard window reuse
    alternatives: [rely on RouterProvider alone]
  - id: D3
    choice: One shared isModifiedClick rule; middle-click needs no code
    rationale: Matches next/link and react-aria semantics
    alternatives: [next/link]
  - id: D4
    choice: Group headers stay buttons
    rationale: Group path is never read at render and may not match first child
    alternatives: [link headers to group path]
  - id: D5
    choice: Toolkit API - arrow only for external links with hideArrow override, SidenavMenuItem accepts href, .link styles aria-current
    rationale: Arrow on internal links is wrong by default; keeps API small
    alternatives: [explicit prop only, separate SidenavMenuLink]
  - id: D6
    choice: Playback, COP, UtilityRoutes and AppMetadata out of scope
    rationale: Confirmed by requester
    alternatives: []
  - id: D7
    choice: Verify with toolkit tests, jeric2o unit tests and Playwright middle-click
    rationale: Native context menu is not observable headless
    alternatives: [assert menu contents]
  - id: D8
    choice: Link variants (SidenavLink, SidenavMenuItem with href) show tooltips while the nav is open; internal links never show the arrow
    rationale: Requester decision; tooltips are scoped to link variants so existing SidenavItem and SidenavMenu behavior does not change
    alternatives: [keep tooltips disabled when open, change tooltip behavior for all sidenav items]
---
# Design

## Current State

Entry: `apps/jeric2o/src2/features/nav/side-nav/` (`server.tsx` -> `client.tsx`, data in `constants.tsx`). `client.tsx` is `'use client'`; `server.tsx` passes `PRIMARY_ROUTES`, `MISSION_COMMANDER_ROUTES` (no role gating) and `isHiddenWhenClosed` (true in COP, false in dashboard layout).

| Element | Component | DOM today |
|---|---|---|
| COP | `CopRoute` -> `SidenavLink` + `onClick` | `<a href="/">` with arrow icon |
| 7 leaf primaries incl. Playback and Settings | `SidenavItem` + `onPress` | `<button aria-pressed>` |
| The Watch, Cortex, Mission Mgmt, Hawkeye | `SidenavMenu` | disclosure trigger (open) or popover trigger (collapsed), both `<button>` |
| Group children | `SidenavMenuItem` + `onPress` | `<button aria-pressed>` |
| Tools & Training, User Manual, Machine Stats | `SidenavLink target=_blank` | `<a>` |

```mermaid
flowchart TD
  P[onPress on button] --> N[useNavigation.navigate path,target]
  N --> T[click aria-label=side-nav-trigger if found]
  T --> D{isDashboardView and target == _dashboard}
  D -- yes --> R[router.push]
  D -- no --> W[window.open path,target]
```

- `isDashboardView`: pathname starts with `/dashboard`, `/settings` or `/missions`. `_dashboard` is only a window name; nothing reads `window.name`/`opener`.
- Nav-close works in COP (header passes `SIDE_NAV_ARIA_LABEL`) but not in the dashboard layout (trigger has no aria-label). Existing quirk, left alone.
- `CopRoute` already skips `navigate` for meta/ctrl/shift/alt clicks (`isModifiedClick`); a plain click does `preventDefault` + `navigate('/', '_cop')`.
- Toolkit 11.2.0: `SidenavItem`/`SidenavMenuItem` are `ToggleButton`s with no `href`. `SidenavLink` is an anchor but hard-codes a trailing `ArrowNortheast` icon (and tooltip arrow) with no opt-out, and has no `selected` styling (RAC `data-current` is unstyled).
- `RouterProvider navigate={router.push}` wraps the app (`features/providers/index.tsx`). react-aria `Link` skips client navigation for modified clicks and for targets other than `_self`; middle-click fires `auxclick`, not `click`. No `contextmenu`/`auxclick` handler in `src`/`src2` affects the nav.
- Tests: none for the side nav on `development`; e2e relies on `nav.link.settings` opening a new tab from COP.

## Desired End State

- Toolkit (separate repo, delivered first): sidenav link components render internal links without the external arrow, style `aria-current="page"` like `isSelected`, and support grouped-menu children as links.
- jeric2o, after the toolkit release and version bump: in-scope leaves and group children render `<a href={path}>` through those toolkit components; group headers stay buttons. COP, Playback, `UtilityRoutes` and `AppMetadata` are unchanged.
- Left-click: identical to today (preventDefault -> `navigate`). Modified/middle-click: native browser. Right-click: native link menu.
- Selected: `aria-current="page"` plus equivalent highlight; no arrow icon.
- Unchanged: paths, targets, `navigate` logic, nav-close, test ids, `UtilityRoutes`, `AppMetadata`, toolkit version, Dexie schema, query caches.

```mermaid
flowchart TD
  C[click on a href] --> M{modified or non-primary?}
  M -- yes --> B[browser opens tab/window natively]
  M -- no --> PD[preventDefault] --> N[navigate path,target as today]
```

## Performance Implications

- Frame rate: none; no map or Deck.gl code touched.
- Query latency: no new requests. Anchors do not prefetch (react-aria `Link` has no prefetch, unlike next/link), so zero added calls.
- Memory: none measurable (about 20 anchors replace 20 buttons).
- Bundle: under +1 KB gzipped for one small in-feature link component; no new dependency.
- A new tab cold-loads the target route: it pays the normal full-page load, same as today's COP `window.open` path.

## Data Flow Diagrams

No server, data-access, API or database path is added. RSC boundary: `server.tsx` stays a server component; the new link component lives in a `'use client'` file with `client.tsx`. TanStack Query: no keys added, no invalidation. IndexedDB: no schema change, no Dexie version bump. Cross-tab: new tabs join the existing `broadcast-rq` sync as any tab does today; this change adds no new channel.

## Patterns to Follow

- `CopRoute` and its `isModifiedClick` rule in `client.tsx`: reuse it as the single modified-click rule.
- `UtilityRoutes`: `SidenavLink` usage and `rel='noopener noreferrer'` for `_blank`.
- Tests: RTL with `getByRole('link', { name })`, `userEvent`; co-located `__tests__/`; e2e `context.waitForEvent('page')`.

## Patterns to Avoid

- Nesting a `<button>`/`SidenavItem` inside an `<a>` (invalid interactive nesting, double tab stops).
- Calling `window.open` or `router.push` for modified clicks.
- Importing another `src2/features/*` domain; aliased imports; re-export-only files.
- Using toolkit 11.2.0 `SidenavLink` as is: its fixed arrow signals an external link, which contradicts the spec.
- Copying toolkit styles into an app-local link component (the earlier branch approach): the toolkit's CSS-module class names are hashed, so the copy drifts.

## Open Questions

1. Cold-load and multi-tab behavior was not run. Dexie has no blocked-upgrade handler and `broadcast-rq` syncs query upserts across tabs. Verify during implementation that opening nav routes in new tabs behaves like independent page loads, and define "unaffected" (origin URL, drawer state, selection).
2. Custom Dashboards: a nav-opened new tab has no `?tab=`, so it opens the first visible dashboard, as a direct URL load does today. Flag this in the PR as a pre-existing limitation (per the ticket); do not change it.
3. The ticket's "Why We're Doing It" text describes a GeoServer-access study, not this work. It looks pasted from another ticket; correct it there.
4. Assumption to confirm: Mission Management and Hawkeye children stay in scope (the ticket lists them). Role gating and how QA reaches them are out of scope.

## Resolved Decisions

### Decision 1: Change the toolkit first
- Choice: deliver the sidenav link support in `standard-toolkit` (own PR, changeset, release), then adopt it in jeric2o. This jeric2o change is blocked on that release and on approval of the version bump.
- Rationale: the arrow, missing selected style and button-only menu items are toolkit gaps. Fixing them there avoids hand-copied styles, and other consumers benefit.
- Alternatives: app-local `NavLink` copying toolkit styles (earlier branch; drifts, hashed class names); ship app-local now and migrate later (rejected: the ticket can wait).

### Decision 2: Reuse the existing `navigate` on plain click
- Choice: the link `onClick` runs `preventDefault` then `navigate(path, target)` for unmodified primary clicks.
- Rationale: preserves nav-close, `router.push` vs `window.open` rules and `_dashboard` window reuse exactly; no analytics exist to double-fire.
- Alternatives: rely on the react-aria `RouterProvider` alone (drops `target` window semantics; rejected).

### Decision 3: One modified-click rule
- Choice: share `isModifiedClick` in jeric2o; middle-click needs no code because it fires no `click`.
- Rationale: matches next/link and react-aria semantics. `CopRoute` keeps its own copy until its ticket.
- Alternatives: next/link (adds prefetch and different `target` handling).

### Decision 4: Group headers stay buttons
- Choice: disclosure and popover triggers are not links.
- Rationale: group `path` is never read at render and for Mission Management and Hawkeye does not match the first child.
- Alternatives: link headers to the group `path` (rejected).

### Decision 5: Toolkit API shape
- Choice: `SidenavLink` shows the arrow only for external links (`target="_blank"` or off-origin URL), with an explicit `hideArrow` override; `SidenavMenuItem` renders a link when `href` is passed; `.link` styles `aria-current="page"` like `isSelected`.
- Rationale: an arrow on an internal link is wrong by default; one prop-driven component keeps the toolkit API small.
- Alternatives: explicit prop only; a separate `SidenavMenuLink`. Final names are settled in the toolkit PR with its owners.

### Decision 6: Scope
- Choice: Playback, COP, `UtilityRoutes` and `AppMetadata` are out of scope. Independent-tab criterion means each nav route opens in its own tab as a normal page load, and the check is that adding `href`s changes no state sharing.
- Rationale: confirmed by the requester.

### Decision 7: Verification
- Choice: toolkit tests cover `href` rendering, arrow behavior, `aria-current` styling and menu-child links. jeric2o unit tests assert `href`, role, `aria-current` and that modified clicks do not call `navigate`; Playwright asserts middle-click via `context.waitForEvent('page')` with the origin URL unchanged. Native context-menu entries are not observable headless, so check `href` plus a manual check. Visual parity is checked in a browser against the real token path (AGENTS.md).
- Alternatives: assert menu contents (not possible headless).

### Decision 8: Link tooltips while the nav is open, no arrow on internal links
- Choice: `SidenavLink` and `SidenavMenuItem` with `href` keep their tooltip enabled when the nav is open. Internal links never show the arrow; only external links do, with `hideArrow` as an override.
- Rationale: requester decision. Scoped to link variants so `SidenavItem` and `SidenavMenu` behavior does not change. The old `SidenavMenuItem` had no tooltip, so the href variant adds one through an optional `textValue`.
- Alternatives: keep tooltips disabled when open (rejected by requester); change tooltip behavior for every sidenav item (wider than this change).
- Consequence: `SidenavLink` with an internal `href` loses its arrow and now shows a tooltip when open. Call this out in the changeset.
