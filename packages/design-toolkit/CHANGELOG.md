# @accelint/design-toolkit

## 12.4.0

### Minor Changes

- dd4754d: Add four optional `ColorPicker` features and a `useCopyToClipboard` hook. Existing consumers see no change.
  
  - **`isDisabled`** disables the "No color" button, every swatch, the custom color trigger, and an already-open custom popover's area, slider, and fields, so no pointer or keyboard action picks a color or opens the popover. The copy button stays enabled, because copying doesn't change the color.
  - **`onChangeEnd(color)`** fires once at the end of each interaction that changed the color: a "No color" click (`undefined`), a swatch click, the end of a color area or hue slider drag, each keyboard step on the area, slider, or fields, or a custom input field commit. A press that leaves the color unchanged doesn't fire it. `onChange` still fires on every drag move. Use `onChangeEnd` to persist a color once per interaction.
  - **`customPickerInputFormat: 'hex' | 'rgb'`** (default `'rgb'`) selects the custom popover input: one hex field, or the existing R, G, and B fields. Both update live while dragging. `CustomColorPicker` takes the same choice as `inputFormat`, plus `onChangeEnd`.
  - **Copy button.** The custom popover has a "Copy color" button that writes the current color to the clipboard in the current input format (`#RRGGBB` for hex, `rgb(r, g, b)` for RGB). For 2 seconds afterward it shows a check icon, its accessible name is "Copied", and a visually hidden status region announces the copied value (for example, "Copied #1C7E4C"). It shows nothing if the copy fails.
  - **`useCopyToClipboard<Key>()`** returns `{ copiedKey, copy(text, key) }`. It writes with the Clipboard API, falls back to `document.execCommand` where the API is unavailable, and keeps `copiedKey` set for 2 seconds after each successful copy. The fallback keeps focus inside the surrounding popover or dialog, so the overlay stays open. `useCoordinateCopy` now uses it; its options and result are unchanged, and its `registerTimeout` option is no longer used.

### Patch Changes

- 61993b5: Change the CoordinateField message shown when MGRS and UTM are unavailable for a coordinate. It now reads "MGRS and UTM unavailable for this coordinate", because the same message also covers a longitude of exactly +180°, not only latitudes near the poles. The value of the exported `COORDINATE_ERROR_MESSAGES.NOT_AVAILABLE_AT_POLES` constant changes to match (it was "Not available at poles"); the key name is unchanged.
- Updated dependencies [ab15b36]
- Updated dependencies [d46b109]
- Updated dependencies [61993b5]
- Updated dependencies [0039deb]
- Updated dependencies [98e0015]
- Updated dependencies [90b6b1f]
  - @accelint/geo@0.8.2
  - @accelint/converters@1.0.6
  - @accelint/icons@3.3.0
  - @accelint/design-foundation@3.3.1

## 12.3.0

### Minor Changes

- 30e7a94: Adds new ToggleButtonGroup component

### Patch Changes

- 406e1c6: The published `@accelint/core` peer is now a caret range, so a core patch no longer causes an unmet-peer warning.
- Updated dependencies [089f7cb]
- Updated dependencies [406e1c6]
  - @accelint/design-foundation@3.3.0
  - @accelint/bus@4.0.2
  - @accelint/predicates@0.5.5
  - @accelint/converters@1.0.5
  - @accelint/core@0.6.1
  - @accelint/geo@0.8.1
  - @accelint/icons@3.2.1
  - @accelint/logger@1.1.1
  - @accelint/math@0.2.1
  - @accelint/temporal@0.1.7

## 12.2.0

### Minor Changes

- 65c7b8e: Adds a new loading indicator component, ProgressBar with circular and linear variants
- 5eb45dd: Adds a new SaveIndicator component for an active status indicator on an in progress save or action

### Patch Changes

- a35ad24: Reorder Tailwind classes inside `@apply` in the shipped CSS so custom design-foundation tokens such as `fg-*`, `bg-*` and spacing sort with the built-in utilities. This changes the order of the source text only; the compiled CSS output is unchanged.
- Updated dependencies [b6995a3]
- Updated dependencies [a4f6724]
- Updated dependencies [bdbedfe]
- Updated dependencies [aebc239]
- Updated dependencies [a35ad24]
- Updated dependencies [f4771f9]
  - @accelint/icons@3.2.1
  - @accelint/bus@4.0.1
  - @accelint/converters@1.0.4
  - @accelint/core@0.6.1
  - @accelint/geo@0.8.1
  - @accelint/logger@1.1.1
  - @accelint/math@0.2.1
  - @accelint/predicates@0.5.4
  - @accelint/temporal@0.1.7
  - @accelint/design-foundation@3.2.3

## 12.1.0

### Minor Changes

- cc0adeb: Add optional `DrawerLayout` tracks for placement-specific CSS grid reservations.
- 3356b12: Sidenav link updates:
  
  - `SidenavLink` shows its arrow icon only for external links: links with `target="_blank"` or an `href` on another origin. Internal links no longer show the arrow. Use the new `hideArrow` prop to hide it on an external link.
  - `SidenavLink` styles `aria-current="page"` the same as a selected `SidenavItem`.
  - New `SidenavMenuLink` component: a link for use inside `SidenavMenu`, styled like `SidenavMenuItem`. It also styles `aria-current="page"`.

### Patch Changes

- 121a6ac: Tooltip no longer creates a detached overlay container element when no `parentRef` is provided or its element is not mounted, and keeps the same container when the `parentRef` object changes
- Updated dependencies [e232d94]
  - @accelint/icons@3.2.0

## 12.0.0

### Major Changes

- a3fc315: breaking change: updates the classnames prop from a string to an object to allow for targeted style application

### Minor Changes

- d7a921c: Adds a `configOptions` prop to `Table` that accepts any TanStack table option (e.g. `defaultColumn`, `initialState`, `getRowId`, `enableRowSelection`, `onColumnSizingChange`) and spreads it into `useTable`.
  
  - Options the Table sets from its own props (`data`, `columns`, `features`, `state`, `enableSorting`, `manualSorting`, `manualPagination`, and the sorting, selection, pinning, row ordering and pagination change handlers) are applied after `configOptions` and take precedence.
  - Callbacks for slices the Table does not own, such as `onColumnSizingChange`, receive TanStack updaters rather than plain values.
  - `configOptions` is not available when `Table` is used with `children`.

## 11.2.1

### Patch Changes

- ab93ee0: Rebuilt with the Node 24 toolchain and Biome 2.5. No functional changes. Supported Node range unchanged.
- 4d05a1d: - Fix type errors in shipped source surfaced by `tsc -p tsconfig.dist.json` (not caught by `pnpm build`, which does not type-check these packages).
  - `@accelint/design-toolkit`: the `Video` and `FullscreenButton` media-store selectors now accept `Partial<MediaState>`, matching the `useMediaSelector` signature in `media-chrome` 4.17. `BadgeProps.placement` no longer imports `Axis` from `@react-types/overlays` (never a dependency); the union is defined locally and is unchanged. `RadioContext` is now typed `ContextValue<Partial<RadioProps>, HTMLLabelElement>` so `RadioGroup` can provide `labelPosition` defaults without a `value`; providers are unaffected, direct readers of the context see optional fields.
  - `@accelint/map-toolkit`: remove `'projection'` from `LOCKED_MAP_LIBRE_OPTION_KEYS`, since `maplibre-gl` 5.24 no longer exposes it on `MapOptions`. `LockedMapLibreOptionKey` no longer includes `'projection'`; `MapLibreOptions` is unchanged in practice because the omitted key no longer existed. Projection is still driven by camera state via `map.setProjection()`.
