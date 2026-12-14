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
import { flexRender, type RowData } from '@tanstack/react-table';
import { type ReactElement, useContext } from 'react';
import { HeaderColumnAction } from './constants/table';
import { TableContext } from './context';
import styles from './styles.module.css';
import type { TableCellProps } from './types';

/**
 * TableCell - Data cell (`<td>`) within a table row.
 *
 * @example
 * ```tsx
 * <TableRow row={row}>
 *   {row.getAllCells().map(cell => (
 *     <TableCell key={cell.id} cell={cell} />
 *   ))}
 * </TableRow>
 * ```
 *
 * @param props - {@link TableCellProps}
 * @param props.children - Custom children content.
 * @param props.ref - Ref to the td element.
 * @param props.className - CSS class for the td element.
 * @param props.cell - TanStack table cell object.
 * @returns The rendered TableCell component.
 */
export function TableCell<T extends RowData>({
  children,
  ref,
  className,
  cell,
  ...rest
}: TableCellProps<T>): ReactElement {
  const { columnSelection, persistNumerals, displayNumerals, variant } =
    useContext(TableContext);
  const isNumeral = cell?.column.id === HeaderColumnAction.NUMERAL;
  const isSelected = cell?.column.id === columnSelection;
  const notPersistNums = isNumeral && !persistNumerals;
  const notDisplayNums = isNumeral && !displayNumerals;

  return (
    <td
      {...rest}
      ref={ref}
      className={clsx(
        styles.cell,
        styles[variant],
        notPersistNums && styles.hideInRow,
        notDisplayNums && styles.hidden,
        className,
      )}
      data-selected={isSelected || null}
      style={{ width: cell?.column.getSize() }}
    >
      {children ||
        (cell && flexRender(cell.column.columnDef.cell, cell.getContext()))}
    </td>
  );
}
