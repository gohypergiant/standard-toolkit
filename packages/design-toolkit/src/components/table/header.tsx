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

import { TableHeaderCell } from './header-cell';
import type { RowData } from '@tanstack/react-table';
import type { ReactElement } from 'react';
import type { TableHeaderProps } from './types';

/**
 * TableHeader - Renders the table header section (`<thead>`).
 *
 * @example
 * ```tsx
 * <Table>
 *   <TableHeader headerGroups={table.getHeaderGroups()} />
 *   <TableBody rows={table.getRowModel().rows} />
 * </Table>
 * ```
 *
 * @param props - {@link TableHeaderProps}
 * @param props.ref - Ref to the thead element.
 * @param props.children - Custom children content.
 * @param props.classNames - CSS class names.
 * @param props.headerGroups - Array of TanStack header groups.
 * @param props.columnSelection - Currently selected column ID.
 * @returns The rendered TableHeader component.
 */
export function TableHeader<T extends RowData>({
  ref,
  children,
  classNames,
  headerGroups,
  columnSelection,
  hiddenKebabMenuIds,
  ...rest
}: TableHeaderProps<T>): ReactElement {
  return (
    <thead {...rest} ref={ref} className={classNames?.header}>
      {children ||
        headerGroups?.map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHeaderCell
                key={header.id}
                header={header}
                hiddenKebabMenuIds={hiddenKebabMenuIds}
              />
            ))}
          </tr>
        ))}
    </thead>
  );
}