- Updated dependencies [663abd1]
- Updated dependencies [ab93ee0]
- Updated dependencies [285fdb6]
  - @accelint/geo@0.8.0
  - @accelint/icons@3.1.0
  - @accelint/temporal@0.1.6
  - @accelint/design-foundation@3.2.2
  - @accelint/converters@1.0.3
  - @accelint/predicates@0.5.3

## 11.2.0
### Minor Changes

- 7f027a6: Add controlled column order to `Table`. `columnOrder`, `defaultColumnOrder`, and `onColumnOrderChange` follow the same convention as sorting, row selection, and row pinning: uncontrolled by default, seedable, and controlled when the value prop is set. The order names your own column ids only; the numeral, selection, and kebab columns stay in place. Column order now follows later `columns` prop changes instead of being fixed at mount, and the header menu's Move Column Left / Right items are disabled at the edges of your columns. `onColumnReorderChange` is deprecated in favor of `onColumnOrderChange`.

## 11.1.0
### Minor Changes

- 0cdf562: Allows users to opt out of row numerals, adds table row hovering, adds table row highlighting on click

### Patch Changes

- 90e549c: Update table docs per new api

## 11.0.0
### Major Changes

- f2631a4: Rename the `ColorPicker` prop `allowNull` to `allowEmptySelection`.
  
  Also fix `ColorPicker` selection state when optional empty-selection and custom-color controls are enabled, align the helper control props/docs with runtime behavior, and normalize `ColorPicker` change callbacks to return `Color` objects or `undefined` when cleared.
- ece7990: Give Table one controlled-state convention: every Table-owned state slice is exposed as `x` / `defaultX` / `onXChange`, uncontrolled by default, controlled when `x` is provided, with change callbacks receiving plain values.
  
  BREAKING CHANGES:
  
  - `rowSelection` is now the controlled value of the selection slice. It was previously read only on mount as an initial value, so later prop changes never reached the table. For uncontrolled usage pass `defaultRowSelection` as the starting selection and the table manages it from there; keep `rowSelection` (paired with `onRowSelectionChange`) to drive selection from your own state. A static `rowSelection` with no callback now renders a frozen selection.
  - `onRowSelectionChange` receives the plain next `RowSelectionState` instead of TanStack's updater-or-value. Wiring a `useState` setter keeps working unchanged; remove any `typeof updater === 'function'` branches, which are now dead code.
  - `onSortChange` receives the plain next `SortingState` in both client-side and `manualSorting` modes, instead of `(columnId, direction)` in `manualSorting` mode only. Read `sort[0]?.id` and `sort[0]?.desc` in place of the old arguments; an empty array means sorting was cleared.
  
  New:
  
  - `defaultRowSelection`: initial row selection for uncontrolled use.
  - `rowPinning` / `defaultRowPinning` / `onRowPinningChange`: the row pinning slice (previously internal) is now controllable; the row kebab Pin / Unpin actions are unchanged.
  - `sort` / `defaultSort`: the sort slice is now controllable. In `manualSorting` mode the sort indicator, the menu items' disabled states, and `aria-sort` now reflect the active sort.
  
  The state value types (`RowSelectionState`, `RowPinningState`, `SortingState`) are not re-exported; import them from the `@tanstack/react-table` peer dependency.

### Minor Changes

- a514e00: feat(table): `variant` density prop (`cozy` | `compact` | `crammed`, default
  `cozy`) applied to header cells, body cells, meta columns, and kebab menus;
  new shared `DensityVariant` type in `lib/types`, aliased by Tree/List/Menu/
  Accordion under their existing names; new `DEFAULT_TABLE_VARIANT` constant.
  Crammed cells clip overflowing content with an ellipsis so long values
  cannot bleed into neighboring cells under a fixed table layout (`fullWidth`).
  No breaking changes.
- 99cc584: Enable coordinate field to take in icon prop

### Patch Changes

