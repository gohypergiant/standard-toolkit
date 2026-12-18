# Baseline notes (task 1.1)

Tree: Storybook 9.1.21, Vite 7.3.8. `pnpm install`: already up to date.

## Builds
- `pnpm --filter=@accelint/design-toolkit build-storybook`: exit 0 (built in ~8.6s).
- `pnpm --filter=@accelint/map-toolkit build-storybook`: exit 0 (built in ~12.8s).

## Warnings (both builds)
- Rollup "annotation cannot interpret" comment warnings from `zod@4.6.7` (regexes.js, util.js) (design-toolkit only; not in map-toolkit).
- "Some chunks are larger than 500 kB after minification" (both).
- design-toolkit logs `Using tsconfig paths for react-docgen`.
- No Vite deprecation warnings.

## Docgen baseline (design-toolkit)
Extracted from `storybook-static/assets/*.js` `__docgenInfo` (props per component), saved in
`docgen-baseline-design-toolkit.json` (339 components).
- Table (34 props): classNames, columnOrder, columns, configOptions, data, defaultColumnOrder, defaultPage, defaultRowPinning, defaultRowSelection, defaultSort, displayNumerals, enableColumnReordering, enableRowActions, enableSorting, fullWidth, hiddenKebabMenuIds, kebabPosition, manualSorting, onColumnOrderChange, onColumnReorderChange, onPageChange, onRowPinningChange, onRowSelectionChange, onSortChange, page, pageSize, persistHeaderKebabMenu, persistNumerals, persistRowKebabMenu, rowPinning, rowSelection, showCheckbox, sort, variant
- Button: docgenInfo present with 0 own props in the baseline (props come from react-aria types filtered by propFilter).
- DatePicker: no `DatePicker` docgen entry found by displayName (only `DateField`, 11 props); compare against that and re-check in the Storybook UI.
- Limitation: this is a static extraction; Controls/Docs UI screenshots were not captured (no browser).

## Group 1 follow-up (Storybook 10.6.11, Vite 7.3.8)
- Both `build-storybook` exit 0. map-toolkit baseline already had many "use client" module-directive warnings; unchanged class of warning.
- design-toolkit docgen: `tsconfigPath: '../tsconfig.dev.json'` was a non-existent path (relative to package parent). Plugin 0.7.0 (pulled by SB10) throws on it where 0.6.1 tolerated it. Now `resolve(import.meta.dirname, '../tsconfig.dist.json')` (dist includes `src`; dev does not include component sources).
- Docgen compare (static extraction): Table (34) and DateField (11) identical; Button 0 -> 10 props, LinkButton 0 -> 9 (baseline had no props for these); 52 of 339 entries differ, mostly 0 -> N; missing in new: CarouselSelect, back, clear, push, reset. 334 vs 339 entries. Review in the UI in group 2.2.

## Group 2 (Storybook 11.0.7, Vite 7.3.8)
- 2.1: bumped to ^11 in both packages; `typescript` is not a required peer of storybook 11 (peers: optional prettier, @types/react), so not added. No preview/manager migrations were needed (no globalTypes, useThemeParameters or sidebar.filters usage). Both `build-storybook` exit 0. `typecheck:dev` still reports pre-existing advisory errors (135 design, 121 map; none in `.storybook/`).
- 2.2 (OPEN, needs approval): SB 11 enables the docgen server by default and ignores `typescript.reactDocgenTypescriptOptions.propFilter`. Docgen output in `storybook-static/services/core/docgen/*.json` (`reactComponentMeta.props`) leaks node_modules props: Button 42 props (32 leaked from `react-aria` / `@react-types/shared`, 10 kept), DateField 34 (23 leaked, 11 kept), Table 34 (0 leaked, matches baseline). Fallback: `features.docgenServer: false` (build then logs that `reactDocgen: 'react-docgen-typescript'` is used). The plugin (`@joshwooding/vite-plugin-react-docgen-typescript` 0.7.0) and `react-docgen-typescript` 2.4.0 already install transitively via `@storybook/react-vite`; whether explicit deps are needed is unverified. main.ts left unchanged.
- 2.3 (OPEN): no browser available; UI items not observed.
