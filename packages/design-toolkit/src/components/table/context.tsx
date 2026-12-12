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

import { type Context, createContext } from 'react';
import { DEFAULT_TABLE_VARIANT } from './constants/table';
import type { TableContextValue } from './types';

/** Context for sharing table configuration across subcomponents */
export const TableContext: Context<TableContextValue> =
  createContext<TableContextValue>({
    moveColumnLeft: () => undefined,
    moveColumnRight: () => undefined,
    setColumnSelection: () => null,
    columnSelection: null,
    persistRowKebabMenu: true,
    persistHeaderKebabMenu: true,
    persistNumerals: true,
    displayNumerals: true,
    enableSorting: true,
    enableColumnReordering: true,
    enableRowActions: true,
    manualSorting: false,
    handleSortChange: () => undefined,
    handleColumnReordering: () => undefined,
    variant: DEFAULT_TABLE_VARIANT,
    hiddenKebabMenuIds: [],
  });
