/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

'use client';
import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import Kebab from '@accelint/icons/kebab';
import Pin from '@accelint/icons/pin';
import {
  type ColumnDef,
  type ColumnOrderState,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type RowData,
  type RowPinningState,
  type RowSelectionState,
  type SortingState,
  useTable,
} from '@tanstack/react-table';
import {
  type ReactElement,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useControlledState } from 'react-stately/useControlledState';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { Icon } from '../icon';
import { Menu } from '../menu';
import { MenuItem } from '../menu/item';
import { MenuSeparator } from '../menu/separator';
import { MenuTrigger } from '../menu/trigger';
import { TableBody } from './body';
import { DEFAULT_TABLE_VARIANT, HeaderColumnAction } from './constants/table';
import { TableContext } from './context';
import { tableFeatures } from './features';
import { TableHeader } from './header';
import styles from './styles.module.css';
import { useTableControlledState } from './use-table-controlled-state';
import { getConsumerColumnIds, isMetaColumnId, toMenuVariant } from './utils';
import type { Key } from '@react-types/shared';
import type { TableFeatures } from './features';
import type { RowOrderingState } from './row-ordering-feature';
import type { TableProps } from './types';

// This width is for columns in the table that provide features:
// - Row count
// - Row actions kebab
// - Row selection (checkbox)
// These columns should not need to grow with table width
const META_COLUMN_WIDTH = 32;

// Stable default so an uncontrolled selection slice does not re-seed on
// every render.
const EMPTY_ROW_SELECTION: RowSelectionState = {};

// Stable default so an uncontrolled pinning slice does not re-seed on every
// render.
const EMPTY_ROW_PINNING: RowPinningState = { top: [], bottom: [] };

// Stable default so an uncontrolled sort slice does not re-seed on every
// render.
const EMPTY_SORT: SortingState = [];

// Stable default so an uncontrolled column order slice does not re-seed on
// every render. An empty array means the `columns` definition order.
const EMPTY_COLUMN_ORDER: ColumnOrderState = [];

// Use the index as the row ID if no unique identifier is available
function defaultGetRowId<T extends { id: Key }>(row: T, index: number) {
  return row.id ? row.id.toString() : index.toString();
}

type RowActionsMenuProps<T extends RowData> = {
  row: Row<TableFeatures, T>;
};

function RowActionsMenu<T extends RowData>({ row }: RowActionsMenuProps<T>) {
  const { enableRowActions, persistRowKebabMenu, variant } =
    useContext(TableContext);
  const isPinned = !!row.getIsPinned();
  const hideRowKebab = !persistRowKebabMenu;

  return (
    enableRowActions && (
      <div className={clsx(hideRowKebab && styles.hideInRow)}>
        <MenuTrigger>
          <Button
            variant='icon'
            aria-label={`row ${row.index + 1} actions`}
            onClick={(e) => e.stopPropagation()}
          >
            <Icon>
              <Kebab />
            </Icon>
          </Button>
          <Menu variant={toMenuVariant(variant)}>
            <MenuItem onAction={() => row.pin(isPinned ? false : 'top')}>
              {isPinned ? 'Unpin' : 'Pin'}
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              onAction={() => row.moveUp()}
              isDisabled={!row.getCanMoveUp()}
            >
              Move Up
            </MenuItem>
            <MenuItem
              onAction={() => row.moveDown()}
              isDisabled={!row.getCanMoveDown()}
            >
              Move Down
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </div>
    )
  );
}

