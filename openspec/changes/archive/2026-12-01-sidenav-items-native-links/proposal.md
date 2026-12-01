# Proposal

## Why

Most side-nav destinations render as `<button>` (toolkit `SidenavItem` / `SidenavMenuItem`, both `ToggleButton`) and navigate through `onPress` -> `navigate()` -> `router.push` or `window.open`. Users cannot right-click for "Open link in new tab" or "Copy link address", and middle-click does nothing. Only COP and the utility links are real anchors today. Operators who keep several dashboard views open in separate tabs need to open a destination without leaving or disturbing the current tab.

## What Changes

- **Toolkit first.** Extend `@accelint/design-toolkit` (repo `standard-toolkit`, `components/sidenav/`) so sidenav links work for in-app navigation: no external-link arrow on internal links, a selected style driven by `aria-current="page"`, and link support for grouped menu children (`SidenavMenuItem` `href`, or an equivalent menu link). The toolkit change is its own PR, changeset and release in `standard-toolkit`. This jeric2o change is blocked until that release exists.
- Then, in jeric2o, render nav destinations as real `<a href>` elements using the released toolkit components, so right-click, middle-click, ctrl/cmd-click and shift-click use native browser behaviour. Scope: Custom Dashboards, Alerts, Threat Assessments, Sensor Health, Data Explorer and Settings, plus every child of The Watch, Cortex, Mission Management and Hawkeye. Playback is out of scope (confirmed).
- A plain left-click keeps today's behaviour: `navigate(path, target)` with `preventDefault`, nav-close via the trigger click, and the selected highlight.
- Modified clicks and middle-click fall through to the browser, using the same `isModifiedClick` rule `CopRoute` already uses.
- Selected state is exposed as `aria-current="page"` and styled to match today's highlight.
- Group headers (disclosure triggers) stay buttons; they have no destination.
- Open and collapsed side-nav states both render links, including children inside the collapsed popover.
- Paths, targets, ordering and gating of nav items are unchanged.
- No **BREAKING** changes to `@cbc2/*` exports. `NavItem` data shape stays as is.

Out of scope: COP (`CopRoute`, separate ticket), `UtilityRoutes` and `AppMetadata` (already anchors), fixing the dashboard-layout nav-close lookup, correcting mislabelled or mismatched nav paths (e.g. Hawkeye "Comms"), and any change to cross-tab sync (`broadcast-rq`, Dexie, `storage` events).

## Capabilities

### New Capabilities
- `side-nav-links`: nav destinations are native links that keep in-app left-click navigation, defer modified and middle clicks to the browser, expose selected state via `aria-current`, and stay keyboard and screen-reader accessible. No spec covers the side nav today.

### Modified Capabilities
<!-- None: no existing spec covers the side nav. -->

## Impact

- Code: `apps/jeric2o/src2/features/nav/side-nav/client.tsx` (`PrimaryRoutes`, `useNavigation`) and tests. `CopRoute` is not changed. No local link component and no import across `src2/features/*` domains. Toolkit code: `packages/design-toolkit/src/components/sidenav/` (`link.tsx`, `menu-item.tsx`, `types.ts`, `styles.module.css`, tests, stories, docs) in `standard-toolkit`.
- Tests: new unit tests for side-nav links (none exist on `development`). The e2e flow using `nav.link.settings` (COP -> new tab via `context.waitForEvent('page')`) must keep passing; the test id must be preserved.
- Dependencies: bump `@accelint/design-toolkit` from 11.2.0 to the release containing the toolkit change. Needs approval per AGENTS.md (dependency upgrade). Cross-repo: separate PR, changeset and release in `standard-toolkit` (CODEOWNERS: brandonjpierce, belsrc, shadyendless; no stated release cadence).
- Dexie / IndexedDB: no schema change. TanStack Query: no change.
- Security: new in-app anchors are same-origin; named targets get `rel="noopener noreferrer"` only if opened with `_blank`. No authn/authz change. Flag for light review of `target` handling.
- Performance: negligible (anchors instead of buttons; no new requests, no bundle growth beyond a small component).
- Link 16 (MIL-STD-6016): N/A.
- Errors and loading: unchanged; navigation failures behave as today.
- Overlap: the branch `ABMSCBCDEV-63736_DashboardTabNavigation` (commit `9b690ce704`) holds a similar `sidenav-native-links` change with an app-local `NavLink` that copies toolkit styles. This change supersedes that approach: once the toolkit ships, the local styling copy is not needed. Reuse its tests and spec scenarios. The empty `cop-route-native-link` change on `development` is separate (COP ticket).
