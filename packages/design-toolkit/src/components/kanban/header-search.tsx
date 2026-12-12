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

import { SearchField } from '../search-field';
import type { ReactElement } from 'react';
import type { KanbanSearchProps } from './types';

/**
 * KanbanHeaderSearch - Search field for filtering cards
 *
 * @param props - {@link KanbanSearchProps}
 * @param props.classNames - CSS class names for the search field.
 * @returns The rendered KanbanHeaderSearch component.
 *
 * @example
 * ```tsx
 * <KanbanHeaderActions>
 *   <KanbanHeaderSearch
 *     onInput={(e) => setSearchTerm(e.currentTarget.value)}
 *     inputProps={{ placeholder: 'Search' }}
 *   />
 * </KanbanHeaderActions>
 * ```
 */
export function KanbanHeaderSearch({
  classNames,
  ...rest
}: KanbanSearchProps): ReactElement {
  return (
    <SearchField
      {...rest}
      variant='outline'
      classNames={classNames}
      aria-label='Search'
    />
  );
}
