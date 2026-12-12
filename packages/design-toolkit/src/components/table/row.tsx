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
import { TableCell } from './cell';
import styles from './styles.module.css';
import type { RowData } from '@tanstack/react-table';
import type { MouseEvent, ReactElement } from 'react';
import type { TableRowProps } from './types';

/**
 * TableRow - Table row (`<tr>`) with selection and pinning state.
 *
 * @example
 * ```tsx
 * <TableBody rows={rows}>
 *   {rows.map(row => (
 *     <TableRow key={row.id} row={row}>
 *       {row.getAllCells().map(cell => (
 *         <TableCell key={cell.id} cell={cell} />
 *       ))}
 *     </TableRow>
 *   ))}
 * </TableBody>
 * ```
 *
 * @param props - {@link TableRowProps}
 * @param props.ref - Ref to the tr element.
 * @param props.children - Custom children content.
 * @param props.classNames - Custom CSS class names for table elements.
 * @param props.row - TanStack table row object.
 * @returns The rendered TableRow component.
 */
export function TableRow<T extends RowData>({
  ref,
  children,
  classNames,
  row,
  onClick,
  ...rest
}: TableRowProps<T>): ReactElement {
  const cells = row?.getAllCells();

  const handleRowClick = (event: MouseEvent<HTMLTableRowElement>) => {
    onClick?.(event);

    if (event.defaultPrevented || !row?.id) {
      return;
    }

    row.toggleSelected();
  };

  return (
    <tr
      {...rest}
      ref={ref}
      className={clsx('group/row', styles.row, classNames?.row)}
      data-pinned={row?.getIsPinned() || null}
      data-selected={row?.getIsSelected() || null}
      onClick={handleRowClick}
    >
      {children ||
        cells?.map((cell) => (
          <TableCell key={cell.id} cell={cell} className={classNames?.cell} />
        ))}
    </tr>
  );
}