/**
 * Table - Configurable data table with sorting, selection, and row actions
 *
 * Supports data-driven mode with TanStack column definitions or static mode with subcomponents.
 *
 * @param props - {@link TableProps}
 * @param props.children - Custom children for static mode.
 * @param props.columns - Column definitions for data-driven mode.
 * @param props.data - Data array for data-driven mode.
 * @param props.showCheckbox - Whether to show selection checkboxes.
 * @param props.rowSelection - Controlled row selection state; without
 * `onRowSelectionChange` the selection stays frozen at this value.
 * @param props.defaultRowSelection - Initial row selection state for uncontrolled use.
 * @param props.rowPinning - Controlled row pinning state; without
 * `onRowPinningChange` the pinning stays frozen at this value.
 * @param props.defaultRowPinning - Initial row pinning state for uncontrolled use.
 * @param props.onRowPinningChange - Callback receiving the plain next row pinning state.
 * @param props.kebabPosition - Position of row action menu.
 * @param props.persistRowKebabMenu - Keep row kebab menu visible.
 * @param props.persistHeaderKebabMenu - Keep header kebab menu visible.
 * @param props.persistNumerals - Keep row numerals visible.
 * @param props.displayNumerals - Remove row numerals entirely.
 * @param props.enableSorting - Enable column sorting.
 * @param props.enableColumnReordering - Enable column reordering.
 * @param props.enableRowActions - Enable row action menu.
 * @param props.manualSorting - Use server-side sorting; rows keep the `data` order.
 * @param props.sort - Controlled sort state; without `onSortChange` the
 * sort stays frozen at this value.
 * @param props.defaultSort - Initial sort state for uncontrolled use.
 * @param props.onSortChange - Callback receiving the plain next
 * `SortingState`, in both client-side and `manualSorting` modes.
 * @param props.onColumnReorderChange - Deprecated; use `onColumnOrderChange`.
 * @param props.columnOrder - Controlled column order (consumer column ids);
 * without `onColumnOrderChange` the order stays frozen at this value.
 * @param props.defaultColumnOrder - Initial column order for uncontrolled use.
 * @param props.onColumnOrderChange - Callback receiving the plain next
 * `ColumnOrderState` of consumer column ids.
 * @param props.onRowSelectionChange - Callback receiving the plain next row selection state.
 * @param props.fullWidth - Whether table uses full width.
 * @param props.pageSize - Rows per page; enables built-in pagination when set.
 * @param props.page - Controlled current page (1-indexed).
 * @param props.defaultPage - Initial page (1-indexed) for uncontrolled use.
 * @param props.onPageChange - Callback receiving the plain next page number.
 * @param props.classNames - Custom CSS class names for table elements.
 * @param props.hiddenKebabMenuIds - Array of column ids for which the row kebab menu should be hidden.
 * @param props.configOptions - Any TanStack table option, spread into `useTable`; options the Table sets from its own props are applied after and win.
 * @returns The rendered Table component.
 *
 * @example
 * ```tsx
 * <Table columns={columns} data={rows} enableSorting showCheckbox />
 * ```
 *
 * @example
 * ```tsx
 * // Controlled sorting: the handler receives the plain next SortingState
 * const [sort, setSort] = useState<SortingState>([]);
 *
 * <Table columns={columns} data={rows} sort={sort} onSortChange={setSort} />;
 * ```
 */
