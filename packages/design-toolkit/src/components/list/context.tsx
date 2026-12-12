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
import { type Context, createContext, useContext } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { ListItemVariant, ListProps } from './types';

const ListStylesDefaults = {
  variant: 'cozy',
} as const;

/**
 * Context for sharing List variant across component tree.
 */
export const ListContext: Context<
  ContextValue<ListProps<object>, HTMLDivElement>
> = createContext<ContextValue<ListProps<object>, HTMLDivElement>>({
  variant: ListStylesDefaults.variant,
});

/**
 * Hook to get the current list item variant from context.
 * Used internally by ListItemTitle and ListItemDescription for sizing.
 *
 * @returns The current list item variant from context, or 'cozy' as the default.
 *
 * @example
 * ```tsx
 * // Inside a component rendered within <List>
 * const variant = useListItemVariant();
 *
 * return <div className={styles[variant]}>{children}</div>;
 * ```
 */
export const useListItemVariant = (): ListItemVariant => {
  const context = useContext(ListContext);

  if (typeof context === 'object' && context !== null) {
    if ('variant' in context && context.variant) {
      return context.variant;
    }
  }

  return ListStylesDefaults.variant;
};
