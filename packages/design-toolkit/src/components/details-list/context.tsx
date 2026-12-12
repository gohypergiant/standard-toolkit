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
import { type Context, createContext, type ReactElement } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { ProviderProps } from '@/lib/types';
import type { DetailsListProps } from './types';

/**
 * Context for sharing DetailsList props across component tree.
 */
export const DetailsListContext: Context<
  ContextValue<DetailsListProps, HTMLDListElement>
> = createContext<ContextValue<DetailsListProps, HTMLDListElement>>(null);

/**
 * DetailsListProvider - Context provider for setting default DetailsList props.
 *
 * Use this to configure shared alignment and classNames across multiple
 * DetailsList components in your application.
 *
 * @param props - The provider props.
 * @param props.children - Child components that will receive the details list context.
 * @returns The details list context provider wrapping children.
 *
 * @example
 * ```tsx
 * <DetailsListProvider align="left">
 *   <DetailsList>...</DetailsList>
 *   <DetailsList>...</DetailsList>
 * </DetailsListProvider>
 * ```
 */
export function DetailsListProvider({
  children,
  ...props
}: ProviderProps<DetailsListProps>): ReactElement {
  return (
    <DetailsListContext.Provider value={props}>
      {children}
    </DetailsListContext.Provider>
  );
}
