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

import type { ProviderProps } from '@/lib/types';
import 'client-only';
import { type Context, createContext, type ReactElement } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { SelectFieldProps } from './types';

/** Context for SelectField component */
export const SelectFieldContext: Context<
  ContextValue<SelectFieldProps, HTMLDivElement>
> = createContext<ContextValue<SelectFieldProps, HTMLDivElement>>(null);

/**
 * Provider for setting default props across multiple SelectField components
 *
 * @param props - Provider props including children and default SelectFieldProps.
 * @returns The provider component wrapping children with context.
 *
 * @example
 * ```tsx
 * <SelectFieldProvider size="small">
 *   <SelectField label="Country">
 *     <OptionsItem id="us">United States</OptionsItem>
 *     <OptionsItem id="ca">Canada</OptionsItem>
 *   </SelectField>
 *   <SelectField label="Region">
 *     <OptionsItem id="east">East</OptionsItem>
 *     <OptionsItem id="west">West</OptionsItem>
 *   </SelectField>
 * </SelectFieldProvider>
 * ```
 */
export function SelectFieldProvider({
  children,
  ...props
}: ProviderProps<SelectFieldProps>): ReactElement {
  return (
    <SelectFieldContext.Provider value={props}>
      {children}
    </SelectFieldContext.Provider>
  );
}
