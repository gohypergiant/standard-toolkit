// __private-exports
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

import { clsx } from '@accelint/design-foundation/lib/utils';
import ArrowDown from '@accelint/icons/arrow-down';
import ArrowUp from '@accelint/icons/arrow-up';
import Kebab from '@accelint/icons/kebab';
import { flexRender, type Header, type RowData } from '@tanstack/react-table';
import { type ReactElement, useContext, useState } from 'react';
import { Button } from '../button';
import { Icon } from '../icon';
import { Menu } from '../menu';
import { MenuItem } from '../menu/item';
import { MenuSeparator } from '../menu/separator';
import { MenuTrigger } from '../menu/trigger';
import { HeaderColumnAction, SortDirection } from './constants/table';
import { TableContext } from './context';
import styles from './styles.module.css';
import { getConsumerColumnIds, isMetaColumnId, toMenuVariant } from './utils';
import type { TableFeatures } from './features';
import type { TableHeaderCellProps } from './types';

function HeaderCellMenu<T extends RowData>({
  header,
}: {
  header: Header<TableFeatures, T, unknown>;
}) {
  const {
    enableColumnReordering,
    enableSorting,
    moveColumnLeft,
    moveColumnRight,
    persistHeaderKebabMenu,
    setColumnSelection,
    handleSortChange,
    handleColumnReordering,
    variant,
  } = useContext(TableContext);

  const [hoveredArrow, setHoveredArrow] = useState(false);
  const hideHeaderKebab = !persistHeaderKebabMenu;

  if (
    isMetaColumnId(header.column.id) ||
    !(enableSorting || enableColumnReordering)
  ) {
    return null;
  }

  const sort = header.column.getIsSorted();

  // Meta columns never move, so the edges are the first and last consumer
  // columns rather than TanStack's first and last visible columns.
  const consumerColumnIds = getConsumerColumnIds(header.column.table);
  const isFirstConsumerColumn = consumerColumnIds[0] === header.column.id;
  const isLastConsumerColumn =
    consumerColumnIds[consumerColumnIds.length - 1] === header.column.id;

  return (
    <div className={clsx(hideHeaderKebab && styles.hideInHeader)}>
      <MenuTrigger
        onOpenChange={(isOpen) =>
          setColumnSelection(isOpen ? header.column.id : null)
        }
      >
        <Button
          variant='icon'
          aria-label='Menu'
          onHoverChange={setHoveredArrow}
        >
          <Icon>
            {(!sort || hoveredArrow) && <Kebab />}
            {!hoveredArrow && sort === SortDirection.DESC && <ArrowDown />}
            {!hoveredArrow && sort === SortDirection.ASC && <ArrowUp />}
          </Icon>
        </Button>
        <Menu variant={toMenuVariant(variant)}>
          {enableColumnReordering && (
            <>
              <MenuItem
                onAction={() => {
                  const index = header.column.getIndex();
                  moveColumnLeft(index);
                  handleColumnReordering?.(index);
                }}
                isDisabled={isFirstConsumerColumn}
              >
                Move Column Left
              </MenuItem>
              <MenuItem
                onAction={() => {
                  const index = header.column.getIndex();
                  moveColumnRight(index);
                  handleColumnReordering?.(index);
                }}
                isDisabled={isLastConsumerColumn}
              >
                Move Column Right
              </MenuItem>
            </>
          )}
          {enableColumnReordering && enableSorting && <MenuSeparator />}
          {enableSorting && (
            <>
              <MenuItem
                onAction={() =>
                  handleSortChange?.(header.column.id, SortDirection.ASC)
                }
                isDisabled={sort === SortDirection.ASC}
              >
                Sort Ascending
              </MenuItem>
              <MenuItem
                onAction={() =>
                  handleSortChange?.(header.column.id, SortDirection.DESC)
                }
                isDisabled={sort === SortDirection.DESC}
              >
                Sort Descending
              </MenuItem>
              <MenuItem
                onAction={() => handleSortChange?.(header.column.id, null)}
                isDisabled={!sort}
              >
                Clear Sort
              </MenuItem>
            </>
          )}
        </Menu>
      </MenuTrigger>
    </div>
  );
}

/**
 * TableHeaderCell - Individual header cell (`<th>`) with optional sorting controls.
 *
 * @example
 * ```tsx
 * <TableHeader headerGroups={headerGroups}>
 *   <tr>
 *     {headerGroup.headers.map(header => (
 *       <TableHeaderCell key={header.id} header={header} />
 *     ))}
 *   </tr>
 * </TableHeader>
 * ```
 *
 * @param props - {@link TableHeaderCellProps}
 * @param props.ref - Ref to the th element.
 * @param props.children - Custom children content.
 * @param props.className - CSS class for the th element.
 * @param props.header - TanStack table header object.
 * @param props.hiddenKebabMenuIds - an array of IDs for which the header kebab menu should be hidden.
 * @returns The rendered TableHeaderCell component.
 */
export function TableHeaderCell<T extends RowData>({
  ref,
  children,
  className,
  header,
  hiddenKebabMenuIds,
  ...rest
}: TableHeaderCellProps<T>): ReactElement {
  const { columnSelection, variant, displayNumerals } =
    useContext(TableContext);
  const renderProps = header?.getContext();
  const sortLabel =
    header?.column.getIsSorted() === SortDirection.ASC
      ? 'ascending'
      : header?.column.getIsSorted() === SortDirection.DESC
        ? 'descending'
        : undefined;
  const isNumeral = header?.column.id === HeaderColumnAction.NUMERAL;
  const notDisplayNums = isNumeral && !displayNumerals;

  return (
    <th
      {...rest}
      aria-sort={sortLabel}
      ref={ref}
      style={{ width: header?.getSize() }}
      className={clsx(notDisplayNums && styles.hidden)}
    >
      <div
        className={clsx(
          'group/header-cell',
          styles.headerCell,
          styles[variant],
          className,
        )}
        data-selected={header?.column.id === columnSelection || null}
      >
        {children ||
          (header && (
            <>
              {header.column.id !== HeaderColumnAction.KEBAB &&
                renderProps &&
                flexRender(header.column.columnDef.header, renderProps)}
              {!hiddenKebabMenuIds?.includes(header?.column.id) && (
                <HeaderCellMenu header={header} />
              )}
            </>
          ))}
      </div>
    </th>
  );
}