- dcaba41: `CoordinateField` now computes its display segments from `@accelint/geo`'s coordinate parts API (`toDdmParts`/`toDmsParts`/`toMgrsParts`/`toUtmParts`) instead of formatting a coordinate to a string and parsing it back apart with regexes. The five private regex parse-back helpers were removed, and `getAllCoordinateFormats` no longer builds a `createCoordinate` object. The public `parseCoordinateStringToSegments`, `convertDDToDisplaySegments`, and `getAllCoordinateFormats` keep their signatures, segment shapes, and ordering.
  
  Two outputs change, both fixes:
  
  - **DDM/DMS carry.** Values within rounding distance of a minute or second boundary now carry into the next unit (`40.99999999°` renders as `41° 0'` instead of the invalid `40° 60'`).
  - **DD precision.** Decimal-degrees segments and the DD full-format string share one renderer: fixed notation, 10 decimal places, trailing zeros trimmed. Float artifacts round away as before, and magnitudes below `1e-6` now display as `0.0000001` rather than `1e-7` (and, with the matching `@accelint/geo` fix, parse back — within the DD parser's 10-decimal limit).
  - **`parseCoordinateStringToSegments` input.** Its patterns are now anchored: the string must be a whole coordinate (surrounding whitespace allowed, surrounding text not). This removes polynomial regex backtracking on pathological input; every coordinate shape it accepted before still parses.
- c573231: Replace the hand-rolled signed-modulo idioms in the Gantt `roundMsToInterval` date utility with `@accelint/math`'s `wrap` primitive (adds `@accelint/math` as a dependency). Output is unchanged for every input, including negative timestamps; this only consolidates the sub-second, interval, and into-day boundary math onto one tested implementation.
- Updated dependencies [747ea86]
- Updated dependencies [dcaba41]
- Updated dependencies [9345871]
- Updated dependencies [c573231]
- Updated dependencies [8f1842a]
  - @accelint/geo@0.7.0
  - @accelint/math@0.2.0
  - @accelint/temporal@0.1.5
  - @accelint/converters@1.0.2
  - @accelint/design-foundation@3.2.1

## 10.1.0
### Minor Changes

- 2a62ec9: Add new Stepper component family for multi-step workflows with the following features:
  
  - **Stepper**: Root context provider for state management
  - **StepperList**: Container for step navigation with horizontal/vertical orientation
  - **StepperStep**: Individual step button with current/visited/disabled states
  - **StepperPanel**: Content panel with conditional rendering (unmounts inactive panels)
  - **StepperBack/StepperNext**: Context-aware navigation buttons with auto-disabled boundaries
  - **useStepperState**: Custom state hook with controlled/uncontrolled modes
  
  Key capabilities:
  - Controlled and uncontrolled state modes (`currentStep`/`defaultStep`)
  - Bidirectional completion tracking (forward marks visited, backward removes visited state)
  - Sequential and direct navigation with disabled step blocking
  - Synchronous validation callback support (`onBeforeStepChange`)
  - ARIA wizard pattern with keyboard navigation and live region announcements
  - Flexible composition with separate list and panel positioning
  - CSS Modules styling with design-foundation tokens and data attributes
  - Key type consistency (string | number) matching Tabs pattern
  
  Exports: `Stepper`, `StepperList`, `StepperStep`, `StepperPanel`, `StepperBack`, `StepperNext`, `useStepperState`

## 10.0.0
### Major Changes

- 49a05f1: Reimplement `FloatingCard` without dockview.
  
  Dragging, resizing, and stacking order are now handled directly by the
  component, so `dockview-react` is no longer a peer dependency and no longer
  needs to be installed.
  
  BREAKING CHANGES:
  
  - The `dockview-react` peer dependency has been removed. Applications that
    installed it only for `FloatingCard` can drop it.
  - `useFloatingCard()` no longer returns `api`. It previously exposed the
    underlying `DockviewApi` instance, which no longer exists.
  - `useFloatingCard()` no longer returns `addRef` or `removeRef`. Registering a
    card is internal wiring between `FloatingCard` and its provider, so it moved
    off the value applications consume. Nothing else called them.
  
  `useFloatingCard()` still returns `cards`, `closeCard`, `togglePinCard`,
  `isPinned`, and `subscribeToPinState`, all unchanged.
  
  Every existing `FloatingCard` and `FloatingCardProvider` prop keeps its
  behavior, so applications that do not read `api` need no code changes.
  
  New:
  
  - `FloatingCardProvider` accepts a `bounds` prop of `'provider'` (default) or
    `'viewport'`, controlling the region cards are confined to while dragging and
    resizing.
  - Custom header actions accept a `label`, which becomes the button's accessible
    name. Action buttons render an icon with no visible text, so without it a
    screen reader announces only "button".
  
  Behavior notes:
  
  - Cards can be resized from any edge or corner. Pinning a card continues to
    freeze dragging and now also freezes resizing.
- f0aa4e9: Upgrade Table to TanStack Table v9 (`@tanstack/react-table` peer dependency is now `^9.0.0`).
  
  BREAKING CHANGES for Table consumers:
  
  - The `@tanstack/react-table` peer dependency must be upgraded to `^9.0.0`.
  - Column definitions are now typed against the Table's feature set. Replace
    `createColumnHelper<TData>()` with the new `createTableColumnHelper<TData>()`
    export, or pass the new `TableFeatures` type as the first generic of TanStack
    types (`ColumnDef<TableFeatures, TData, TValue>`, `CellContext<TableFeatures,
    TData, TValue>`, etc.). The registered feature set is exported as
    `tableFeatures`.
  - The `columns` prop is now `ColumnDef<TableFeatures, T, any>[]` (mirroring
    TanStack's own columns typing) instead of a per-key mapped type; column
    helper output assigns to it directly.
  - `TableBodyProps`, `TableRowProps`, `TableCellProps`, `TableHeaderCellProps`,
    and `TableHeaderProps` now constrain their generic to TanStack's `RowData`
    (`Record<string, any> | Array<any>`).
  - `RowSelectionState` in v9 is `Record<string, true>`; update any
    `Record<string, boolean>` selection state accordingly.
  - Behavior note: TanStack Table v9 renders function `cell`/`header` renderers
    as React components (v8 called them inline). A column definition recreated
    on each render therefore remounts its cells on each render, resetting any
    internal cell state (open menus, focus). Define columns at module scope or
    memoize them with stable dependencies.

### Minor Changes

- f0aa4e9: Table's manual row ordering (Move Up / Move Down) is now implemented as a
  TanStack Table custom feature. New `rowOrderingFeature` export (with
  `RowOrderingState`, `RowOrderingTableState`, `RowOrderingTableOptions`,
  `RowOrderingTableApis`, and `RowOrderingRowApis` types) registers a
  `rowOrdering` state slice, an identity-stable `table.setRowOrdering` state
  setter, and `row.moveUp()` / `row.moveDown()` row APIs.
  
  Fixes: an open row kebab menu no longer closes when the `data` prop updates
  mid-interaction (the move callbacks previously lived in component state, and
  their churn remounted the kebab cells on every data change).
  
  Fixes: moves now interact correctly with pinned rows. Pinned rows render in
  their own region, so moving relative to one had no visible effect; moves now
  skip pinned neighbors, and the new `row.getCanMoveUp()` / `row.getCanMoveDown()`
  APIs (which drive the kebab menu's disabled states) report whether an unpinned
  row exists to move past.
- f0aa4e9: Table now reflects `data` prop changes without a remount (e.g. polling or
  refetching). Previously the data array was copied into internal state on first
  render, so updates were ignored unless consumers forced a remount with a `key`.
  Manual row reordering (Move Up / Move Down) is preserved across data updates;
  rows added after a manual reorder append at the end. The `key` remount pattern
  still works but is no longer necessary.

### Patch Changes

- 4ff8007: Fixes an issue in the Gantt component where ref-based callbacks would prevent subscriptions from firing whenever callback dependencies changed. This addresses observed layout/display bugs when modifying props.

## 9.13.0
### Minor Changes

- df79f57: Enhance Notice and NoticeList to consume metadata in action callbacks

### Patch Changes

- 884b370: - Add space to loading skeleton of flashcard
  - Add space to the TimeField when rendering AM/PM

## 9.12.0
### Minor Changes

- 00ce792: Adds new status options to StatusIndicator component: unknown and pending. Also adds a convenience option for adding a label.

### Patch Changes

- 7af5e73: Remove hover state from disabled outline button
- b6b1064: changes SelectField component to be consistent height with other inputs

## 9.11.3
### Patch Changes

- a76da93: Fix `CoordinateField` in controlled mode wiping all segments during edits. Emptying one segment (or entering an invalid coordinate) emits `onChange(null)`; when the parent echoed that `null` back into the `value` prop, the field re-synced from it and cleared every segment and any just-set validation error. The field now recognizes echoes of its own `onChange` emissions and leaves in-progress edits and validation errors intact.
- 7dd620f: Fix four `NoticeList` bugs:
  
  - "Clear All" no longer throws (`queue.clear` was passed unbound, so `this` was `undefined` and clicking the button raised a TypeError without clearing anything).
  - Per-notice `timeout` and `color` now take precedence over the list-level `defaultTimeout`/`defaultColor`, matching the documented behavior ("defaults for notices without explicit timeout/color"). Previously the list-level values silently overrode every notice.
  - A `NoticeList` without an `id` no longer consumes notices that were explicitly targeted at another list, which previously caused targeted notices to render twice (once in the targeted list and once in every untargeted list).
  - The internal queue subscription is now registered once with proper cleanup. Previously a new subscription was added on every render and never removed, leaking listeners for the life of the page.
- 4b85982: Fix four `Sidenav` visual bugs:
  
  - `Sidenav` headings (`SidenavMenu` titles, the closed-state popover title, `SidenavAvatar` headings, and `SidenavContent` section headings) no longer render forced uppercase — heading content now renders verbatim.
  - The `SidenavLink` external-link arrow (and the `SidenavHeader` collapse chevron) now hide reliably when the sidenav is collapsed. The `__transient` collapsed-state hide previously tied on specificity with `Icon`'s own `display`, leaking icons into the collapsed rail; it is now forced so it applies uniformly to text and icon children.
  - The expanded `SidenavMenu` trigger title now uses `body-s` (12px), matching its own collapsed-state popover title and sibling nav items, instead of the smaller `body-xs` (10px) section-label size it previously inherited.
  - The collapsed rail now honors `--sidenav-width` in push layouts (`DrawerLayout push`), matching overlay mode. Previously `--sidenav-width` only affected overlay mode (via the collapse transform) and push-mode rails were content-driven, so the collapsed width was inconsistent between the two layouts and not themeable in push mode.
- Updated dependencies [a76da93]
  - @accelint/geo@0.6.1

## 9.11.2
### Patch Changes

- e2dce9f: Fix checkbox and switch scroll-into-view behavior. Prevents browser from automatically scrolling when clicking checkboxes or switches by overriding focus() to use preventScroll option.

## 9.11.1

### Patch Changes

- bf5c161: Fix Drawer push layout: closed drawers no longer permanently reserve layout space. Each drawer's grid track collapses when closed and expands only when open, so content is pushed aside only while a drawer is open.
- 27295c8: Fixed layout issue with drawer
- ce8f3b2: Fix ComboBoxField clear button: clicking where the hidden clear button sits now focuses the input and opens the dropdown instead of doing nothing.
- 0e8dbfc: Fixed MGRS coordinates input behavior. Also, enhanced some of the UX with the function

## 9.11.0
### Minor Changes

- 348cc56: Update react-aria-components and simplify dependencies

### Patch Changes

- 3d1cdbd: Small performance improvements to Tree component and additional documentation
- 537f9f7: adjusted floating card header styling so that the title does not interfere with the drag handle
- Updated dependencies [38bc715]
  - @accelint/design-foundation@3.2.0

## 9.10.0
### Minor Changes

- 690fb19: Gantt component implementation feature branch. Makes component available to library consumers.
- 7042d56: Add semantic cascade selection mode to Tree component. When enabled via `selectionCascade` prop on `useTreeState`, selecting a parent node automatically selects all descendants, and parent checkboxes show indeterminate state when partially selected. Includes performance optimizations for large trees and automatic cascade state synchronization after drag-and-drop operations.
- 62c5a63: - Adds new design system animation tokens for duration and easing for consistent animation effects
  - Adds light built-in animation to the following components: Accordion, Button, ComboboxField, Dialog, Drawer, Menu, Notice, Popover, Sidenav, Switch, Tooltip
  - Guidelines and best practices documentation for using animation
- 166bc49: Add floating card pinning feature and new placement props.
  
  - Cards can be pinned to disable dragging via a `'pin'` header action
  - `togglePinCard` and `isPinned` added to the floating card context
  - New `FloatingCardHeaderAction` type supports `'pin'` alongside existing `'divider'` and custom button actions
  - `FloatingCardProvider` accepts `initialPinned` to pre-pin cards at mount time
  - `FloatingCard` accepts `initialPosition` (`{ x, y }`) to set the starting coordinates of the panel
  - `FloatingCard` accepts `initialDimensions` (`{ width, height }`) to set the starting size of the panel (defaults to `300 × 400`)
- 118174a: Adds the Carousel component. Displays a timeline of navigatable items for display in one central viewing area.

### Patch Changes

- Updated dependencies [62c5a63]
  - @accelint/design-foundation@3.1.0

## 9.9.2
### Patch Changes

- 8070d19: Add new icons: Stop, JumpToStart, JumpToEnd, MercatorProjection, Wheel, EllipseTool. Rename TrackHistory > AirTrackHistory and add new TrackHistory icon to match CORE design system Figma.
- Updated dependencies [8070d19]
  - @accelint/icons@3.0.0

## 9.9.1
### Patch Changes

- e7f0e42: Addresses a number of bugs in the Tree component
  - Change the way Tree lines are drawn to be more accurate
  - Fix text color for disabled Tree items
  - Ensure checkbox can be seen on hover
  - Reduce aggressive indentation of children
  - Fix "visibility" button regression
  - Create a more obvious visual signal for dropping between Tree items
  - Enable all drag and drop reordering

## 9.9.0
### Minor Changes

- 6d1c73e: Add label and isRequired prop to color picker component
- 3407a27: Update the color picker values to accept RGBA values
- a3a9650: Fix combobox select and clear issues. Add matched text highlighting to OptionsItemLabel when used inside a ComboBox, controllable via `highlight` prop (defaults to `true`).

### Patch Changes

- e2e4f72: Fix native date/time input icon color for dark mode
- 9a3e62e: Fix color picker outline cutoffs
- f62aaf1: Fix floating card header padding token
- 1e97115: Add tooltip to the coordinate field format menu button
- Updated dependencies [9a25205]
  - @accelint/logger@1.1.0
  - @accelint/converters@2.0.0
  - @accelint/design-foundation@3.0.2
  - @accelint/predicates@0.5.2

## 9.8.0

### Minor Changes
- a70629c: Add labelPosition prop to radio and checkbox components

  `RadioContext` has been split into `RadioGroupContext` and `RadioContext` to match the checkbox pattern. If you were importing `RadioContext` to configure a RadioGroup, update your import to `RadioGroupContext` instead.

- 596c8ea: Summary: Added a new FloatingCard component.
  
  What's included:
  
  FloatingCard component for rendering draggable, resizable floating panels
  FloatingCardProvider that manages the floating card layout engine
  Customizable headers with optional icons and action buttons

### Patch Changes

- 5567348: Update logger implementation to prevent singleton pollution.
- 9f7f039: Fix foreground hover color for 'info' options
- 165cf29: Added missing "sideEffects" entry which was preventing tree shaking.
- Updated dependencies [3153e74]
- Updated dependencies [5567348]
- Updated dependencies [162895c]
- Updated dependencies [165cf29]
  - @accelint/bus@4.0.0
  - @accelint/logger@1.0.1
  - @accelint/core@0.6.0
  - @accelint/design-foundation@3.0.1

## 9.7.0
### Minor Changes

- 774ee92: Tabs (& Tab) components now have two new props:
  - `align` which changes the alignment of content within a tab
  - `flex` which causes the tab to grow up to a maximum dimension of 200px

### Patch Changes

- c2d54b3: Removed support for child content or nesting of Skeleton components
  
  While this is technically a breaking change, it was never intended to be supported by design and was never allowed in the Figma version of the component
- 8f76cc7: Fixes alignment for querybuilder text fields, addresses regression in combobox.
- Updated dependencies [ed09ea6]
  - @accelint/logger@1.0.0

## 9.6.0
### Minor Changes

- d8a0168: Add video player component implemented using media-chrome

### Patch Changes

- 18f8fdc: BREAKING CHANGE: Restructured tokens and utilities to better utilize Tailwind patterns
  
  The vast majority of changes are non-breaking: All of the same utility classes for color, typography and spacing exist and should work without change
  
  However, in order to support the simplification of utilities, the structure of typography tokens had to be inverted. This means that if you were directly referencing a typography CSS var or TS token, the name / pathing has changed. Examples of how to migrate:
  
  `--typography-header-xxl-size` -> `--typography-size-header-xxl`
  `tokens.typography.header.xxl.size` -> `tokens.typography.size.header.xxl`
  
  Additionally, all `classification` and `roe` colors have been structured under the `domain` key
  
  Finally, the `w-content` utility was removed in favor of the existing `w-fit` class from Tailwind
  
  NEW FEATURES: The color and spacing utilities have become more flexible
  
  The color utilities `bg`, `fg`, `icon` & `outline` now support more colors as well as alpha overrides.
  
  - `bg-` can now access `bg-*`, `domain-*`, `primitive-*` colors
  - `fg-` can now access `fg-*`, `domain-*`, `primitive-*` colors
  - `icon-` can now access `fg-*`, `domain-*`, `primitive-*` colors
  - `outline-` can now access `outline-*`, `domain-*`, `primitive-*` colors
  
  And all of these utilities support the Tailwind alpha override pattern, which makes `bg-surface-default/50` possible
  
  The spacing utilities are now able to implement values outside of the labeled scale of `xxs` -> `oversized`. If needed, it is now possible to use `p-10` which would implement padding of `10px`
  
  CAVEAT!
  
  While we strive to enable easier use of our design system, we expect that the use of non-semantic color values and spacing values outside of the labeled scale should only be used during rapid prototyping / experimentation or in extreme edge cases where a style has gone beyond the prescribed design system approach
  
  Please continue to use the semantic tokens and labeled spacing tokens for the overwhelming majority of implementation to avoid stylistic drift
- 50752b2: fixed a style bug where the table header kebab would disappear while open when persistHeaderKebabMenu: false
- Updated dependencies [4fc6b36]
- Updated dependencies [18f8fdc]
- Updated dependencies [58bc0db]
  - @accelint/design-foundation@3.0.0
  - @accelint/geo@0.6.0

## 9.5.0
### Minor Changes

- 77b277d: Add audio and media controls components implemented using media-chrome
- 2101f3b: Added new component - <StatusIndicator />
- b07b967: Added clear button functionality to ComboBoxField component. The clear button appears when the input has a value and allows users to quickly clear the input.
  
  New props:
  - `isClearable` (boolean, default: true) - Controls whether the clear button is shown
  
  The clear button can be triggered by clicking the button or pressing Escape when the input is focused and not empty. The button is automatically hidden in read-only mode and respects the disabled state.
  
  Additionally, the Input component has been optimized to use a shared internal ClearButton component, reducing style overhead.

### Patch Changes

- 1889101: Add `isRequired`` to query selector combinator
- 63d4e06: Fix hydration warning for <Clock /> component.
- a829cc2: Added `select-none` utility to interactable elements to prevent accidental text selection.
- Updated dependencies [77b277d]
  - @accelint/icons@2.2.0

## 9.4.1
### Patch Changes

- aa1b0d6: Adds SearchField for UI Icons story, fixes typo in Icon catalog.
- 5fd10e7: - Allow case-insensitive input for CoordinateField component.
  - Adjust height of CoordinateField for consistency with other input fields

## 9.4.0
### Minor Changes

- a8ce0bc: Refactors existing implementation of DrawerClose event to now emit a new event tied to an ID, to allow for listening to bus for Drawer Open and Close. Previously, the viewstack would be cleared without emitting an event with a given id.

### Patch Changes

- ab729dc: Changed icon imports to use full path
- 075f526: fix: Updates the outline color of text-area-field to correct color and fixes the right padding of the coordinate-field
- 669a261: move some lingering inline utility classes to css modules
- 975f690: chore: expose more drawer / drawer-layout props in their stories; update their docs for any missing props
- f577fef: Fixed issue with Popover where dialogProps is not being passed down to child Dialog component
- c73558a: Fix keyboard event trigger for coordinate field copy popover
- c3f5b00: Update the default variant for toggle buttons from the incorrect `filled` to `flat`. Types exclude `filled` variant from ToggleButtons

## 9.3.0
### Minor Changes

- 0872e9e: Add DeferredCollection component to lazy load large collections when virtualizing.
- eb23d75: Modified tailwind variant definition for readonly. Also added readonly support for the following components: ComboboxField, CoordinateField, DateField, SelectField, TextAreaField, TextField, and TimeField
- 2fb19ee: Adds `elevation-overlay` and `elevation-raised` variants to design-foundation for use with `data-elevation` attribute
  
  Adds `elevation` prop to the ActionBar component with options `flat`, `overlay`, and `raised` to allow configurable shadow styling
- d06b13a: Add composition examples showing how to combine Button with Menu

### Patch Changes

- cf0c6f3: Fix granularity argument in the DateField story
- 606b0ea: Fix the drawer menu 'end' placement styling
- beedb2d: Fix menu separator visibility
- Updated dependencies [45275c4]
- Updated dependencies [eb23d75]
- Updated dependencies [d328b71]
- Updated dependencies [2fb19ee]
  - @accelint/geo@0.5.1
  - @accelint/design-foundation@2.1.0
  - @accelint/logger@0.1.5

## 9.2.0
### Minor Changes

- 7e80a87: Add list component

### Patch Changes

- 9a31d4f: Add a story to highlight inputProps for the TextField component
- 8a013b7: Add a story to demonstrate selection state for options
  - @accelint/design-foundation@2.0.0
  - @accelint/icons@2.1.2

## 9.1.1
### Patch Changes

- 4124007: Added a focus outline style on the <Accordion /> header button.
- 308023f: Increase decimal precision in coordinate field conversion
- 8ab9bfd: Fixed spacing of visual elements (prefix, suffix, clear button) in Input
- Updated dependencies [308023f]
  - @accelint/geo@0.5.0

## 9.1.0
### Minor Changes

- 4199d27: Added the stacked and inline variants to the CoordinateField component. It defaults to the inline variant.
- 1ddcadf: Ensure proper resolution of RAC dependencies for library and consumers.

### Patch Changes

- f99db0b: Fixed an issue with SearchField where the container stretches vertically within a flex parent container

## 9.0.0
### Major Changes

- 6bc3a0b: Remove /styles export. Convert utility class usage in src to css modules.
  
  Breaking Changes:
  * `/styles` export has been removed
    * because all component styles are in css modules and global classes live in design-foundation, there is no longer anything global for the design toolkit to export
  
  Migration Guide:
  * [Visit the v9 migration guide](https://design-toolkit.accelint.io/?path=/docs/upgrade-guides--playground) for detailed information about migration
- 16d23c4: Build with tsdown
  
  Breaking Changes:
  * `/index` has been removed from the end of deep import paths
    * e.g. `import { designTokens } from '@accelint/design-foundation/tokens/index';` is now `import { designTokens } from '@accelint/design-foundation/tokens'`;
  
  Migration Guide:
  * [Visit the v9 migration guide](https://design-toolkit.accelint.io/?path=/docs/upgrade-guides--playground) for detailed information about migration

### Patch Changes

- 4af2d58: Fixed accordion where the trigger disabled cursor was incorrect (pointer -> not-allowed)
- a851031: fix: chip component bug where color prop was not supported by selectableChip
- 471d963: Pin RAC dependencies to exact versions to prevent breaking changes.
- bb73a1e: Ensure dependencies all follow the same semver range across devtk, maptk, and designtk.
- 55ce09a: Fixed accordion where the collapsed disclosure component takes up space
- 2f6d9b3: Add use client directive to dialog trigger
- 77fa9d0: Ensure slider track value css vars are set
- Updated dependencies [16d23c4]
- Updated dependencies [bb73a1e]
  - @accelint/design-foundation@2.0.0
  - @accelint/temporal@0.1.4
  - @accelint/logger@0.1.4
  - @accelint/icons@2.1.2
  - @accelint/core@0.5.2
  - @accelint/bus@3.0.2
  - @accelint/geo@0.4.2

## 8.1.2
### Patch Changes

- 00f3d35: Updates data type for MenuSection to allow for title to be a ReactElement in addition to a string.
- 2281c63: - Added comprehensive test suite (15 tests, 100% coverage) for CSS module hashing logic
  - Added typecheck script to design-toolkit package.json
  - Added separate troubleshooting guide for CSS module issues
  - Added detailed JSDoc documentation for CSS module hashing function
- c1c3fbc: Fix button styles when variant=outline and color=critical or serious
- Updated dependencies [34c42a0]
- Updated dependencies [2281c63]
  - @accelint/temporal@0.1.3
  - @accelint/logger@0.1.3
  - @accelint/icons@2.1.1
  - @accelint/core@0.5.1
  - @accelint/bus@3.0.1
  - @accelint/geo@0.4.1
  - @accelint/design-foundation@1.0.2

## 8.1.1
### Patch Changes

- Updated dependencies [01bdf1e]
  - @accelint/design-foundation@1.0.1

## 8.1.0
### Minor Changes

- 2a7c001: Adds Flashcard, A display component to quickly summarize information at a glance, with multiple options to show data.
- c15d06f: Add features from TanStack Table to Table component: column width, selection change callback.

### Patch Changes

- cfe734a: Fix @accelint/geo UTM parsing and formatting. UTM format will no longer return MGRS format.
- 582dfd9: Add @accelint/logger as a peer dependency to design-toolkit
- Updated dependencies [cfe734a]
  - @accelint/geo@0.4.0

## 8.0.0
### Major Changes

- f3a9fb3: This release contains a number of breaking changes and will require some migration steps. For detailed information about why the changes were made and how to migrate, [consult our v8 migration guide](https://design-toolkit.accelint.io/?path=/docs/upgrade-guides--playground).
  
  Breaking Changes:
  * Removed support for Tailwind Variants in Design Foundation - functions `tv`, `mergeVariants` and `twMerge` are no longer exported
  * Badge & Chip prop `variant` is renamed to `color` to align with Button
  * Popover structure updated – PopoverTrigger is now the root; triggerable elements and popover content must be direct children.
  * `sudo:` custom variant utility removed.
  
  Improvements:
  * Introducing CSS modules as another tool for working with Tailwind
  * Components now use 1–3 core classes instead of large utility sets.
  * State-based styles are applied only when active, reducing DOM noise.
  * Variant syntax updated: use @variant blocks with @apply instead of chained selectors.
  * CSS layer system expanded: `components.l1–l5` for controlled style precedence; use higher layers (l3–l5) or @utilities for overrides.
  * Improved CSS validation – invalid class names now throw errors during compilation.
  * Eliminated CPU-intensive TV/tw-merge resolution; runtime performance improved at scale.
  
  New Features:
  * Added additional custom variants: extend-left/right/top/bottom, push-left/right/top/bottom.
  * Action Bar: added size prop for flexible usage.
  
  Migration Guide:
  * [Visit the v8 migration guide](https://design-toolkit.accelint.io/?path=/docs/upgrade-guides--playground) for detailed information about migration
  * CSS Modules are required – Next.js supports out-of-the-box; other frameworks may need setup.
  * Named group classes (group/*) must not be hashed – use provided generateScopedClassName (Vite) or getLocalIdent (Webpack/Next.js).
  * Use `clsx` exported from the DTK for conditional class composition rather than `tv` at the path `@accelint/design-foundation/lib/utils`
  * When using css modules in your application, avoid composes – external composes bypass Tailwind processing
- 80db585: BREAKING CHANGES:
  Design Toolkit no longer exports `tv`, this is now available from Design Foundation
  
  Created new package @accelint/design-foundation that houses all of the Tailwind tokens, variants, base styles and utilities for easier reuse without having a dependency on the larger Design Toolkit
  
  Updated Map Toolkit Storybook and NextJS demo app styles to import the new Design Foundation

### Minor Changes

- 3f9d14b: Added a Kanban component with a drag-and-drop board for organizing tasks and workflows.
- 3d6a25b: Add prefix and suffix to (text) Input and TextField components.
- e463867: New feature added: Pagination. A lightweight implementation to allow users to navigate pages, with previous and next links.
- b48a3bd: Add CoordinateField component with support for multiple coordinate systems (DD, DDM, DMS, MGRS, UTM).

### Patch Changes

- a5dfc06: Update all fields component to have the correct width
- 874edd5: ## Breaking Change: Structured Clone Constraint
  
  The event bus payload is now constrained to values that are serializable by the [structured clone algorithm](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm). This constraint aligns the TypeScript types with the actual runtime behavior of the `BroadcastChannel` API.
  
  ### What this means
  
  You can no longer pass the following types in event payloads:
  
  - Functions
  - Symbols
  - DOM nodes
  - Prototype chains (class instances lose their methods)
  - Properties with `undefined` values (they're omitted)
  
  ### How to migrate
  
  **❌ Before:**
  
  ```typescript
  bus.emit('user-action', {
    callback: () => console.log('done'), // ❌ Function
    userData: userClass, // ❌ Class instance with methods
    element: document.getElementById('foo'), // ❌ DOM node
  });
  ```
  
  **✅ After:**
  
  ```typescript
  // Option 1: Send only data, handle logic separately
  bus.emit('user-action', {
    actionType: 'complete', // ✅ Primitive
    userData: { id: userClass.id, name: userClass.name }, // ✅ Plain object
    elementId: 'foo', // ✅ Reference by ID
  });
  
  // Option 2: Use event types to trigger behavior
  bus.on('user-action-complete', () => {
    console.log('done'); // Handle callback logic in listener
  });
  ```
  
  ### Supported types
  
  - Primitives (string, number, boolean, null, BigInt)
  - Plain objects and arrays
  - Date, RegExp, Map, Set
  - Typed arrays (Uint8Array, etc.)
  - ArrayBuffer, Blob, File
  
  ### Finding issues
  
  TypeScript will now catch most violations at compile time. Runtime errors from `BroadcastChannel.postMessage()` indicate non-serializable values that slipped through.
- 2470426: Updates the styling of the last child in breadcrumb to match designs
- 4ca8fe5: fixes semantic token discrepancy
  
  plus updates state styles of switch, text-area-field, checkbox, option-item and menu-item
- 67edb84: Fixes an issue where the MenuTrigger and DrawerTrigger components were not being properly exported.
- abc5365: Fix issue where the timer does not start unless hovered for notices.
- Updated dependencies [f3a9fb3]
- Updated dependencies [80db585]
- Updated dependencies [874edd5]
- Updated dependencies [e8535c4]
  - @accelint/design-foundation@1.0.0
  - @accelint/bus@3.0.0

## 7.0.1

### Patch Changes

- 0093e60: Fix issue with use client directive prepend logic not working during build

## 7.0.0

### Major Changes

- 3d71b8d: Refactored the DesignToolkit so that it does not use the dot syntax anymore. As an example, `Drawer.Header` is now `DrawerHeader` and so on. This change is required to avoid RSC throwing `undefined` errors in some cases when rendering.

  This is a breaking change and will require removing the dot notation from components currently in use in your code base.

  This change also updates the import/export paths for the components. If you are not importing from the root `@accelint/design-toolkit` path, then you will need to update your imports as follows:
  - `RootComponent` goes from `@accelint/design-toolkit/root-component` to `@accelint/design-toolkit/components/root-component/index`
  - `RootComponentHeader` goes from `@accelint/design-toolkit/root-component` to `@accelint/design-toolkit/components/root-component/header`

### Minor Changes

- 5b62458: Removed all component composition validation due to it not working with SSR/RSC
- ea4f348: Updating table component to include documentation and also add event handlers to handle server side logic
- cec6fee: Replace lodash with radashi for performance and build size optimization
- 5ce2a0c: Adds new map-related icons to the icon library set

### Patch Changes

- 842e84a: Updates state styles of select
- 0d697fa: Fixed definitions in package files for longhand repository definitions, while disabling the option in syncpack that changed it.
- d10c518: Memoize the overlay container for tooltip to prevent detached node
- face3c9: Replaces style syntax errors in Checkbox and Tree that were preventing correct style application
- d67c471: Audits state styles of switch
- f031f36: Updates radio state styles
- 0d0edc4: Document the custom value implementation for combobox
- ef52380: bump to node 22
- f5a2a9f: Updates color-picker state styles
- 8d81c70: Updates state styles of option items and menu items plus fixes a semantic token discrepancy
- f99f294: Updated syncpack and realigned all packages for dependency versions
- b5061d2: Updates state styles of checkbox
- 935b8e5: Updated the package names in the Constellation configuration file.
- cfd8d43: Update the width of the select field component
- 0c5e77f: State style updates plus propagates disabled state to slider
- 2f1b9c6: address the console errors/warnings during test runs
- 1c2a622: Updates deletable chip and selectable chip state styles
- Updated dependencies [0d697fa]
- Updated dependencies [f99f294]
- Updated dependencies [935b8e5]
- Updated dependencies [525a5a6]
- Updated dependencies [5ce2a0c]
  - @accelint/icons@2.1.0
  - @accelint/temporal@0.1.2
  - @accelint/core@0.5.0
  - @accelint/bus@2.0.0

## 6.0.0

### Major Changes

- 6d131cd: A refactor introducing breaking changes for the Tooltip component. The structure is now a light wrapper around the [Tooltip](https://react-spectrum.adobe.com/react-aria/Tooltip.html) implementation. Tooltip has been replaced with Tooltip.Trigger and Tooltip.Body has been replaced with Tooltip. Reference the [docs](https://gohypergiant.github.io/standard-toolkit/?path=/docs/components-tooltip--playground) for implementation instructions.
- ac5378e: Changed to new naming system for fontsource.

  Breaking change: This will require changing packages downstream according to the [v5 migration blog](https://fontsource.org/docs/getting-started/migrate-v5) on fontsource.

  Example:

  From this:

  ```json
      "@fontsource/roboto-flex": "^5.2.8",
      "@fontsource/roboto-mono": "^5.2.8",
  ```

  To:

  ```json
      "@fontsource-variable/roboto-flex": "^5.2.8",
      "@fontsource-variable/roboto-mono": "^5.2.8",
  ```

### Minor Changes

- 23ad1db: This release introduces a Notice component to display notifications, alerts, and messages. The implementation includes an individual Notice component for single notifications and Notice.List for queue-based notifications. The system supports five color variants (info, advisory, normal, critical, and serious) with customizable action buttons, automatic timeout management, flexible dequeuing options, and portal-based rendering. View the [Notice component in Storybook](https://gohypergiant.github.io/standard-toolkit/?path=/docs/components-notice--playground) for interactive examples and documentation.
- 0baf4b0: This fixes a memory leak in the ViewStack component that affects the Drawer component causing detached elements.
- ade0504: - export ThemeMode type (light or dark)for use in the ThemeProvider
  - apply bg-surface-default and fg-primary-bold tokens to the html element by default
  - move font-primary token from the body element to the html
- eba4ac3: Adds Clock component

### Patch Changes

- 66ac503: Fixes incorrect link to the Github repository
- 3e47dea: Updates state styles of tree
- 57efc27: Updates state styles for tabs
- d625d2b: Apply story patterns: satisfies, story type alias, meta property ordering
- 1e68e16: Updates state styles of combobox
- fb2852d: add missing docblock comments to publicly exported components
- 5643ee1: Fixed buttons min/max widths being incorrectly applied
- 64280a7: - Released `@accelint/constellation-tracker` - A tool that helps maintain catalog-info.yaml files for Constellation integration
  - Ensures all packages include catalog-info.yaml in their published files for better discoverability and integration with Constellation
  - Provides automated tracking and updating of component metadata across the project
  - Enhanced package metadata to support better integration with internal tooling
- 4d96d59: Fixes an issue where the Slider component had a fixed height instead of being sized according to its content.
- 65a0137: Link state style updates
- d726ad5: Accordion/AccordionGroup variant styling has been updated to address a bug that was not displaying correctly.
- Updated dependencies [66ac503]
- Updated dependencies [ccb2d05]
- Updated dependencies [64280a7]
  - @accelint/icons@2.0.4
  - @accelint/bus@1.4.0
  - @accelint/core@0.4.2
  - @accelint/temporal@0.1.1

## 5.2.0

### Minor Changes

- c6881e4: Adds Table component to DesignTK
- fc4d913: Adds Tooltip to Drawer.Menu.Item via textValue prop
- ff7094f: Removes non-functional `isReadOnly` prop from `SelectField`
- 438fd64: - Fixes discrepancies in color tokens to be more closely aligned with Figma.
  - Updates certain color token primitives to reflect changes.
  - Updates styling for the accordion component to reflect new changes in the Button component, specifically in the pressed state.
  - Removes the hover state for disabled icon button/toggle button
- a302ed8: - Update styling and states for Button, IconButton, ToggleButton
  - Removes support for color variant 'info'
  - Removes support for floating and filled variants for ToggleButton
- d5ee78f: Fixes Drawer.Menu overflow
- b4348ac: Refactors header to add opinionated variant
- 4026632: Adds Breadcrumb component
- b4ef537: Adds Divider component
  - Utilizes Divider in Sidenav as a replacement for custom implementation

### Patch Changes

- 87d6eb1: Applies pressed state style to search-field
- 69b9aff: Adds correct cursor styling to menu-items
- f216426: Creates a pressed state for input
- Updated dependencies [b11870c]
- Updated dependencies [6374c68]
  - @accelint/bus@1.3.0

## 5.1.0

### Minor Changes

- 011a70a: Fix missing client-only import for classification banner
  Normalize tailwind-variant usage across components
- 030bfde: Add Sidenav.Menu component
- 9c4c834: Preserve 'use client' directive

### Patch Changes

- 5206880: Linting fixes only.
- Updated dependencies [5206880]
  - @accelint/core@0.4.1

## 5.0.0

### Major Changes

- 7ab50ad: Major theme updates --
  - Adding theme support for light mode
  - Renaming selected design tokens for light mode compatibility
  - Script for token naming migrations
  - Default accent color update from seafoam green to accelint skyfoam blue
  - Shift to using tailwind utility classes for color to better align with token names

### Minor Changes

- 8505551: Add ActionBar component
- 851cf04: Add Sidenav.Avatar component
- 0f49fbd: Implement both button and toggle button providers
- c433ae0: Add sidenav component with header, item, and divider
- aab4161: Add Sidenav.Link component
- 14102a3: Add link component
- a793f6d: Add missing doc blocks and update existing doc blocks to follow standards
- a526c71: adds <Tree> component
- 37fb8af: Refactor the Tabs compononent to meet style standards

### Patch Changes

- d82e2fe: fix: remove extraneous parameters for event bus
- Updated dependencies [55718af]
  - @accelint/bus@1.2.0
  - @accelint/icons@2.0.3

## 4.0.0

### Major Changes

- 9660517: Removes range slider and implements style standards

### Minor Changes

- f03040f: Refactor dialog to meet style standards
- 9d576f8: Update to latest react-aria-components version 1.12.1

### Patch Changes

- 2848d9b: Remove unnecessary global selectors
- 7e56878: Added a utility method to run Tailwind Merge across variants.
- Updated dependencies [e767f7c]
  - @accelint/bus@1.1.0

## 3.0.0

### Major Changes

- 57d61c4: Added docblocks; removed Box component

### Minor Changes

- e06fb14: Consolidate button styles to reduce complexity
- 0d92211: refactor button colors
- d3dcc87: Refactored Drawer to be event driven

### Patch Changes

- 13c065b: Made Menu Section title conditionally rendered
- a7da3db: added labelPosition prop to Switch component
- cd684ca: Fixed Combobox styles
- 0701f3b: Fixed default Input size
- f6d0be1: Switch to using focus visible for most focus states
- ed09b0d: Added back in missing default for color of buttons
- Updated dependencies [cdd91b3]
- Updated dependencies [0457dc6]
  - @accelint/core@0.4.0
  - @accelint/bus@1.0.0

## 2.6.0

### Minor Changes

- a97d386: Update Menu component to accept custom triggers
  Add Hotkey component
- 9ec4cbe: Adds <select> component

### Patch Changes

- 83104ea: Refactored ViewStack to be event driven, allowing for triggers anywhere in the app
- Updated dependencies [83104ea]
- Updated dependencies [83104ea]
  - @accelint/core@0.3.0
  - @accelint/icons@2.0.3
  - @accelint/bus@0.1.2

## 2.5.0

### Minor Changes

- 5404e48: Refactor SearchField to follow styling standards
- 61a55ef: Add drawer

### Patch Changes

- 11a813f: Fix css grid formatting for menu
- 7481c80: Update Options to follow DesignTK styling standards
- a201c50: Updated types and fixtures in query builder to fix build
- de8c60a: remove duplicative type prop from TextField
- 484c14f: Added default text color for filled buttons
- a16fbf3: - Created DetailsList component
  - Created Hero component
  - Created Skeleton component
  - Simplified types
  - Implemented missing tests
  - Updated component structure validation functions to exit early in production
  - Expanded component structure validation functions to handle RACs, functions and Fragments
- c95e5b4: allow children
- Updated dependencies [ca3922a]
  - @accelint/icons@2.0.2

## 2.4.3

### Patch Changes

- 382bbc2: Fixes a build issue caused by an import with trailing character in `components/avatar/index.tsx`.

## 2.4.2

### Patch Changes

- 93b3750: Fixed controlled usage of field input

## 2.4.1

### Patch Changes

- f57cb86: Adds fallback for some css tokens
- 4fa066a: - Converted Input autoSize behavior to an optional prop variant
  - Lowered custom variant selector specificity to reduce friction of overrides
  - Fixed Checkbox styling for state of indeterminate + disabled

## 2.4.0

### Minor Changes

- fe10a47: Adds the <menu> component

### Patch Changes

- 4dd70f2: - Add Input component with automatic resizing
  - Refactor TextField to new style standard and to use new Input
  - Fix Checkbox foreground color
  - Fix outline inset
  - Add typography spacing tokens
- c16b479: Removed plural naming for shadow tokens
- 51422c1: Remove menu icon and menu keyboard exports
- 9421185: Remove Menu.Item.Icon and Menu.Item.Keyboard and cleanup styles
- a502977: Fix accordion icon not flipping
- 34f3d91: - Flattened token folder structure for easier use within DesignTK
  - Added group names to deconflict Tailwind groups
  - Converted size to variant selector
  - Added missing provider
- f9e0cac: Refactored Avatar & Badge to new styling standard

## 2.3.2

### Patch Changes

- ad067b2: - Update DesignTK Checkbox to follow styling standards
  - Remove Checkbox and Radio icons due to not being implementable as-is
- Updated dependencies [ad067b2]
  - @accelint/icons@2.0.1

## 2.3.1

### Patch Changes

- 32b4176: Fixes incorrect pluralization of icons css vars

## 2.3.0

### Minor Changes

- 56e2555: add script to build phase to generate css vars and ts variables for tokens to ensure a single source of truth

### Patch Changes

- 8879858: Refactor component styles to use variant selectors
- 8440a09: Refactored buttons to share styles
- 038f012: Replaced RAC TW plugin with custom variants that merge with CSS pseudo classes making variant selectors agnostic of RAC
- 6bf21ea: Refactored TextArea to be consistent in standards
- 0e0125a: - Refactored Chip to conform to new standards
  - Added Chip context provider
  - Swapped Chip span out for div for consistency
- 0089039: Conditionally render icon containers in OptionsItem
- 61488e3: Refactor Radio to follow styling standards
- b283521: refactor classification banner to use tailwind-variants
- aca19ec: refactor classification badge component to use twv
- 8b0d1eb: - Refactored Label & Switch to be consistent in standards
  - Swapped Label isOptional for isRequired for consistency
  - Added contexts and providers
- c83d321: Simplified Accordion styles based on variant selectors

## 2.2.1

### Patch Changes

- 0fd9e71: Fixes an issue where certain components were not properly marked as client components.

## 2.2.0

### Minor Changes

- 301e690: Add popover component
- 006587b: Set default to primary font

### Patch Changes

- 1f3c039: Ensure complete exports

## 2.1.0

### Minor Changes

- 9a5eff5: Added slider and range slider component
- 3f382f2: Update react-aria-component and associated libraries to latest
- e1ca0ad: added options component

### Patch Changes

- cb2ec56: - Established new styling standard for DesignTK
  - Converted DesignTK Tailwind prefix from ai- to dtk-
  - Made object member casing more flexible and consistent across all packages
  - Upgraded TS types for React to be consistent and fix type conflicts
- 6f4aad2: - Updated Icon to use separated styles
  - Added Icon provider for easy prop spreading to multiple Icons
  - Handled style overrides from parent and locally
  - Added icon size vars to config to globalize mapping

## 2.0.0

### Minor Changes

- 3c9a57a: Added the Tabs component along with its subcomponents
- 283cc55: Add SearchField component
- 3e374a2: Add <QueryBuilder> component
- a0c80d0: added DateField component
- e92adc6: Added the Dialog component.
- 3b9c678: added ColorPicker component to DesTK

### Patch Changes

- 5ee48c2: fixed combobox layout
- 3e374a2: Added the ComboBox component.
- Updated dependencies [6d07b28]
  - @accelint/icons@2.0.0

## 1.0.1

### Patch Changes

- 0c66cab: added virtualizer to combobox component
- 032e278: Added the ComboBox component.

## 1.0.0

### Patch Changes

- 1cab20a: Updated the TextField and TextArea components to also pass props down to the underlying HTML elements.
- Updated dependencies [4974392]
  - @accelint/icons@1.1.0

## 0.0.2

### Patch Changes

- 777e708: Adds the Checkbox and Checkbox.Group components
- cedce42: Added the <Accordion> and <Accordion.Group> components to the design system.
- 0ed1888: Added the TextField component.
- c5fbdbd: Added the <Switch> component.
- 06fc5c9: Added the Radio and Radio.Group components.
- ca58974: Added the initial scaffolding for documentation to the existing components.
- c5186e8: Added the <TextArea> component.
- 636e3dc: Updated dependencies.
- Updated dependencies [0278535]
  - @accelint/icons@2.0.0

## 0.0.1

### Patch Changes

- 4047209: Initial Release