export function Table<T extends { id: Key }>({
  children,
  columns: columnsProp,
  data: dataProp,
  showCheckbox,
  rowSelection: rowSelectionProp,
  defaultRowSelection = EMPTY_ROW_SELECTION,
  rowPinning: rowPinningProp,
  defaultRowPinning = EMPTY_ROW_PINNING,
  onRowPinningChange,
  kebabPosition = 'right',
  persistRowKebabMenu = true,
  persistHeaderKebabMenu = true,
  persistNumerals = false,
  displayNumerals = true,
  enableSorting = true,
  enableColumnReordering = true,
  enableRowActions = true,
  manualSorting = false,
  sort: sortProp,
  defaultSort = EMPTY_SORT,
  onSortChange,
  onColumnReorderChange,
  columnOrder: columnOrderProp,
  defaultColumnOrder = EMPTY_COLUMN_ORDER,
  onColumnOrderChange,
  onRowSelectionChange,
  fullWidth = false,
  variant = DEFAULT_TABLE_VARIANT,
  pageSize,
  hiddenKebabMenuIds = [],
  configOptions,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  classNames,
  ...rest
}: TableProps<T>): ReactElement {
  // Only the manual row order is state (owned by the table's
  // rowOrderingFeature, mirrored here); row content stays owned by the data
  // prop so external updates (polling, refetch) flow through without remount.
  const [rowOrdering, setRowOrdering] = useState<RowOrderingState>([]);

  // Saved row order holds TanStack row ids, so ranking data must resolve ids
  // the same way the table does. Keep a custom getRowId referentially stable
  // (module scope or useCallback); a new function each render recomputes this.
  const getRowId = configOptions?.getRowId ?? defaultGetRowId;

  const data = useMemo(() => {
    const items = dataProp ?? [];

    if (!rowOrdering.length) {
      return items;
    }

    // rowOrdering holds positions, not sort keys: place ranked rows straight
    // into their slot and append the rest in natural order — O(n), no sort
    const rank = new Map<string, number>();
    rowOrdering.forEach((id, index) => {
      rank.set(id, index);
    });

    const slots = new Array<T | undefined>(rowOrdering.length);
    const unranked: T[] = [];

    items.forEach((item, index) => {
      const slot = rank.get(getRowId(item, index));

      // duplicate ids fall through to unranked
      if (slot === undefined || slots[slot] !== undefined) {
        unranked.push(item);
      } else {
        slots[slot] = item;
      }
    });

    const ordered: T[] = [];

    // stale ids (rows no longer in data) leave holes; skip them
    for (const slot of slots) {
      if (slot !== undefined) {
        ordered.push(slot);
      }
    }

    for (const item of unranked) {
      ordered.push(item);
    }

    return ordered;
  }, [dataProp, rowOrdering, getRowId]);

  const [rowSelection, setRowSelection] = useTableControlledState(
    rowSelectionProp,
    defaultRowSelection,
    onRowSelectionChange,
  );
  const [columnSelection, setColumnSelection] = useState<string | null>(null);

  const [rowPinning, setRowPinning] = useTableControlledState(
    rowPinningProp,
    defaultRowPinning,
    onRowPinningChange,
  );

  const [sort, setSort] = useTableControlledState(
    sortProp,
    defaultSort,
    onSortChange,
  );

  const [columnOrder, setColumnOrder] = useTableControlledState(
    columnOrderProp,
    defaultColumnOrder,
    onColumnOrderChange,
  );

  // The public `columnOrder` names consumer columns only, so meta ids in it
  // are dropped. The leading meta columns are listed first here; TanStack
  // appends every unlisted column (unlisted consumer columns, then a
  // right-side kebab) in `columns` definition order, so the meta columns keep
  // their configured positions.
  const tableColumnOrder = useMemo<ColumnOrderState>(
    () => [
      HeaderColumnAction.NUMERAL,
      HeaderColumnAction.SELECTION,
      ...(kebabPosition === 'left' ? [HeaderColumnAction.KEBAB] : []),
      ...columnOrder.filter((id) => !isMetaColumnId(id)),
    ],
    [columnOrder, kebabPosition],
  );

  const [currentPage, setCurrentPage] = useControlledState(
    pageProp,
    defaultPage,
    onPageChange,
  );

  const pagination = useMemo(
    () =>
      pageSize == null ? undefined : { pageIndex: currentPage - 1, pageSize },
    [currentPage, pageSize],
  );

  const handlePaginationChange = useCallback<OnChangeFn<PaginationState>>(
    (updater) => {
      if (pagination == null) {
        return;
      }
      const next =
        typeof updater === 'function' ? updater(pagination) : updater;
      setCurrentPage(next.pageIndex + 1);
    },
    [pagination, setCurrentPage],
  );

  /**
   * actionColumn defines the actions available in the kebab menu for each row.
   * It includes options to move the row up or down in the table. Moves go
   * through the table's rowOrderingFeature APIs, which are identity-stable, so
   * this column def never has to be recreated.
   */
  const actionColumn: ColumnDef<TableFeatures, T, unknown> = useMemo(
    () => ({
      id: 'kebab',
      cell: ({ row }) => <RowActionsMenu row={row} />,
      size: META_COLUMN_WIDTH,
    }),
    [],
  );

  /**
   * columns defines the structure of the table.
   * It includes the action column and optionally a checkbox column.
   * The kebab menu position can be set to 'left' or 'right'.
   * If showCheckbox is true, a checkbox column is added.
   */
  const columns = useMemo<ColumnDef<TableFeatures, T, unknown>[]>(
    () => [
      {
        id: 'numeral',
        cell: ({ row }) =>
          row.getIsPinned() ? (
            <Icon size='small'>
              <Pin />
            </Icon>
          ) : (
            <span data-testid='numeral'>{row.index + 1}</span>
          ),
        size: META_COLUMN_WIDTH,
      },
      ...(showCheckbox
        ? ([
            {
              id: 'selection',
              header: ({ table }) => (
                <Checkbox
                  isSelected={table.getIsAllRowsSelected()}
                  // v9: getIsSomeRowsSelected stays true at full selection
                  isIndeterminate={
                    table.getIsSomeRowsSelected() &&
                    !table.getIsAllRowsSelected()
                  }
                  onChange={table.toggleAllRowsSelected}
                  onClick={(e) => e.stopPropagation()}
                />
              ),
              cell: ({ row }) => (
                <Checkbox
                  isSelected={row.getIsSelected()}
                  isIndeterminate={row.getIsSomeSelected()}
                  // v9 row methods are prototype-shared; keep the receiver
                  onChange={(isSelected) => row.toggleSelected(isSelected)}
                  onClick={(e) => e.stopPropagation()}
                />
              ),
              size: META_COLUMN_WIDTH,
            },
          ] satisfies ColumnDef<TableFeatures, T, unknown>[])
        : []),
      ...(kebabPosition === 'left' ? [actionColumn] : []),
      ...(columnsProp ?? []),
      ...(kebabPosition === 'right' ? [actionColumn] : []),
    ],
    [showCheckbox, columnsProp, kebabPosition, actionColumn],
  );

  // Single write path for both sort modes: the header menu emits at most one
  // column entry; the adapter resolves it and fires onSortChange with the
  // plain SortingState.
  const handleSortChange = useCallback(
    (columnId: string, sortDirection: 'asc' | 'desc' | null) => {
      setSort(
        sortDirection ? [{ id: columnId, desc: sortDirection === 'desc' }] : [],
      );
    },
    [setSort],
  );

  const handleColumnReordering = (index: number) => {
    onColumnReorderChange?.(index);
  };

  const table = useTable({
    // defaults first, then consumer configOptions, then owned values so
    // configOptions can never replace what the Table controls
    enableRowSelection: true,
    enableRowPinning: true,
    ...configOptions,
    getRowId,
    features: tableFeatures,
    data,
    columns,
    enableSorting,
    state: {
      rowSelection,
      rowPinning,
      rowOrdering,
      sorting: sort,
      columnOrder: tableColumnOrder,
      ...(pagination != null && { pagination }),
    },
    manualSorting: manualSorting,
    // no pageSize → paginated row model passes rows through untouched
    manualPagination: pagination == null,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSort,
    onRowPinningChange: setRowPinning,
    onRowOrderingChange: setRowOrdering,
    onPaginationChange: handlePaginationChange,
  });

  const { getHeaderGroups, getTopRows, getCenterRows, getBottomRows } = table;

  // `visibleIndex` is the header's position among all visible columns (what
  // `column.getIndex()` returns); the swap happens among consumer columns
  // only, and the emitted order always lists every consumer column. Plain
  // functions: `table` is a new object every render, so memoizing on it
  // would never hit.
  const moveColumn = (visibleIndex: number, offset: -1 | 1) => {
    const columnId = table.getAllLeafColumns()[visibleIndex]?.id;

    if (columnId === undefined) {
      return;
    }

    const consumerColumnIds = getConsumerColumnIds(table);
    const fromIndex = consumerColumnIds.indexOf(columnId);
    const toIndex = fromIndex + offset;

    if (fromIndex < 0 || toIndex < 0 || toIndex >= consumerColumnIds.length) {
      return;
    }

    [consumerColumnIds[fromIndex], consumerColumnIds[toIndex]] = [
      consumerColumnIds[toIndex] as string,
      consumerColumnIds[fromIndex] as string,
    ];

    setColumnOrder(consumerColumnIds);
  };

  const moveColumnLeft = (visibleIndex: number) => moveColumn(visibleIndex, -1);

  const moveColumnRight = (visibleIndex: number) => moveColumn(visibleIndex, 1);

  const className = clsx(
    styles.table,
    fullWidth && 'w-full table-fixed',
    classNames?.table,
  );

  if (children) {
    return (
      <table {...rest} className={className}>
        {children}
      </table>
    );
  }

  return (
    <TableContext.Provider
      value={{
        persistRowKebabMenu,
        persistHeaderKebabMenu,
        persistNumerals,
        displayNumerals,
        enableSorting,
        enableColumnReordering,
        enableRowActions,
        columnSelection,
        setColumnSelection,
        moveColumnLeft,
        moveColumnRight,
        manualSorting,
        handleSortChange,
        handleColumnReordering,
        variant,
        hiddenKebabMenuIds,
      }}
    >
      <table {...rest} className={className}>
        <TableHeader
          headerGroups={getHeaderGroups()}
          columnSelection={columnSelection}
          classNames={classNames}
          hiddenKebabMenuIds={hiddenKebabMenuIds}
        />
        <TableBody
          rows={[...getTopRows(), ...getCenterRows(), ...getBottomRows()]}
          classNames={classNames}
        />
      </table>
    </TableContext.Provider>
  );
}
